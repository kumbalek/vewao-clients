import { createHash } from "node:crypto"

import { markdownToLexical, type LexicalState } from "./markdown-lexical.ts"

/**
 * Payload rich text (Lexical) from a little Markdown, for content files
 * (procedures, microsites): blocks separated by blank lines, each a paragraph,
 * a "## "/"### " heading, a "- " bullet list or a "1. " numbered list, with
 * **bold** and *italic* inside. A part may instead be an icon list, the
 * storefront's "Seznam s ikonami" block (vewao-clients#101).
 */

type Node = { type: string; version: number; [key: string]: unknown }
export type IconListPart = {
  iconList: { heading?: string; items: { title: string; subtitle?: string; text?: string }[] }
}
export type RichTextPart = string | IconListPart

const element = (type: string, children: Node[], extra: Record<string, unknown> = {}): Node =>
  ({ type, version: 1, format: "", indent: 0, direction: "ltr", children, ...extra })

/** The inline content of one paragraph of Markdown. */
const inline = (text: string): Node[] =>
  ((markdownToLexical(text).root.children as Node[])[0]?.children as Node[] | undefined) ?? []

/** Stable ids for Payload's block and row ids, so regenerated files do not churn. */
const stableId = (...parts: string[]) => createHash("sha1").update(parts.join("/")).digest("hex").slice(0, 24)

function markdownNodes(markdown: string): Node[] {
  return markdown.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean).map((block) => {
    const heading = /^(#{2,3}) (.+)$/.exec(block)
    if (heading && !block.includes("\n")) return element("heading", inline(heading[2]!), { tag: `h${heading[1]!.length}` })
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
}

function iconListNode(part: IconListPart, key: string): Node {
  return {
    type: "block",
    version: 2,
    format: "",
    fields: {
      id: stableId(key, "iconList"),
      blockName: "",
      blockType: "iconList",
      heading: part.iconList.heading ?? null,
      items: part.iconList.items.map((item, index) => ({
        id: stableId(key, "item", String(index)),
        title: item.title,
        subtitle: item.subtitle ?? null,
        text: item.text ?? null,
      })),
    },
  }
}

/** `key` names the content (e.g. its page and position) to derive stable block ids. */
export function richText(content: string | RichTextPart[], key = ""): LexicalState {
  const parts = typeof content === "string" ? [content] : content
  const children = parts.flatMap((part, index) =>
    typeof part === "string" ? markdownNodes(part) : [iconListNode(part, `${key}/${index}`)])
  return { root: element("root", children) as LexicalState["root"] }
}
