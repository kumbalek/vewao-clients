import { readFileSync, writeFileSync } from "node:fs"

import { richText, type RichTextPart } from "./payload/rich-text.ts"

/**
 * The procedure texts (vewao-clients#43) from procedures.json into
 * procedures-payload.json: categories and procedures in the shape of Payload's
 * collections, rich text as Lexical. The storefront's `cms:import-procedures`
 * creates the documents that do not exist yet.
 *
 * Markdown here: see payload/rich-text.ts.
 */

type Section =
  | { type: "text"; heading?: string; markdown: string | RichTextPart[] }
  | { type: "quote"; heading?: string; text: string; author: string; role?: string }
  | { type: "comparisonTable"; heading?: string; intro?: string; columns: string[]; rows: string[][]; highlightColumn?: number }
  | { type: "productRail"; heading?: string; category: string; limit?: number; linkLabel?: string }
  | { type: "points"; style: "headings" | "labels" | "steps"; heading?: string; intro?: string; points: [string, string][] }
  | { type: "preparation"; name: string; tagline?: string; points: [string, string][] }
type Seo = { title?: string; description?: string; keywords?: string }
type Page = {
  slug: string; name: string; title?: string
  /** The smaller line under the title (owner, 2026-12-05). */
  subtitle?: string
  perex?: string; seo?: Seo; sections?: Section[]
}
type Category = Page & { menuDescription?: string }
type Procedure = Page & {
  /** The card under the title: how the procedure goes, [label, text] (owner, 2026-12-05). */
  card?: { points: [string, string][] }
  /** The box of a short procedure's device or preparation, apart from the content (owner, 2026-12-05). */
  details?: { name: string; tagline?: string; points: [string, string][] }
  category?: string; parent?: string; annotation?: string; annotationLink?: string
  /** The document's button text, for the editor who places the button; not imported. */
  ctaSuggestion?: string
  /**
   * The Cena tab (#128): free text, e.g. "od 4.100 Kč"; a row's group is the
   * heading it shares with its neighbours. A product (its handle, resolved by
   * the import) and its variant by name put the shop's price in place of the typed one.
   */
  priceSummary?: string; duration?: string; priceProduct?: string; priceVariant?: string
  priceRows?: { item?: string; price?: string; group?: string; product?: string; variant?: string }[]
}
type Source = { source: string; categories: Category[]; procedures: Procedure[] }

function section(section: Section, key: string): Record<string, unknown> {
  switch (section.type) {
    case "text":
      return { blockType: "textSection", heading: section.heading ?? null, content: richText(section.markdown, key) }
    case "quote":
      return { blockType: "quote", heading: section.heading ?? null, text: section.text, author: section.author, role: section.role ?? null }
    case "comparisonTable":
      if (section.rows.some((row) => row.length !== section.columns.length)) throw new Error(`${key}: a row's cells must match the columns`)
      return {
        blockType: "comparisonTable", heading: section.heading ?? null, intro: section.intro ?? null,
        columns: section.columns.map((label) => ({ label })),
        rows: section.rows.map((cells) => ({ cells: cells.map((text) => ({ text })) })),
        highlightColumn: section.highlightColumn ?? null,
      }
    case "productRail":
      return {
        blockType: "productRail", heading: section.heading ?? null, category: section.category,
        limit: section.limit ?? 8, linkLabel: section.linkLabel ?? null,
      }
    case "points":
      return {
        blockType: "pointsSection", heading: section.heading ?? null, intro: section.intro ?? null, style: section.style,
        points: section.points.map(([title, text]) => ({ title, text })),
      }
    case "preparation":
      return {
        blockType: "preparation", name: section.name, tagline: section.tagline ?? null,
        points: section.points.map(([label, text]) => ({ label, text: richText(text) })),
      }
  }
}

const page = (p: Page) => ({
  name: p.name,
  slug: p.slug,
  title: p.title ?? null,
  subtitle: p.subtitle ?? null,
  perex: p.perex ?? null,
  sections: (p.sections ?? []).map((item, index) => section(item, `${p.slug}/${index}`)),
  seo: { title: p.seo?.title ?? null, description: p.seo?.description ?? null, keywords: p.seo?.keywords ?? null },
})

const source = JSON.parse(readFileSync(new URL("./procedures.json", import.meta.url), "utf8")) as Source
const slugs = new Set([...source.categories, ...source.procedures].map((p) => p.slug))
if (slugs.size !== source.categories.length + source.procedures.length) throw new Error("Duplicate slug")
for (const p of source.procedures) {
  const ref = p.parent ?? p.category
  if (!ref || !slugs.has(ref) || (p.parent && p.category)) throw new Error(`${p.slug}: needs one known category or parent`)
}

const output = {
  source: source.source,
  categories: source.categories.map((c) => ({ ...page(c), menuDescription: c.menuDescription ?? null })),
  // Parents come before their sub-procedures, in menu order.
  procedures: source.procedures.map((p) => ({
    ...page(p),
    card: { points: (p.card?.points ?? []).map(([label, text]) => ({ label, text })) },
    details: {
      name: p.details?.name ?? null,
      tagline: p.details?.tagline ?? null,
      points: (p.details?.points ?? []).map(([label, text]) => ({ label, text: richText(text) })),
    },
    category: p.category ?? null,
    parent: p.parent ?? null,
    annotation: p.annotation ?? null,
    annotationLink: p.annotationLink ?? null,
    priceSummary: p.priceSummary ?? null,
    priceProduct: p.priceProduct ?? null,
    priceVariant: p.priceVariant ?? null,
    duration: p.duration ?? null,
    priceRows: (p.priceRows ?? []).map((row) => {
      if (!row.price && !row.product) throw new Error(`${p.slug}: a price row needs a price or a product`)
      return { item: row.item ?? null, price: row.price ?? null, group: row.group ?? null, product: row.product ?? null, variant: row.variant ?? null }
    }),
  })),
}
writeFileSync(new URL("./procedures-payload.json", import.meta.url), `${JSON.stringify(output, null, 2)}\n`)
console.log(`procedures-payload.json: ${output.categories.length} categories, ${output.procedures.length} procedures`)
