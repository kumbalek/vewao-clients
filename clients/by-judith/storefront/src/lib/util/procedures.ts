import type { Tint } from "../../modules/common/glass/tints"
import type { Procedure } from "../../cms/payload-types"

/**
 * The clinic's procedures as the shop shows them (#43): categories, their
 * procedures and one level of sub-procedures, all at /<slug>. Pure, so the
 * menu, the pages and Ceník follow the same rules and can be tested alone.
 */

export type ProcedureImage = { url: string; alt: string | null; width?: number | null; height?: number | null }
/** The shop's product a price comes from (#128): its handle, and one of its variants by name. */
export type PriceSource = { handle: string; variant: string | null }
/** The shop's product page a price links to, and the product's name for the link. */
export type PriceLink = { href: string; title: string }
/**
 * A Ceník row (#128): `group` is the heading it shares with the rows next to
 * it, e.g. Prime Plus. With a source, the shop's price and a link replace the
 * typed price, which may then be empty.
 */
export type PriceRow = { item: string | null; price: string | null; group: string | null; source: PriceSource | null; link: PriceLink | null }
/** A row as shown: it has a price. */
export type ShownPriceRow = PriceRow & { price: string }
export type PriceGroup = { group: string | null; rows: ShownPriceRow[] }
export type ProcedureSection = NonNullable<Procedure["sections"]>[number]
export type Seo = { title: string | null; description: string | null }

type Page = {
  id: number
  slug: string
  /** Shop path without the country, e.g. /modelace-rtu. */
  href: string
  name: string
  /** H1: the page heading, else the menu name. */
  title: string
  /** The smaller line under the H1 (owner, 2026-12-05). */
  subtitle: string | null
  perex: string | null
  image: ProcedureImage | null
  sections: ProcedureSection[]
  seo: Seo
}

export type CategoryEntry = Page & { menuDescription: string | null }

/** A point of how a procedure goes, e.g. "Osobní konzultace" and what happens in it. */
export type CardPoint = { label: string; text: string }

type DetailsPoint = NonNullable<NonNullable<Procedure["details"]>["points"]>[number]
/** A short procedure's device or preparation (Dermapen™ 4) with its labelled points, rich text. */
export type ProcedureDetails = { name: string | null; tagline: string | null; points: Pick<DetailsPoint, "label" | "text">[] }

export type ProcedureEntry = Page & {
  /** The card under the headline: its heading (else the default), how the procedure goes, its video. */
  card: { heading: string | null; points: CardPoint[]; videoId: number | null }
  /** Its details box in the left column, apart from the content (owner, 2026-12-05); null if empty. */
  details: ProcedureDetails | null
  categoryId: number | null
  parentId: number | null
  ctaLabel: string | null
  ctaHref: string | null
  annotation: string | null
  annotationLink: string | null
  priceSummary: string | null
  /** The shop's product the short price comes from, and the link to it once the shop has filled it in. */
  priceSource: PriceSource | null
  priceLink: PriceLink | null
  duration: string | null
  /** Visible rows only. */
  priceRows: PriceRow[]
}

export type ProcedureBranch = { procedure: ProcedureEntry; children: ProcedureEntry[] }
export type CategoryBranch = { category: CategoryEntry; procedures: ProcedureBranch[] }

export const procedureHref = (slug: string) => `/${slug}`

/** Categories in menu order, each with its procedures and their sub-procedures, in menu order. */
export function procedureTree(categories: CategoryEntry[], procedures: ProcedureEntry[]): CategoryBranch[] {
  return categories.map((category) => ({
    category,
    procedures: procedures
      .filter((p) => p.parentId === null && p.categoryId === category.id)
      .map((procedure) => ({ procedure, children: procedures.filter((s) => s.parentId === procedure.id) })),
  }))
}

export type Located =
  | { kind: "category"; branch: CategoryBranch }
  | {
      kind: "procedure"
      category: CategoryEntry
      parent: ProcedureEntry | null
      procedure: ProcedureEntry
      children: ProcedureEntry[]
      /** The other procedures beside it: under the same parent, or in the same category. */
      siblings: ProcedureEntry[]
    }

/** The page at /<slug>: a category, a procedure or a sub-procedure. */
export function locate(tree: CategoryBranch[], slug: string): Located | null {
  for (const branch of tree) {
    if (branch.category.slug === slug) return { kind: "category", branch }
    for (const { procedure, children } of branch.procedures) {
      if (procedure.slug === slug) {
        const siblings = branch.procedures.map((b) => b.procedure).filter((p) => p.id !== procedure.id)
        return { kind: "procedure", category: branch.category, parent: null, procedure, children, siblings }
      }
      const sub = children.find((c) => c.slug === slug)
      if (sub) {
        return {
          kind: "procedure",
          category: branch.category,
          parent: procedure,
          procedure: sub,
          children: [],
          siblings: children.filter((c) => c.id !== sub.id),
        }
      }
    }
  }
  return null
}

