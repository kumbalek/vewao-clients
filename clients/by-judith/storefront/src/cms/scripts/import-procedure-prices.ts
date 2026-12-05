import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import config from "@payload-config"
import { getPayload } from "payload"

import { withProductIds } from "./product-refs"

/**
 * Fills the Cena tab (short price, duration, price rows, their shop products)
 * of existing procedures from seed/procedures-payload.json (vewao-clients#128):
 *
 *   pnpm payload run src/cms/scripts/import-procedure-prices.ts ../seed/procedures-payload.json
 *
 * For a CMS whose procedures were imported before the seed had prices. A
 * procedure whose Cena tab has anything in it is left as editors made it;
 * the others get the seed's prices and are published. Procedures that do not
 * exist yet come with their prices from `cms:import-procedures`.
 */

type Row = { item: string | null; price: string | null; group: string | null; product: string | null; variant: string | null }
type Prices = {
  slug: string
  priceSummary: string | null
  priceProduct: string | null
  priceVariant: string | null
  duration: string | null
  priceRows: Row[]
}

async function main() {
  const file = process.argv.at(-1)
  if (!file?.endsWith(".json")) throw new Error("Pass the file, e.g. ../seed/procedures-payload.json")
  const { procedures } = JSON.parse(readFileSync(resolve(file), "utf8")) as { procedures: Prices[] }
  const payload = await getPayload({ config })
  const counts = { filled: 0, kept: 0, missing: 0, unpriced: 0 }

  for (const prices of procedures) {
    const { slug, priceSummary, priceProduct, priceVariant, duration, priceRows } = prices
    if (!priceSummary && !priceProduct && !duration && !priceRows.length) {
      counts.unpriced++
      continue
    }
    const { docs } = await payload.find({
      collection: "procedures", where: { slug: { equals: slug } }, draft: true, depth: 0, limit: 1, overrideAccess: true,
    })
    const doc = docs[0]
    if (!doc) {
      console.log(`missing ${slug}`)
      counts.missing++
      continue
    }
    if (doc.priceSummary || doc.priceProduct || doc.duration || doc.priceRows?.length) {
      console.log(`kept    ${slug} (its Cena tab is filled in)`)
      counts.kept++
      continue
    }
    const resolved = await withProductIds(payload, { slug, priceProduct, priceRows })
    await payload.update({
      collection: "procedures",
      id: doc.id,
      data: { priceSummary, priceProduct: resolved.priceProduct, priceVariant, duration, priceRows: resolved.priceRows, _status: "published" } as never,
      draft: false,
      overrideAccess: true,
    })
    console.log(`filled  ${slug}: ${[priceSummary, duration, priceRows.length ? `${priceRows.length} rows` : null].filter(Boolean).join(", ")}`)
    counts.filled++
  }
  console.log(`Prices: ${counts.filled} filled, ${counts.kept} kept, ${counts.missing} missing, ${counts.unpriced} without prices in the seed`)
}

// `payload run` exits once the module has been evaluated; see import-product-texts.ts.
// @ts-expect-error TS1378
await main()
