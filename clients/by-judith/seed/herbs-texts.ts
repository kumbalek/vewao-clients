import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"

/**
 * The Herbs products' key ingredients (vewao-clients#102), from
 * herbs-ingredients.json into herbs-texts.json: per product (by handle) a
 * `mainDescription` holding one "list with icons" block (#101) without icons,
 * so the storefront draws the logo-coloured circles. The storefront's
 * `cms:import-product-texts` writes it into empty main descriptions.
 */

type Ingredient = { title: string; part: string | null; latin: string | null; chinese: string | null; text: string }
type Source = { source: string; heading: string; products: Record<string, Ingredient[]> }

// Payload keeps ids on blocks and array rows; fixed ones keep the file stable.
const id = (...parts: string[]) => createHash("sha1").update(parts.join("/")).digest("hex").slice(0, 24)

const source = JSON.parse(readFileSync(new URL("./herbs-ingredients.json", import.meta.url), "utf8")) as Source
const products: Record<string, { mainDescription: unknown }> = {}
for (const [handle, ingredients] of Object.entries(source.products)) {
  const block = {
    type: "block",
    version: 2,
    format: "",
    fields: {
      id: id(handle, "iconList"),
      blockName: "",
      blockType: "iconList",
      heading: source.heading,
      items: ingredients.map((ingredient, index) => ({
        id: id(handle, "item", String(index)),
        title: ingredient.title,
        subtitle: [ingredient.part, ingredient.latin, ingredient.chinese].filter(Boolean).join(" · ") || null,
        text: ingredient.text,
      })),
    },
  }
  products[handle] = {
    mainDescription: { root: { type: "root", format: "", indent: 0, version: 1, direction: null, children: [block] } },
  }
}
writeFileSync(new URL("./herbs-texts.json", import.meta.url),
  `${JSON.stringify({ source: source.source, products }, null, 2)}\n`)
console.log(`herbs-texts.json: ${Object.keys(products).length} products`)
