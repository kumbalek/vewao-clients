import "server-only"

import config from "@payload-config"
import { unstable_cache } from "next/cache"
import { cookies, draftMode } from "next/headers"
import { getPayload, type Where } from "payload"

import type { LexicalState } from "./lexical"
import { sameOriginPath } from "./media-url"
import type {
  HomeAction as CmsHomeAction,
  Procedure as CmsProcedure,
  ProcedureCategory as CmsProcedureCategory,
  Product as CmsProduct,
  Video as CmsVideo,
} from "../../cms/payload-types"
import { PREVIEW_COOKIE, previewSecret, verifyPreview, type PreviewGrant } from "./preview-token"

/**
 * Content from the embedded Payload CMS (D22), read in-process with the Local
 * API. Published content is cached per tag; publishing expires the tag (see
 * src/cms/hooks). Drafts are read uncached, only for a valid preview grant.
 */

export type CmsMedia = { id: number; url: string; alt: string; width?: number; height?: number }
export type CmsBlock =
  | { blockType: "hero"; id: string; heading: string; text?: string | null; image?: CmsMedia | number | null; cta?: { label?: string | null; href?: string | null } }
  | { blockType: "richText"; id: string; content: LexicalState }
  | { blockType: "newsList"; id: string; heading?: string | null; limit?: number | null }
  | { blockType: "productFeature"; id: string; product: { id: number; handle: string; title: string } | number; note?: string | null }
  | { blockType: "quote"; id: string; heading?: string | null; text: string; author: string; role?: string | null; portrait?: CmsMedia | number | null }
  | {
      blockType: "comparisonTable"; id: string; heading?: string | null; intro?: string | null
      columns: { id?: string; label: string }[]; rows: { id?: string; cells: { id?: string; text: string }[] }[]
      highlightColumn?: number | null
    }
  | { blockType: "productRail"; id: string; heading?: string | null; category: string; limit?: number | null; linkLabel?: string | null }
  | { blockType: "selectedProducts"; id: string; heading?: string | null; products: ({ id: number; handle: string } | number)[] }
  | { blockType: "ctaBand"; id: string; heading: string; text?: string | null; buttonLabel: string; buttonHref: string }
export type CmsPage = {
  id: number
  title: string
  slug: string
  layout?: CmsBlock[] | null
  seo?: { title?: string | null; description?: string | null } | null
  _status?: "draft" | "published" | null
}
export type CmsTopic = { id: number; name: string }
export type CmsArticle = {
  id: number
  title: string
  slug: string
  publishedAt?: string | null
  topics?: (CmsTopic | number)[] | null
  excerpt?: string | null
  image?: CmsMedia | number | null
  imagePosition?: "center" | "top" | "bottom" | "left" | "right" | null
  body?: LexicalState
  gallery?: (CmsMedia | number)[] | null
  createdAt: string
  _status?: "draft" | "published" | null
}
export type { CmsHomeAction, CmsProcedure, CmsProcedureCategory, CmsProduct, CmsVideo }
export type CmsNews = { id: number; title: string; perex: string; href?: string | null; validUntil?: string | null; image?: CmsMedia | number | null }

/** Fallback if a publish hook could not expire the cache. */
const MAX_AGE_SECONDS = 300

/** A media file's address for next/image: a path when the shop serves it itself. */
export function cmsMediaUrl(media: CmsMedia): string {
  return sameOriginPath(media.url)
}

/** The preview grant for this request's path, if draft mode was opened for it. */
export async function previewGrantFor(path: string): Promise<PreviewGrant | null> {
  if (!(await draftMode()).isEnabled) return null
  const raw = (await cookies()).get(PREVIEW_COOKIE)?.value
  if (!raw) return null
  try {
    const grant = verifyPreview(previewSecret(), JSON.parse(raw))
    return grant?.path === path ? grant : null
  } catch {
    return null
  }
}

async function findPage(slug: string, draft: boolean): Promise<CmsPage | null> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: "pages",
    where: { slug: { equals: slug } },
    depth: 2,
    limit: 1,
    draft,
    // Visitors get published documents only; drafts only inside a preview grant.
    overrideAccess: draft,
  })
  return (result.docs[0] as unknown as CmsPage | undefined) ?? null
}

async function findNews(limit: number, draft: boolean): Promise<CmsNews[]> {
  const payload = await getPayload({ config })
  const result = await payload.find({ collection: "news", sort: "_order", depth: 1, limit, draft, overrideAccess: draft })
  return result.docs as unknown as CmsNews[]
}