/** The herbal procedures, by slug: their pieces are the hero's green (its Herbs slide links chinese-herbs-formula). */
const HERB_SLUGS = new Set(["chinese-herbs-formula", "bylinna-fytoterapie"])
/** The categories' colours, by slug: Východní medicína red, Západní medicína gold, as the hero's slides. */
const CATEGORY_TINTS: Record<string, Tint> = {
  "tradicni-cinska-medicina": "east",
  "zapadni-medicina": "west",
}

/** The colour of a category's headline pieces (owner, 2026-12-05); null (clear glass) for one without. */
export function categoryTint(category: CategoryEntry): Tint | null {
  return CATEGORY_TINTS[category.slug] ?? null
}

/**
 * The colour of a procedure's headline pieces (owner, 2026-12-05): the hero's
 * palette for what it is, green for herbs, else its category's. A
 * sub-procedure follows its parent.
 */
export function procedureTint(located: Extract<Located, { kind: "procedure" }>): Tint | null {
  if (HERB_SLUGS.has(located.procedure.slug) || (located.parent && HERB_SLUGS.has(located.parent.slug))) return "herbs"
  return categoryTint(located.category)
}

/** The card's colour by category (owner, 2026-12-05): Východní medicína #EBD2B4, its herbs too; Západní medicína #E3DDC9. */
const CARD_TONES: Partial<Record<Tint, string>> = { east: "bg-sand", west: "bg-linen" }

/** A category's background class: its procedures' cards and its part of Ceník. */
export const categoryTone = (category: { slug: string }) => CARD_TONES[CATEGORY_TINTS[category.slug]] ?? "bg-greige"

/**
 * The action card under a procedure's headline (owner, 2026-12-05): its
 * heading, else the default ("Jak probíhá procedura"); how it goes in points,
 * or until an editor writes them placeholders for the content to come; the
 * editor's button if there is one; its category's colour.
 */
export function procedureCard(
  located: Extract<Located, { kind: "procedure" }>,
  defaults: { heading: string; placeholders: CardPoint[] }
): { heading: string; points: CardPoint[]; cta: { label: string; href: string } | null; tone: string } {
  const { procedure } = located
  return {
    heading: procedure.card.heading || defaults.heading,
    points: procedure.card.points.length ? procedure.card.points : defaults.placeholders,
    cta: procedure.ctaLabel && procedure.ctaHref ? { label: procedure.ctaLabel, href: procedure.ctaHref } : null,
    tone: categoryTone(located.category),
  }
}

/** Home → category → parent: the pages above one. */
export function breadcrumbs(located: Located): { name: string; href: string }[] {
  if (located.kind === "category") return []
  return [located.category, ...(located.parent ? [located.parent] : [])].map((p) => ({ name: p.name, href: p.href }))
}

export type MenuProcedure = { title: string; href: string; children: { title: string; href: string }[] }
export type MenuCategory = { title: string; description: string | null; href: string; procedures: MenuProcedure[] }

/** The header's Procedury menu. */
export function procedureMenu(tree: CategoryBranch[]): MenuCategory[] {
  return tree.map(({ category, procedures }) => ({
    title: category.name,
    description: category.menuDescription,
    href: category.href,
    procedures: procedures.map(({ procedure, children }) => ({
      title: procedure.name,
      href: procedure.href,
      children: children.map((c) => ({ title: c.name, href: c.href })),
    })),
  }))
}

export type PriceListEntry = {
  slug: string
  name: string
  href: string
  duration: string | null
  rows: ShownPriceRow[]
  children: PriceListEntry[]
}
export type PriceListSection = { slug: string; name: string; href: string; tone: string; entries: PriceListEntry[] }

const shown = (row: PriceRow): row is ShownPriceRow => Boolean(row.price)

/** The rows that have a price: a row with only a product the shop does not offer has none. */
export const shownPriceRows = (rows: PriceRow[]): ShownPriceRow[] => rows.filter(shown)

/** A procedure's Ceník rows: its visible rows that have a price, else its short price as one row. */
export function priceRowsOf(procedure: ProcedureEntry): ShownPriceRow[] {
  if (procedure.priceRows.length) return shownPriceRows(procedure.priceRows)
  return procedure.priceSummary
    ? [{ item: null, price: procedure.priceSummary, group: null, source: procedure.priceSource, link: procedure.priceLink }]
    : []
}

/** Rows under their headings: rows next to each other with the same group share one; rows without a group have none. */
export function priceGroups(rows: ShownPriceRow[]): PriceGroup[] {
  const groups: PriceGroup[] = []
  for (const row of rows) {
    const last = groups.at(-1)
    if (last && last.group === row.group) last.rows.push(row)
    else groups.push({ group: row.group, rows: [row] })
  }
  return groups
}

