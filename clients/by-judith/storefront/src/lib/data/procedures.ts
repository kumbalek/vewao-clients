import "server-only"

import type { HttpTypes } from "@medusajs/types"

import { pending, type ProcedureCategory as MenuCategory } from "content/site"
import {
  cmsMediaUrl,
  getCmsProcedureDraft,
  getCmsVideo,
  listCmsProcedureDocs,
  type CmsMedia,
  type CmsProcedure,
  type CmsProcedureCategory,
} from "@lib/cms/client"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { inSelectedOrder } from "@lib/util/selected-products"
import { convertToLocale } from "@lib/util/money"
import {
  locate,
  priceList,
  priceSourceHandles,
  procedureHref,
  procedureMenu,
  procedureTree,
  withShopPrices,
  type CategoryEntry,
  type Located,
  type MenuCategory as ProcedureOverview,
  type PriceSource,
  type ProcedureDetails,
  type ProcedureEntry,
  type ProcedureImage,
  type ShopProduct,
} from "@lib/util/procedures"

import { videoMedia } from "@lib/util/home-actions"
import type { ActionMedia } from "@modules/common/components/action-cards"

/** Procedure categories, procedures and sub-procedures from the Payload CMS (#43). */

/**
 * The card's video until a procedure has its own (owner, 2026-12-05): the
 * one of the home page's "Vouchery na celostní diagnostiku a akupunkturu".
 */
const PLACEHOLDER_VIDEO = "diagnostika.mp4"

/**
 * The media box of a procedure's page (owner, 2026-12-05): its own video,
 * else its image, else the placeholder video; none if none can be loaded.
 */
export async function getProcedureMedia(procedure: ProcedureEntry): Promise<ActionMedia | null> {
  const fileSrc = (url: string) => cmsMediaUrl({ url } as CmsMedia)
  const own = procedure.card.videoId ? await getCmsVideo({ id: procedure.card.videoId }).catch(() => null) : null
  if (own) return videoMedia(own, fileSrc)
  const { image } = procedure
  if (image) return { kind: "image", src: image.url, alt: image.alt ?? "", width: image.width ?? undefined, height: image.height ?? undefined }
  return videoMedia(await getCmsVideo({ filename: PLACEHOLDER_VIDEO }).catch(() => null), fileSrc)
}

/**
 * The shop's products of a procedure's "Zakoupit poukaz" box, in the given
 * order, with the region for their prices (owner, 2026-12-05); null if the
 * shop offers none of them or cannot be reached.
 */
export async function getVoucherProducts(
  handles: string[],
  countryCode: string
): Promise<{ products: HttpTypes.StoreProduct[]; region: HttpTypes.StoreRegion } | null> {
  if (!handles.length) return null
  try {
    const region = await getRegion(countryCode)
    if (!region) return null
    const { response } = await listProducts({ countryCode, queryParams: { handle: handles, limit: handles.length } })
    const products = inSelectedOrder(response.products, handles)
    return products.length ? { products, region } : null
  } catch (error) {
    console.error("Voucher products could not be loaded", error)
    return null
  }
}

type Ref = number | { id: number } | null | undefined
const refId = (value: Ref) => (value && typeof value === "object" ? value.id : value) ?? null

const image = (media: CmsMedia | number | null | undefined): ProcedureImage | null =>
  media && typeof media === "object"
    ? { url: cmsMediaUrl(media), alt: media.alt || null, width: media.width, height: media.height }
    : null

const page = (doc: CmsProcedureCategory | CmsProcedure) => ({
  id: doc.id,
  slug: doc.slug,
  href: procedureHref(doc.slug),
  name: doc.name,
  title: doc.title || doc.name,
  subtitle: doc.subtitle || null,
  perex: doc.perex || null,
  image: image(doc.image as CmsMedia | number | null | undefined),
  sections: doc.sections ?? [],
  seo: { title: doc.seo?.title || null, description: doc.seo?.description || null },
})

const toCategory = (doc: CmsProcedureCategory): CategoryEntry => ({
  ...page(doc),
  menuDescription: doc.menuDescription || null,
})

/** The shop's product a price comes from (#128), populated at depth 1; null without one. */
const priceSource = (product: unknown, variant: string | null | undefined): PriceSource | null =>
  product && typeof product === "object" && "handle" in product && typeof product.handle === "string" && product.handle
    ? { handle: product.handle, variant: variant?.trim() || null }
    : null

/** The details box, if an editor filled in anything of it. */
function toDetails(details: CmsProcedure["details"]): ProcedureDetails | null {
  const name = details?.name?.trim() || null
  const points = (details?.points ?? []).map((point) => ({ label: point.label, text: point.text }))
  return name || points.length ? { name, tagline: details?.tagline?.trim() || null, points } : null
}