export async function getCmsPage(slug: string, draft: boolean): Promise<CmsPage | null> {
  if (draft) return findPage(slug, true)
  return unstable_cache(() => findPage(slug, false), ["cms-page", slug], {
    tags: [`cms:pages:${slug}`],
    revalidate: MAX_AGE_SECONDS,
  })()
}

// Pages are few: microsites for campaigns (vewao-clients#103).
const MAX_PAGES = 500

async function findPageSlugs(): Promise<string[]> {
  const payload = await getPayload({ config })
  const result = await payload.find({ collection: "pages", limit: MAX_PAGES, depth: 0, select: { slug: true }, overrideAccess: false })
  return result.docs.flatMap((doc) => (typeof doc.slug === "string" && doc.slug ? [doc.slug] : []))
}

/** The slugs of the published pages, for the sitemap. */
export function listCmsPageSlugs(): Promise<string[]> {
  return unstable_cache(findPageSlugs, ["cms-page-slugs"], { tags: ["cms:pages"], revalidate: MAX_AGE_SECONDS })()
}

export type CmsSale = {
  id: number
  code: string
  label: string
  description?: string | null
  categories?: string[] | null
  showInCart?: boolean | null
}

async function findSales(): Promise<CmsSale[]> {
  const payload = await getPayload({ config })
  const result = await payload.find({ collection: "sales", depth: 0, limit: 200, pagination: false })
  return result.docs as unknown as CmsSale[]
}

/** The sale labels ("Akce"); whether a sale runs is Medusa's to say (lib/data/sale-labels). */
export async function listCmsSales(): Promise<CmsSale[]> {
  return unstable_cache(findSales, ["cms-sales"], { tags: ["cms:sales"], revalidate: MAX_AGE_SECONDS })()
}

async function findHomeActions(draft: boolean): Promise<CmsHomeAction[]> {
  const payload = await getPayload({ config })
  // Depth 2: a video's poster is an upload of its own.
  const result = await payload.find({ collection: "home-actions", sort: "_order", depth: 2, limit: 50, draft, overrideAccess: draft })
  return result.docs
}

async function findVideo(by: { id: number } | { filename: string }): Promise<CmsVideo | null> {
  const payload = await getPayload({ config })
  const where: Where = "id" in by ? { id: { equals: by.id } } : { filename: { equals: by.filename } }
  // Depth 1: the poster is an upload of its own.
  const result = await payload.find({ collection: "videos", where, depth: 1, limit: 1, overrideAccess: false })
  return result.docs[0] ?? null
}

/** A video with its poster, by its id or by its file name (a placeholder's). */
export function getCmsVideo(by: { id: number } | { filename: string }): Promise<CmsVideo | null> {
  return unstable_cache(() => findVideo(by), ["cms-video", "id" in by ? `id:${by.id}` : `file:${by.filename}`], {
    revalidate: MAX_AGE_SECONDS,
  })()
}

