import type { Payload } from 'payload'

type Row = { product?: unknown; [field: string]: unknown }
type Priced = { slug: string; priceProduct?: unknown; priceRows?: Row[] | null; [field: string]: unknown }

/**
 * The seed names a price's shop product by handle (vewao-clients#128);
 * Payload stores the product document's id. A handle without a document (not
 * synced from Medusa yet) is left out with a warning: the typed price stands in.
 */
export async function withProductIds<T extends Priced>(payload: Payload, doc: T): Promise<T> {
  const found = new Map<string, number | null>()
  const resolve = async (handle: unknown): Promise<number | null> => {
    if (typeof handle !== 'string' || !handle) return null
    if (!found.has(handle)) {
      const { docs } = await payload.find({
        collection: 'products', where: { handle: { equals: handle } }, depth: 0, limit: 1, overrideAccess: true,
      })
      const id = (docs[0]?.id as number | undefined) ?? null
      if (!id) console.warn(`${doc.slug}: no product ${handle} in the CMS, its typed price stands in`)
      found.set(handle, id)
    }
    return found.get(handle) ?? null
  }
  return {
    ...doc,
    ...('priceProduct' in doc ? { priceProduct: await resolve(doc.priceProduct) } : {}),
    ...(doc.priceRows ? { priceRows: await Promise.all(doc.priceRows.map(async (row) => ({ ...row, product: await resolve(row.product) }))) } : {}),
  }
}
