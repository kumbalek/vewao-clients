import assert from "node:assert/strict"
import test from "node:test"

import { richText } from "./rich-text.ts"

type Node = { type: string; [key: string]: unknown }
const children = (markdown: Parameters<typeof richText>[0], key?: string) =>
  richText(markdown, key).root.children as unknown as Node[]
const texts = (node: Node) => ((node.children as Node[]) ?? []).map((child) => child.text).join("")

test("headings, lists and paragraphs become their Lexical nodes", () => {
  const [h2, paragraph, bullets, steps] = children("## Nadpis\n\nOdstavec s **tučným**.\n\n- první\n- druhá\n\n1. krok\n2. další")
  assert.equal(h2!.type, "heading")
  assert.equal(h2!.tag, "h2")
  assert.equal(texts(h2!), "Nadpis")
  assert.equal(paragraph!.type, "paragraph")
  assert.deepEqual((paragraph!.children as Node[]).map((n) => [n.text, n.format]), [["Odstavec s ", 0], ["tučným", 1], [".", 0]])
  assert.equal(bullets!.listType, "bullet")
  assert.deepEqual((bullets!.children as Node[]).map(texts), ["první", "druhá"])
  assert.equal(steps!.listType, "number")
  assert.deepEqual((steps!.children as Node[]).map((item) => item.value), [1, 2])
})

test("an icon list part becomes the storefront's block, with ids stable per key", () => {
  const part = { iconList: { heading: "Klíčové složky", items: [{ title: "Kozinec", subtitle: "Huang Qi", text: "Bylina." }] } }
  const [block] = children([part], "allergy/0")
  assert.equal(block!.type, "block")
  const fields = block!.fields as { blockType: string; id: string; items: { id: string; title: string; subtitle: string }[] }
  assert.equal(fields.blockType, "iconList")
  assert.equal(fields.items[0]!.subtitle, "Huang Qi")
  const [again] = children([part], "allergy/0")
  assert.equal((again!.fields as { id: string }).id, fields.id)
  const [other] = children([part], "energy/0")
  assert.notEqual((other!.fields as { id: string }).id, fields.id)
})

test("a block mixing a list and other lines stays a paragraph", () => {
  const [paragraph] = children("Úvod:\n- jedna")
  assert.equal(paragraph!.type, "paragraph")
})
