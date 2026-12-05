import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import config from "@payload-config"
import { getPayload } from "payload"

import { withProductIds } from "./product-refs"

/**
 * Creates procedure categories and procedures (vewao-clients#43) from
 * seed/procedures-payload.json (made by the seed's `pnpm procedures:payload`):
 *
 *   pnpm payload run src/cms/scripts/import-procedures.ts ../seed/procedures-payload.json
 *
 * Only documents whose slug does not exist yet are created, published; an
 * existing category or procedure is left exactly as editors made it. Category
 * and parent are given by slug and resolved here, so parents must come first;
 * so are the shop products of the prices, by handle (#128).
 */

type Doc = { slug: string; name: string; [field: string]: unknown }
type File = { categories: Doc[]; procedures: (Doc & { category: string | null; parent: string | null })[] }

async function main() {
  const file = process.argv.at(-1)
  if (!file?.endsWith(".json")) throw new Error("Pass the file, e.g. ../seed/procedures-payload.json")
  const { categories, procedures } = JSON.parse(readFileSync(resolve(file), "utf8")) as File
  const payload = await getPayload({ config })
  const counts = { created: 0, existing: 0 }

  async function findId(collection: "procedure-categories" | "procedures", slug: string): Promise<number | null> {
    const { docs } = await payload.find({
      collection, where: { slug: { equals: slug } }, draft: true, depth: 0, limit: 1, overrideAccess: true,
    })
    return (docs[0]?.id as number | undefined) ?? null
  }

  const categoryIds = new Map<string, number>()
  for (const doc of categories) {
    const existing = await findId("procedure-categories", doc.slug)
    if (existing) {
      categoryIds.set(doc.slug, existing)
      console.log(`exists  category ${doc.slug}`)
      counts.existing++
      continue
    }
    const created = await payload.create({
      collection: "procedure-categories", data: { ...doc, _status: "published" } as never, overrideAccess: true,
    })
    categoryIds.set(doc.slug, created.id as number)
    console.log(`created category ${doc.slug}`)
    counts.created++
  }

  const procedureIds = new Map<string, number>()
  for (const { category, parent, ...doc } of procedures) {
    const existing = await findId("procedures", doc.slug)
    if (existing) {
      procedureIds.set(doc.slug, existing)
      console.log(`exists  procedure ${doc.slug}`)
      counts.existing++
      continue
    }
    const categoryId = category ? (categoryIds.get(category) ?? (await findId("procedure-categories", category))) : null
    const parentId = parent ? (procedureIds.get(parent) ?? (await findId("procedures", parent))) : null
    if ((category && !categoryId) || (parent && !parentId)) throw new Error(`${doc.slug}: ${category ?? parent} not found`)
    const created = await payload.create({
      collection: "procedures",
      data: {
        ...(await withProductIds(payload, doc)),
        ...(categoryId ? { category: categoryId } : {}),
        ...(parentId ? { parent: parentId } : {}),
        _status: "published",
      } as never,
      overrideAccess: true,
    })
    procedureIds.set(doc.slug, created.id as number)
    console.log(`created procedure ${doc.slug}${parent ? ` (under ${parent})` : ""}`)
    counts.created++
  }
  console.log(`Procedures: ${counts.created} created, ${counts.existing} already there`)
}

// `payload run` exits once the module has been evaluated; see import-product-texts.ts.
// @ts-expect-error TS1378
await main()
