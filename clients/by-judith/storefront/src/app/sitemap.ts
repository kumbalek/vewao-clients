import type { MetadataRoute } from "next"

import { listCmsPageSlugs } from "@lib/cms/client"
import { sdk } from "@lib/config"
import { listCategories } from "@lib/data/categories"
import { listArticles } from "@lib/data/magazin"
import { listProcedureOverview } from "@lib/data/procedures"
import { isShopOnly } from "@lib/site-mode"
import { getBaseURL } from "@lib/util/env"
import { GIFT_PACKAGING_HANDLE } from "@lib/util/gift-packaging"
import { countryAlternates } from "@lib/util/seo"
import { deliveryCountries, isFullSitePath } from "content/site"

// Read on request: the build has no backend, and the catalogue and the CMS
// change without a release. Both are cached underneath.
export const dynamic = "force-dynamic"

/** The shop's own pages, without the country. */
const SHOP_PAGES = [
  "",
  "/shop",
  "/o-nas",
  "/cenik",
  "/magazin",
  "/contact",
  "/customer-service",
  "/shipping-and-payment",
  "/terms-of-use",
  "/privacy-policy",
  "/cookies",
  "/odstoupeni-od-smlouvy",
]

const PAGE_SIZE = 200

type Entry = { path: string; lastModified?: string }

async function productEntries(): Promise<Entry[]> {
  const entries: Entry[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { products, count } = await sdk.client.fetch<{
      products: { handle: string | null; updated_at?: string | null }[]
      count: number
    }>("/store/products", {
      query: { fields: "handle,updated_at", limit: PAGE_SIZE, offset },
      next: { revalidate: 3600 },
    })
    for (const product of products) {
      if (product.handle && product.handle !== GIFT_PACKAGING_HANDLE) {
        entries.push({ path: `/products/${product.handle}`, lastModified: product.updated_at ?? undefined })
      }
    }
    if (offset + PAGE_SIZE >= count || products.length === 0) return entries
  }
}

async function categoryEntries(): Promise<Entry[]> {
  const categories = await listCategories({ fields: "handle", limit: PAGE_SIZE })
  return categories.flatMap((category) => (category.handle ? [{ path: `/categories/${category.handle}` }] : []))
}

async function procedureEntries(): Promise<Entry[]> {
  return (await listProcedureOverview()).flatMap((category) => [
    { path: category.href },
    ...category.procedures.flatMap((procedure) => [
      { path: procedure.href },
      ...procedure.children.map((child) => ({ path: child.href })),
    ]),
  ])
}

async function articleEntries(): Promise<Entry[]> {
  return (await listArticles()).map((article) => ({
    path: `/magazin/${article.slug}`,
    lastModified: article.publishedAt ?? undefined,
  }))
}

async function cmsPageEntries(): Promise<Entry[]> {
  return (await listCmsPageSlugs()).map((slug) => ({ path: `/${slug}` }))
}

/** A source that cannot be read leaves its pages out rather than the whole sitemap. */
async function settled(source: string, read: () => Promise<Entry[]>): Promise<Entry[]> {
  try {
    return await read()
  } catch (error) {
    console.error(`sitemap: ${source} could not be read`, error)
    return []
  }
}

/**
 * Every public page in every delivery country, with its twins as hreflang
 * (lib/util/seo.ts). While only the e-shop is live (#47), the clinic's pages
 * are left out, as they are 404 there.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shopOnly = isShopOnly()
  const base = getBaseURL()
  const countries = Object.keys(deliveryCountries)
  const groups: Entry[][] = await Promise.all([
    SHOP_PAGES.filter((path) => !shopOnly || !isFullSitePath(path)).map((path): Entry => ({ path })),
    settled("categories", categoryEntries),
    settled("products", productEntries),
    shopOnly ? [] : settled("procedures", procedureEntries),
    shopOnly ? [] : settled("articles", articleEntries),
    settled("pages", cmsPageEntries),
  ])
  const absolute = (languages: Record<string, string>) =>
    Object.fromEntries(Object.entries(languages).map(([locale, path]) => [locale, `${base}${path}`]))

  return groups.flat().flatMap(({ path, lastModified }) => {
    const languages = absolute(countryAlternates(path, countries))
    return countries.map((country) => ({
      url: `${base}/${country}${path}`,
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages },
    }))
  })
}
