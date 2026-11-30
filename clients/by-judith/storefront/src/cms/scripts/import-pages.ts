import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import config from "@payload-config"
import { getPayload } from "payload"

/**
 * Creates Payload pages, e.g. the microsites (vewao-clients#103), from
 * seed/microsites-payload.json (made by the seed's `pnpm microsites:payload`):
 *
 *   pnpm payload run src/cms/scripts/import-pages.ts ../seed/microsites-payload.json
 *
 * Only pages whose slug does not exist yet are created, published; an
 * existing page stays exactly as editors made it. A product card names its
 * product by the shop handle, resolved here to the product's document.
 */

type Block = { blockType: string; productHandle?: string; [field: string]: unknown }
type Page = { slug: string; title: string; layout: Block[]; [field: string]: unknown }

async function main() {
  const file = process.argv.at(-1)
  if (!file?.endsWith(".json")) throw new Error("Pass the file, e.g. ../seed/microsites-payload.json")
  const { pages } = JSON.parse(readFileSync(resolve(file), "utf8")) as { pages: Page[] }
  const payload = await getPayload({ config })
  const counts = { created: 0, existing: 0 }

  for (const page of pages) {
    const { totalDocs } = await payload.count({ collection: "pages", where: { slug: { equals: page.slug } }, overrideAccess: true })
    if (totalDocs > 0) {
      console.log(`exists  ${page.slug}`)
      counts.existing++
      continue
    }
    const layout = []
    for (const { productHandle, ...block } of page.layout) {
      if (block.blockType !== "productFeature") {
        layout.push(block)
        continue
      }
      const { docs } = await payload.find({
        collection: "products", where: { handle: { equals: productHandle } }, depth: 0, limit: 1, overrideAccess: true,
      })
      if (!docs[0]) throw new Error(`${page.slug}: no product document for ${productHandle}`)
      layout.push({ ...block, product: docs[0].id })
    }
    await payload.create({
      collection: "pages", data: { ...page, layout, _status: "published" } as never, overrideAccess: true,
    })
    console.log(`created ${page.slug}`)
    counts.created++
  }
  console.log(`Pages: ${counts.created} created, ${counts.existing} already there`)
}

// `payload run` exits once the module has been evaluated; see import-product-texts.ts.
// @ts-expect-error TS1378
await main()