/** The home page's action cards (Úvodní stránka → Akce), in the editors' order. */
export async function listCmsHomeActions(draft: boolean): Promise<CmsHomeAction[]> {
  if (draft) return findHomeActions(true)
  return unstable_cache(() => findHomeActions(false), ["cms-home-actions"], {
    tags: ["cms:home-actions"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

export async function listCmsNews(limit: number, draft: boolean): Promise<CmsNews[]> {
  if (draft) return findNews(limit, true)
  return unstable_cache(() => findNews(limit, false), ["cms-news", String(limit)], {
    tags: ["cms:news"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

// The magazine is small; it is read whole and filtered in the storefront.
const MAX_ARTICLES = 500

async function findArticles(draft: boolean, slug?: string): Promise<CmsArticle[]> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: "articles",
    ...(slug ? { where: { slug: { equals: slug } }, limit: 1 } : { limit: MAX_ARTICLES }),
    sort: "-createdAt",
    depth: 1,
    draft,
    // Visitors get published articles only; a draft only inside a preview grant.
    overrideAccess: draft,
  })
  if (!slug && result.totalDocs > result.docs.length) {
    console.warn(`Magazín: ${result.totalDocs} articles, only ${result.docs.length} listed`)
  }
  return result.docs as unknown as CmsArticle[]
}

export type CmsHomeMagazineItem = { id: number; article?: CmsArticle | number | null; title?: string | null; text?: string | null }

async function findHomeMagazine(): Promise<CmsHomeMagazineItem[]> {
  const payload = await getPayload({ config })
  // Depth 2: the article's photo and topics. An unpublished article is not populated.
  const result = await payload.find({ collection: "home-magazine", sort: "_order", depth: 2, limit: 50, overrideAccess: false })
  return result.docs as unknown as CmsHomeMagazineItem[]
}

/** The home page's articles (Úvodní stránka → Magazín), in the editors' order. */
export async function listCmsHomeMagazine(): Promise<CmsHomeMagazineItem[]> {
  // An article's new title or photo shows here too.
  return unstable_cache(findHomeMagazine, ["cms-home-magazine"], {
    tags: ["cms:home-magazine", "cms:articles"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

/** Published articles, newest first. */
export function listCmsArticles(): Promise<CmsArticle[]> {
  return unstable_cache(() => findArticles(false), ["cms-articles"], {
    tags: ["cms:articles"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

/** One article: the latest draft inside a preview grant, else the published version. */
export async function getCmsArticle(slug: string, draft: boolean): Promise<CmsArticle | null> {
  if (draft) return (await findArticles(true, slug))[0] ?? null
  return unstable_cache(async () => (await findArticles(false, slug))[0] ?? null, ["cms-article", slug], {
    tags: ["cms:articles"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

// Two categories and a few dozen procedures: read whole, arranged in the storefront.
const MAX_PROCEDURES = 500
export type CmsProcedureDocs = { categories: CmsProcedureCategory[]; procedures: CmsProcedure[] }

async function findProcedureDocs(): Promise<CmsProcedureDocs> {
  const payload = await getPayload({ config })
  const [categories, procedures] = await Promise.all([
    payload.find({ collection: "procedure-categories", sort: "_order", depth: 1, limit: MAX_PROCEDURES, overrideAccess: false }),
    payload.find({ collection: "procedures", sort: "_order", depth: 1, limit: MAX_PROCEDURES, overrideAccess: false }),
  ])
  if (procedures.totalDocs > procedures.docs.length) {
    console.warn(`Procedury: ${procedures.totalDocs} procedures, only ${procedures.docs.length} listed`)
  }
  return { categories: categories.docs, procedures: procedures.docs }
}

/** Published categories and procedures, in menu order. */
export function listCmsProcedureDocs(): Promise<CmsProcedureDocs> {
  return unstable_cache(findProcedureDocs, ["cms-procedures"], {
    tags: ["cms:procedures"],
    revalidate: MAX_AGE_SECONDS,
  })()
}

export type CmsProcedureDraft =
  | { collection: "procedure-categories"; doc: CmsProcedureCategory }
  | { collection: "procedures"; doc: CmsProcedure }

/** The latest draft at a slug, for a preview grant: a category or a procedure. */
export async function getCmsProcedureDraft(slug: string): Promise<CmsProcedureDraft | null> {
  const payload = await getPayload({ config })
  const where = { slug: { equals: slug } }
  const [categories, procedures] = await Promise.all([
    payload.find({ collection: "procedure-categories", where, depth: 1, limit: 1, draft: true, overrideAccess: true }),
    payload.find({ collection: "procedures", where, depth: 1, limit: 1, draft: true, overrideAccess: true }),
  ])
  if (categories.docs[0]) return { collection: "procedure-categories", doc: categories.docs[0] }
  if (procedures.docs[0]) return { collection: "procedures", doc: procedures.docs[0] }
  return null
}

/**
 * A product's texts: its published document, or its latest draft inside a
 * preview grant. "missing" when the product has no document at all (not yet
 * synced from Medusa); an unpublished document is not missing.
 */
async function findProduct(medusaId: string, draft: boolean): Promise<CmsProduct | "missing" | null> {
  const payload = await getPayload({ config })
  const where = { medusaId: { equals: medusaId } }
  // depth 1 populates images inside the rich text.
  const result = await payload.find({ collection: "products", where, depth: 1, limit: 1, draft, overrideAccess: draft })
  if (result.docs[0]) return result.docs[0]
  const { totalDocs } = await payload.count({ collection: "products", where, overrideAccess: true })
  return totalDocs ? null : "missing"
}

export async function getCmsProduct(medusaId: string, handle: string, draft: boolean): Promise<CmsProduct | "missing" | null> {
  if (draft) return findProduct(medusaId, true)
  return unstable_cache(() => findProduct(medusaId, false), ["cms-product", medusaId], {
    tags: [`cms:products:${handle}`],
    revalidate: MAX_AGE_SECONDS,
  })()
}
