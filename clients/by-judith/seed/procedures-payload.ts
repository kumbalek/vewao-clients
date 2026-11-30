import { readFileSync, writeFileSync } from "node:fs"

import { markdownToLexical, type LexicalState } from "./payload/markdown-lexical.ts"

/**
 * The procedure texts (vewao-clients#43) from procedures.json into
 * procedures-payload.json: categories and procedures in the shape of Payload's
 * collections, rich text as Lexical. The storefront's `cms:import-procedures`
 * creates the documents that do not exist yet.
 *
 * Markdown here: paragraphs, **bold**, *italic*, "- " bullet and "1. "
 * numbered lists, each list a block of its own.
 */

type Section =
  | { type: "text"; heading?: string; markdown: string }
  | { type: "points"; style: "headings" | "labels" | "steps"; heading?: string; intro?: string; points: [string, string][] }
  | { type: "preparation"; name: string; tagline?: string; points: [string, string][] }
type Seo = { title?: string; description?: string; keywords?: string }
type Page = { slug: string; name: string; title?: string; perex?: string; seo?: Seo; sections?: Section[] }
type Category = Page & { menuDescription?: string }
type Procedure = Page & {
  category?: string; parent?: string; annotation?: string; annotationLink?: string; ctaLabel?: string
}
type Source = { source: string; categories: Category[]; procedures: Procedure[] }

type Node = { type: string; version: number; [key: string]: unknown }

const element = (type: string, children: Node[], extra: Record<string, unknown> = {}): Node =>
  ({ type, version: 1, format: "", indent: 0, direction: "ltr", children, ...extra })

/** The inline content of one paragraph of Markdown. */
const inline = (text: string): Node[] =>
  ((markdownToLexical(text).root.children as Node[])[0]?.children as Node[] | undefined) ?? []

function richText(markdown: string): LexicalState {
  const blocks = markdown.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean)
  const children = blocks.map((block) => {
    const lines = block.split("\n")
    const bullet = lines.every((line) => line.startsWith("- "))
    const numbered = lines.every((line) => /^\d+\. /.test(line))
    if (!bullet && !numbered) return element("paragraph", inline(block), { textFormat: 0, textStyle: "" })
    const items = lines.map((line, index) =>
      element("listitem", inline(line.replace(bullet ? /^- / : /^\d+\. /, "")), { value: index + 1 }))
    return element("list", items, bullet
      ? { listType: "bullet", tag: "ul", start: 1 }
      : { listType: "number", tag: "ol", start: 1 })
  })
  return { root: element("root", children) as LexicalState["root"] }
}

function section(section: Section): Record<string, unknown> {
  switch (section.type) {
    case "text":
      return { blockType: "textSection", heading: section.heading ?? null, content: richText(section.markdown) }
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
  perex: p.perex ?? null,
  sections: (p.sections ?? []).map(section),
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
    category: p.category ?? null,
    parent: p.parent ?? null,
    annotation: p.annotation ?? null,
    annotationLink: p.annotationLink ?? null,
    ctaLabel: p.ctaLabel ?? null,
  })),
}
writeFileSync(new URL("./procedures-payload.json", import.meta.url), `${JSON.stringify(output, null, 2)}\n`)
console.log(`procedures-payload.json: ${output.categories.length} categories, ${output.procedures.length} procedures`)