/** A price as it wraps: never between "od" and its amount, or an amount and its currency ("od 1.000 Kč / útvar"). */
export function priceText(price: string): string {
  return price.replace(/\b(od|do) (?=\d)/gi, "$1\u00a0").replace(/(\d) (?=Kč|€|EUR)/g, "$1\u00a0")
}

/** The one row of a procedure priced as a whole, to show beside its name; null if it has items or groups. */
export function singlePrice(rows: ShownPriceRow[]): ShownPriceRow | null {
  return rows.length === 1 && !rows[0].item && !rows[0].group ? rows[0] : null
}

/**
 * A procedure's "Zakoupit poukaz" buttons in Ceník (owner, 2026-12-05): one
 * per shop product its prices come from, in their order. With more than one,
 * each is told apart by its rows' group (Prime, Prime Plus), else the product's name.
 */
export function purchaseLinks(rows: ShownPriceRow[]): { link: PriceLink; label: string | null }[] {
  const byProduct = new Map<string, { link: PriceLink; group: string | null }>()
  for (const row of rows) {
    if (row.link && !byProduct.has(row.link.href)) byProduct.set(row.link.href, { link: row.link, group: row.group })
  }
  const links = Array.from(byProduct.values())
  return links.map(({ link, group }) => ({ link, label: links.length > 1 ? (group ?? link.title) : null }))
}

/**
 * The handles of the shop's products a procedure's prices come from, each
 * once, short price first: the product cards of its "Zakoupit poukaz" box
 * (owner, 2026-12-05). Only products the shop offers: their prices have a link.
 */
export function purchaseHandles(procedure: ProcedureEntry): string[] {
  const sources = [procedure.priceLink ? procedure.priceSource : null, ...procedure.priceRows.map((row) => (row.link ? row.source : null))]
  return Array.from(new Set(sources.flatMap((source) => (source ? [source.handle] : []))))
}

/** A shop product with its variants' prices for the page's region, formatted as the shop shows them. */
export type ShopProduct = { handle: string; title: string; variants: { title: string; amount: number; price: string }[] }

/** A variant name as editors and the shop may write it: case and spacing do not matter. */
export const variantKey = (title: string) => title.trim().replace(/\s+/g, " ").toLocaleLowerCase("cs")

/**
 * A product's price as a price list shows it (#128): the named variant's;
 * without a name the cheapest, "od …" if its variants cost different amounts.
 * Null for a variant it does not have, or without prices.
 */
export function shopPrice(product: ShopProduct, variant: string | null): string | null {
  if (variant) return product.variants.find((v) => variantKey(v.title) === variantKey(variant))?.price ?? null
  if (!product.variants.length) return null
  const cheapest = product.variants.reduce((a, b) => (b.amount < a.amount ? b : a))
  const differ = new Set(product.variants.map((v) => v.amount)).size > 1
  return differ ? `od ${cheapest.price}` : cheapest.price
}

/** A price from the shop with a link to its product; a product the shop does not offer leaves the typed price, unlinked. */
function fromShop(typed: string | null, source: PriceSource | null, products: Map<string, ShopProduct>) {
  const product = source ? products.get(source.handle) : undefined
  if (!source || !product) return { price: typed, link: null }
  return {
    price: shopPrice(product, source.variant) ?? typed,
    link: { href: `/products/${source.handle}`, title: product.title },
  }
}

/** The handles of the products the procedures' prices come from, each once. */
export function priceSourceHandles(procedures: ProcedureEntry[]): string[] {
  const sources = procedures.flatMap((p) => [p.priceSource, ...p.priceRows.map((row) => row.source)])
  return Array.from(new Set(sources.flatMap((source) => (source ? [source.handle] : []))))
}

/** A procedure with the shop's prices and links where its prices have a product (#128). */
export function withShopPrices(procedure: ProcedureEntry, products: Map<string, ShopProduct>): ProcedureEntry {
  const summary = fromShop(procedure.priceSummary, procedure.priceSource, products)
  return {
    ...procedure,
    priceSummary: summary.price,
    priceLink: summary.link,
    priceRows: procedure.priceRows.map((row) => ({ ...row, ...fromShop(row.price, row.source, products) })),
  }
}

/** Ceník: every category with its priced procedures and sub-procedures, in menu order. */
export function priceList(tree: CategoryBranch[]): PriceListSection[] {
  const entry = (procedure: ProcedureEntry, children: PriceListEntry[]): PriceListEntry => ({
    slug: procedure.slug,
    name: procedure.name,
    href: procedure.href,
    duration: procedure.duration,
    rows: priceRowsOf(procedure),
    children,
  })
  return tree
    .map(({ category, procedures }) => ({
      slug: category.slug,
      name: category.name,
      href: category.href,
      tone: categoryTone(category),
      entries: procedures
        .map(({ procedure, children }) =>
          entry(procedure, children.map((c) => entry(c, [])).filter((c) => c.rows.length))
        )
        .filter((e) => e.rows.length || e.children.length),
    }))
    .filter((section) => section.entries.length)
}
