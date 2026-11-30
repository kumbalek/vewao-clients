import { readFileSync, writeFileSync } from "node:fs"

import { richText, type RichTextPart } from "./payload/rich-text.ts"

/**
 * The microsites (vewao-clients#103) from microsites.json into
 * microsites-payload.json: Payload pages with their layout blocks, rich text
 * as Lexical. The storefront's `cms:import-pages` creates the pages that do
 * not exist yet. A product card names the product by its shop handle; the
 * import finds its Payload document.
 */

type Block =
  | { type: "hero"; heading: string; text?: string; cta?: { label: string; href: string } }
  | { type: "richText"; content: RichTextPart[] }
  | { type: "quote"; heading?: string; text: string; author: string; role?: string }
  | { type: "comparisonTable"; heading?: string; intro?: string; columns: string[]; rows: string[][]; highlightColumn?: number }
  | { type: "productFeature"; productHandle: string; note?: string }
  | { type: "productRail"; heading?: string; category: string; limit?: number; linkLabel?: string }
  | { type: "ctaBand"; heading: string; text?: string; buttonLabel: string; buttonHref: string }
type Page = { slug: string; title: string; seo?: { title?: string; description?: string; keywords?: string }; layout: Block[] }
type Source = { source: string; pages: Page[] }

function block(block: Block, key: string): Record<string, unknown> {
  switch (block.type) {
    case "hero":
      return { blockType: "hero", heading: block.heading, text: block.text ?? null, cta: block.cta ?? null }
    case "richText":
      return { blockType: "richText", content: richText(block.content, key) }
    case "quote":
      return { blockType: "quote", heading: block.heading ?? null, text: block.text, author: block.author, role: block.role ?? null }
    case "comparisonTable":
      if (block.rows.some((row) => row.length !== block.columns.length)) throw new Error(`${key}: a row's cells must match the columns`)
      return {
        blockType: "comparisonTable", heading: block.heading ?? null, intro: block.intro ?? null,
        columns: block.columns.map((label) => ({ label })),
        rows: block.rows.map((cells) => ({ cells: cells.map((text) => ({ text })) })),
        highlightColumn: block.highlightColumn ?? null,
      }
    case "productFeature":
      return { blockType: "productFeature", productHandle: block.productHandle, note: block.note ?? null }
    case "productRail":
      return {
        blockType: "productRail", heading: block.heading ?? null, category: block.category,
        limit: block.limit ?? 8, linkLabel: block.linkLabel ?? null,
      }
    case "ctaBand":
      if (!block.buttonHref.startsWith("/")) throw new Error(`${key}: buttons link inside the shop`)
      return { blockType: "ctaBand", heading: block.heading, text: block.text ?? null, buttonLabel: block.buttonLabel, buttonHref: block.buttonHref }
  }
}

const source = JSON.parse(readFileSync(new URL("./microsites.json", import.meta.url), "utf8")) as Source
const pages = source.pages.map((page) => ({
  title: page.title,
  slug: page.slug,
  seo: { title: page.seo?.title ?? null, description: page.seo?.description ?? null, keywords: page.seo?.keywords ?? null },
  layout: page.layout.map((item, index) => block(item, `${page.slug}/${index}`)),
}))
writeFileSync(new URL("./microsites-payload.json", import.meta.url),
  `${JSON.stringify({ source: source.source, pages }, null, 2)}\n`)
console.log(`microsites-payload.json: ${pages.length} pages`)