const toProcedure = (doc: CmsProcedure): ProcedureEntry => ({
  ...page(doc),
  card: {
    heading: doc.card?.heading || null,
    points: (doc.card?.points ?? []).map((point) => ({ label: point.label, text: point.text })),
    videoId: refId(doc.card?.video as Ref),
  },
  details: toDetails(doc.details),
  categoryId: refId(doc.category as Ref),
  parentId: refId(doc.parent as Ref),
  ctaLabel: doc.ctaLabel || null,
  ctaHref: doc.ctaHref || null,
  annotation: doc.annotation || null,
  annotationLink: doc.annotationLink || null,
  priceSummary: doc.priceSummary || null,
  priceSource: priceSource(doc.priceProduct, doc.priceVariant),
  priceLink: null,
  duration: doc.duration || null,
  priceRows: (doc.priceRows ?? [])
    .filter((row) => !row.hidden)
    .map((row) => ({
      item: row.item || null,
      price: row.price?.trim() || null,
      group: row.group?.trim() || null,
      source: priceSource(row.product, row.variant),
      link: null,
    })),
})

/**
 * The shop's products the prices come from, with their variants' prices for
 * the country's region as the shop shows them (#128); none if the shop cannot
 * be reached, so the typed prices stand.
 */
async function shopProducts(handles: string[], countryCode: string): Promise<Map<string, ShopProduct>> {
  if (!handles.length) return new Map()
  try {
    const { response } = await listProducts({ countryCode, queryParams: { handle: handles, limit: handles.length } })
    return new Map(
      response.products.flatMap((product): [string, ShopProduct][] =>
        product.handle
          ? [
              [
                product.handle,
                {
                  handle: product.handle,
                  title: product.title ?? product.handle,
                  variants: (product.variants ?? []).flatMap((variant) => {
                    const price = variant.calculated_price
                    return price?.calculated_amount != null && price.currency_code
                      ? [
                          {
                            title: variant.title ?? "",
                            amount: price.calculated_amount,
                            price: convertToLocale({ amount: price.calculated_amount, currency_code: price.currency_code }),
                          },
                        ]
                      : []
                  }),
                },
              ],
            ]
          : []
      )
    )
  } catch (error) {
    console.error("Prices from the shop could not be loaded", error)
    return new Map()
  }
}

/** The procedures with the shop's prices and links where a price has a product. */
async function withShop(procedures: ProcedureEntry[], countryCode: string): Promise<ProcedureEntry[]> {
  const products = await shopProducts(priceSourceHandles(procedures), countryCode)
  return procedures.map((procedure) => withShopPrices(procedure, products))
}

async function publishedEntries() {
  const { categories, procedures } = await listCmsProcedureDocs()
  return { categories: categories.map(toCategory), procedures: procedures.map(toProcedure) }
}

/** Puts `entry` in place of its published version, or adds a never-published one. */
function withDraft<T extends { id: number }>(entries: T[], entry: T): T[] {
  return entries.some((e) => e.id === entry.id) ? entries.map((e) => (e.id === entry.id ? entry : e)) : [...entries, entry]
}

/**
 * The page at /<slug>. Inside a preview grant for it, its latest draft; the
 * menu, siblings and sub-procedures around it stay published. With a country,
 * prices from the shop's products in its region (#128); without, as typed.
 */
export async function getProcedurePage(slug: string, draft = false, countryCode?: string): Promise<Located | null> {
  let { categories, procedures } = await publishedEntries()
  if (draft) {
    const found = await getCmsProcedureDraft(slug)
    if (found?.collection === "procedure-categories") categories = withDraft(categories, toCategory(found.doc))
    if (found?.collection === "procedures") procedures = withDraft(procedures, toProcedure(found.doc))
  }
  if (countryCode) procedures = await withShop(procedures, countryCode)
  return locate(procedureTree(categories, procedures), slug)
}

/** The header's Procedury menu; empty if the CMS cannot be reached. */
export async function listProcedureMenu(): Promise<MenuCategory[]> {
  try {
    const { categories, procedures } = await publishedEntries()
    return procedureMenu(procedureTree(categories, procedures)).map((category) => ({
      ...category,
      description: category.description || pending("krátký popis kategorie"),
    }))
  } catch (error) {
    console.error("Procedure menu could not be loaded", error)
    return []
  }
}

/**
 * The categories with their procedures and sub-procedures, in menu order, as
 * the home page lists them; empty if the CMS cannot be reached.
 */
export async function listProcedureOverview(): Promise<ProcedureOverview[]> {
  try {
    const { categories, procedures } = await publishedEntries()
    return procedureMenu(procedureTree(categories, procedures))
  } catch (error) {
    console.error("Procedure overview could not be loaded", error)
    return []
  }
}

/** Ceník: categories with their priced procedures, shop prices for the country (#128); empty if the CMS cannot be reached. */
export async function listPriceList(countryCode: string) {
  try {
    const { categories, procedures } = await publishedEntries()
    return priceList(procedureTree(categories, await withShop(procedures, countryCode)))
  } catch (error) {
    console.error("Ceník could not be loaded", error)
    return []
  }
}
