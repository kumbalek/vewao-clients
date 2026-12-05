import "server-only"

import {
  cmsMediaUrl,
  getCmsArticle,
  listCmsArticles,
  listCmsHomeMagazine,
  type CmsArticle,
  type CmsMedia,
} from "@lib/cms/client"
import { lexicalToPlainText, type LexicalState } from "@lib/cms/lexical"
import { clip } from "@lib/data/content"
import { paragraphs } from "@lib/util/home-actions"

/** Magazine articles from the Payload CMS (vewao-clients#39). */

export type ArticleImage = {
  url: string
  alt: string | null
  width?: number | null
  height?: number | null
}

/** Which part of a cropped image stays visible (vewao-clients#97). */
export type ImagePosition = "center" | "top" | "bottom" | "left" | "right"

/** Tailwind needs the class names spelled out. */
export const imagePositionClass: Record<ImagePosition, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
}

export type Article = {
  id: number
  slug: string
  title: string
  excerpt: string | null
  publishedAt: string | null
  /** Topic names, lower-case ("atopický ekzém"). */
  topics: string[]
  image: ArticleImage | null
  imagePosition: ImagePosition
  gallery: ArticleImage[]
  body: LexicalState
}

const image = (media: CmsMedia | number | null | undefined): ArticleImage | null =>
  media && typeof media === "object"
    ? { url: cmsMediaUrl(media), alt: media.alt || null, width: media.width, height: media.height }
    : null

function toArticle(doc: CmsArticle): Article {
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt || null,
    publishedAt: doc.publishedAt ?? null,
    topics: (doc.topics ?? []).flatMap((topic) => (typeof topic === "object" ? [topic.name] : [])),
    image: image(doc.image),
    imagePosition: doc.imagePosition ?? "center",
    gallery: (doc.gallery ?? []).flatMap((media) => image(media) ?? []),
    body: doc.body ?? null,
  }
}

/** All published articles, newest first; empty if the CMS cannot be reached. */
export async function listArticles(): Promise<Article[]> {
  try {
    return (await listCmsArticles()).map(toArticle)
  } catch (error) {
    console.error("Magazín could not be loaded", error)
    return []
  }
}

/** A published article, or its latest draft inside a preview. */
export async function getArticle(slug: string, draft = false): Promise<Article | null> {
  const doc = await getCmsArticle(slug, draft)
  return doc ? toArticle(doc) : null
}

/**
 * An article on the home page, under its headline there, with the paragraphs
 * the editors picked from it; `quoted` when they are those, not the fallback.
 */
export type HomeMagazineItem = { article: Article; title: string; paragraphs: string[]; quoted: boolean }

/**
 * The home page's Magazín (Úvodní stránka → Magazín, #122), in the editors'
 * order. An entry whose article is not published is left out. Without a
 * headline of its own it takes the article's title; without picked
 * paragraphs, the card's text (the perex, else the article's start).
 * Empty if the CMS cannot be reached.
 */
export async function listHomeMagazine(): Promise<HomeMagazineItem[]> {
  try {
    return (await listCmsHomeMagazine()).flatMap((doc) => {
      if (!doc.article || typeof doc.article !== "object") return []
      const article = toArticle(doc.article)
      const picked = paragraphs(doc.text)
      return [
        {
          article,
          title: doc.title?.trim() || article.title,
          paragraphs: picked.length ? picked : [articleExcerpt(article, 400)].filter(Boolean),
          quoted: picked.length > 0,
        },
      ]
    })
  } catch (error) {
    console.error("Home magazín could not be loaded", error)
    return []
  }
}

/** Card/teaser text: the perex, else the start of the article. */
export const articleExcerpt = (article: Article, length = 180) =>
  clip(article.excerpt || lexicalToPlainText(article.body), length)

export const articleImage = (article: Article) => article.image
