import type { Validate } from 'payload'

import { variantKey } from '../../lib/util/procedures'

/**
 * The variant names of a shop product (vewao-clients#128), for checking the
 * Varianta an editor types beside a price. Medusa owns variants; Payload's
 * products only mirror handle and title.
 */

const MEDUSA_URL = process.env.MEDUSA_BACKEND_URL || process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000'
// The form checks fields as the editor types: one request per product a minute is enough.
const CACHE_MS = 60_000
const cache = new Map<string, { at: number; titles: string[] }>()

/** The product's variant names; null when Medusa cannot be asked, so a save is never blocked by it. */
export async function variantTitles(handle: string): Promise<string[] | null> {
  const hit = cache.get(handle)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.titles
  try {
    const url = new URL('/store/products', MEDUSA_URL)
    url.searchParams.set('handle', handle)
    url.searchParams.set('fields', 'id,*variants')
    const response = await fetch(url, {
      headers: { 'x-publishable-api-key': process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? '' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return null
    const { products } = (await response.json()) as { products: { variants?: { title?: string | null }[] | null }[] }
    const titles = (products[0]?.variants ?? []).flatMap((variant) => (variant.title ? [variant.title] : []))
    cache.set(handle, { at: Date.now(), titles })
    return titles
  } catch (error) {
    console.warn(`Variants of ${handle} could not be loaded`, error)
    return null
  }
}

type Ref = number | { id: number } | null | undefined
const refId = (value: Ref) => (value && typeof value === 'object' ? value.id : value) ?? null

/** A Varianta must name one of the chosen product's variants; the error lists them. */
export const validateVariant =
  (productField: string): Validate =>
  async (value, { req, siblingData }) => {
    const title = typeof value === 'string' ? value.trim() : ''
    const productId = refId((siblingData as Record<string, Ref>)[productField])
    if (!title || !productId) return true
    const product = await req.payload.findByID({ collection: 'products', id: productId, depth: 0, overrideAccess: true, req })
    const titles = product?.handle ? await variantTitles(product.handle) : null
    // Not offered by the shop now (or Medusa unreachable): the typed price stands in, nothing to check against.
    if (!titles?.length) return true
    if (titles.some((t) => variantKey(t) === variantKey(title))) return true
    return `${product.title} nemá variantu „${title}“. Varianty: ${titles.join(', ')}.`
  }
