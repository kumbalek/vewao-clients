import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import test from "node:test"

import { RESERVED_SLUGS } from "../src/cms/lib/reserved-slugs.ts"
import {
  breadcrumbs,
  categoryTint,
  locate,
  priceGroups,
  priceList,
  priceSourceHandles,
  procedureCard,
  procedureMenu,
  procedureTint,
  priceText,
  procedureTree,
  purchaseHandles,
  purchaseLinks,
  shopPrice,
  shownPriceRows,
  singlePrice,
  withShopPrices,
} from "../src/lib/util/procedures.ts"

const page = (id, slug, extra = {}) => ({
  id,
  slug,
  href: `/${slug}`,
  name: slug,
  title: slug,
  subtitle: null,
  perex: null,
  image: null,
  sections: [],
  seo: { title: null, description: null },
  ...extra,
})
const category = (id, slug) => page(id, slug, { menuDescription: null })
const procedure = (
  id,
  slug,
  { categoryId = null, parentId = null, priceRows = [], priceSummary = null, priceSource = null, perex = null, card = {}, ctaLabel = null, ctaHref = null } = {}
) =>
  page(id, slug, {
    perex,
    card: { heading: null, points: [], videoId: null, ...card },
    details: null,
    categoryId,
    parentId,
    priceRows,
    priceSummary,
    priceSource,
    priceLink: null,
    ctaLabel,
    ctaHref,
    annotation: null,
    annotationLink: null,
    duration: null,
  })

const categories = [category(1, "vychodni-medicina"), category(2, "zapadni-medicina")]
const procedures = [
  procedure(10, "diagnostika-tcm", { categoryId: 1, priceSummary: "1.500 Kč" }),
  procedure(11, "akupunktura", { categoryId: 1 }),
  procedure(20, "injekcni-aplikace", { categoryId: 2 }),
  procedure(21, "modelace-rtu", { parentId: 20, priceRows: [{ item: "Baby Lips", price: "5.900 Kč", group: null, source: null, link: null }] }),
  procedure(22, "botulotoxin", { parentId: 20 }),
  procedure(30, "plasticka-chirurgie", { categoryId: 2 }),
]
const tree = procedureTree(categories, procedures)

test("the tree keeps menu order and puts sub-procedures under their parent", () => {
  assert.deepEqual(
    tree.map((b) => [b.category.slug, b.procedures.map((p) => [p.procedure.slug, p.children.map((c) => c.slug)])]),
    [
      ["vychodni-medicina", [["diagnostika-tcm", []], ["akupunktura", []]]],
      ["zapadni-medicina", [["injekcni-aplikace", ["modelace-rtu", "botulotoxin"]], ["plasticka-chirurgie", []]]],
    ]
  )
})

test("a slug finds a category, a procedure or a sub-procedure with its place in the tree", () => {
  assert.equal(locate(tree, "zapadni-medicina").kind, "category")

  const top = locate(tree, "injekcni-aplikace")
  assert.equal(top.parent, null)
  assert.deepEqual(top.children.map((c) => c.slug), ["modelace-rtu", "botulotoxin"])
  assert.deepEqual(top.siblings.map((s) => s.slug), ["plasticka-chirurgie"])
  assert.deepEqual(breadcrumbs(top), [{ name: "zapadni-medicina", href: "/zapadni-medicina" }])

  const sub = locate(tree, "modelace-rtu")
  assert.equal(sub.category.slug, "zapadni-medicina")
  assert.equal(sub.parent.slug, "injekcni-aplikace")
  assert.deepEqual(sub.siblings.map((s) => s.slug), ["botulotoxin"])
  assert.deepEqual(breadcrumbs(sub).map((b) => b.href), ["/zapadni-medicina", "/injekcni-aplikace"])

  assert.equal(locate(tree, "neexistuje"), null)
})

test("the headline pieces take the hero's colours: herbs green, Východní medicína red, Západní medicína gold", () => {
  const live = procedureTree(
    [category(1, "tradicni-cinska-medicina"), category(2, "zapadni-medicina"), category(3, "nova-kategorie")],
    [
      procedure(10, "tradicni-akupunktura", { categoryId: 1 }),
      procedure(11, "chinese-herbs-formula", { categoryId: 1 }),
      procedure(12, "bylinna-fytoterapie", { categoryId: 1 }),
      procedure(13, "receptura", { parentId: 12 }),
      procedure(20, "pristrojove-osetreni", { categoryId: 2 }),
      procedure(21, "ultherapy-prime", { parentId: 20 }),
      procedure(30, "novinka", { categoryId: 3 }),
    ]
  )
  const tint = (slug) => procedureTint(locate(live, slug))
  assert.equal(tint("tradicni-akupunktura"), "east")
  assert.equal(tint("chinese-herbs-formula"), "herbs")
  assert.equal(tint("bylinna-fytoterapie"), "herbs")
  assert.equal(tint("receptura"), "herbs")
  assert.equal(tint("pristrojove-osetreni"), "west")
  assert.equal(tint("ultherapy-prime"), "west")
  // A category without a colour keeps the clear glass.
  assert.equal(tint("novinka"), null)
  // The category pages' own headlines: the same colours.
  assert.deepEqual(
    [category(1, "tradicni-cinska-medicina"), category(2, "zapadni-medicina"), category(3, "nova-kategorie")].map(categoryTint),
    ["east", "west", null]
  )
})

test("the card under the headline: how the procedure goes in points, placeholders until written, its category's colour", () => {
  const placeholders = [{ label: "Jak dlouho trvá", text: "Doplníme." }]
  const defaults = { heading: "Jak probíhá procedura", placeholders }
  const live = procedureTree(
    [category(1, "tradicni-cinska-medicina"), category(2, "zapadni-medicina"), category(3, "nova-kategorie")],
    [
      procedure(10, "diagnostika-tcm", { categoryId: 1, perex: "Perex." }),
      procedure(11, "chinese-herbs-formula", {
        categoryId: 1,
        card: { heading: "Jak vzniká vaše směs", points: [{ label: "Konzultace", text: "Pulz a jazyk." }, { label: "Kontrola", text: "Po 3 týdnech." }] },
      }),
      procedure(20, "plexr", { categoryId: 2, ctaLabel: "Koupit poukaz", ctaHref: "/products/plexr" }),
      procedure(30, "novinka", { categoryId: 3 }),
    ]
  )
  // No points yet: the placeholders.
  const tcm = procedureCard(locate(live, "diagnostika-tcm"), defaults)
  assert.equal(tcm.heading, "Jak probíhá procedura")
  assert.deepEqual(tcm.points, placeholders)
  assert.equal(tcm.tone, "bg-sand")
  // No button unless an editor placed one.
  assert.equal(tcm.cta, null)

  // Its own heading where the default does not fit.
  const herbs = procedureCard(locate(live, "chinese-herbs-formula"), defaults)
  assert.equal(herbs.heading, "Jak vzniká vaše směs")
  assert.deepEqual(herbs.points, [
    { label: "Konzultace", text: "Pulz a jazyk." },
    { label: "Kontrola", text: "Po 3 týdnech." },
  ])
  // Its colour is its category's, Východní medicína.
  assert.equal(herbs.tone, "bg-sand")

  const plexr = procedureCard(locate(live, "plexr"), defaults)
  assert.deepEqual(plexr.cta, { label: "Koupit poukaz", href: "/products/plexr" })
  assert.equal(plexr.tone, "bg-linen")

  assert.equal(procedureCard(locate(live, "novinka"), defaults).tone, "bg-greige")
})

test("a procedure outside the tree is not found: no category, or a missing parent", () => {
  const orphans = procedureTree(categories, [procedure(40, "bez-kategorie"), procedure(41, "bez-rodice", { parentId: 99 })])
  assert.equal(locate(orphans, "bez-kategorie"), null)
  assert.equal(locate(orphans, "bez-rodice"), null)
})

test("the menu lists categories, procedures and sub-procedures", () => {
  const [east, west] = procedureMenu(tree)
  assert.deepEqual(east.procedures.map((p) => p.href), ["/diagnostika-tcm", "/akupunktura"])
  assert.deepEqual(west.procedures[0].children, [
    { title: "modelace-rtu", href: "/modelace-rtu" },
    { title: "botulotoxin", href: "/botulotoxin" },
  ])
})

test("Ceník lists priced procedures; a parent without prices stays as the heading of its priced sub-procedures", () => {
  const sections = priceList(tree)
  assert.deepEqual(
    sections.map((s) => [s.slug, s.entries.map((e) => [e.slug, e.rows, e.children.map((c) => [c.slug, c.rows])])]),
    [
      ["vychodni-medicina", [["diagnostika-tcm", [{ item: null, price: "1.500 Kč", group: null, source: null, link: null }], []]]],
      ["zapadni-medicina", [["injekcni-aplikace", [], [["modelace-rtu", [{ item: "Baby Lips", price: "5.900 Kč", group: null, source: null, link: null }]]]]]],
    ]
  )
  // Each category in its colour; vychodni-medicina is not the shop's slug, so it has none.
  assert.deepEqual(sections.map((s) => s.tone), ["bg-greige", "bg-linen"])
})

test("Ceník groups neighbouring rows of the same group and shows a whole procedure's one price beside its name", () => {
  const row = (item, price, group = null) => ({ item, price, group, source: null, link: null })
  const rows = [
    row("Brow lift", "6.000 Kč", "Ultherapy® Prime"),
    row("Krk", "15.000 Kč", "Ultherapy® Prime"),
    row("Brow lift", "9.000 Kč", "Ultherapy® Prime Plus"),
    row("Konzultace", "zdarma"),
    row("Dekolt", "17.000 Kč", "Ultherapy® Prime"),
  ]
  assert.deepEqual(
    priceGroups(rows).map((g) => [g.group, g.rows.map((r) => r.price)]),
    [
      ["Ultherapy® Prime", ["6.000 Kč", "15.000 Kč"]],
      ["Ultherapy® Prime Plus", ["9.000 Kč"]],
      [null, ["zdarma"]],
      // Not next to the first rows of its group: its own heading, in the editor's order.
      ["Ultherapy® Prime", ["17.000 Kč"]],
    ]
  )
  assert.deepEqual(priceGroups([]), [])

  assert.equal(singlePrice([row(null, "17.000 Kč")])?.price, "17.000 Kč")
  assert.equal(singlePrice([row("Baby Lips", "5.900 Kč")]), null)
  assert.equal(singlePrice([row(null, "6.000 Kč", "Ultherapy® Prime")]), null)
  assert.equal(singlePrice([row(null, "1 Kč"), row(null, "2 Kč")]), null)
  assert.equal(singlePrice([]), null)

  // Wraps only where a reader would break it.
  const nb = "\u00a0"
  assert.equal(priceText("od 1.000 Kč / útvar"), `od${nb}1.000${nb}Kč / útvar`)
  assert.equal(priceText("2.500 Kč / 1,5 ml"), `2.500${nb}Kč / 1,5 ml`)
  assert.equal(priceText("od 2.500 Kč dle rozsahu"), `od${nb}2.500${nb}Kč dle rozsahu`)
  assert.equal(priceText("40 €"), `40${nb}€`)
  assert.equal(priceText("dle doporučení"), "dle doporučení")
})

test("a price from a shop product shows the shop's price and links to the product; without the product, the typed price", () => {
  const partie = {
    handle: "ultherapy-aplikace-na-jednotlive-partie",
    title: "Prime: Aplikace na jednotlivé partie",
    variants: [
      { title: "Brow lift", amount: 6000, price: "6.000 Kč" },
      { title: "Horní část krku/podbradek", amount: 15000, price: "15.000 Kč" },
    ],
  }
  const diagnostika = { handle: "vstupni-diagnostika", title: "Vstupní diagnostika", variants: [{ title: "Default", amount: 1500, price: "1.500 Kč" }] }
  // A variant by name, whatever its case and spacing; without one the cheapest, "od" when the variants differ.
  assert.equal(shopPrice(partie, " horní  část krku/podbradek "), "15.000 Kč")
  assert.equal(shopPrice(partie, null), "od 6.000 Kč")
  assert.equal(shopPrice(diagnostika, null), "1.500 Kč")
  assert.equal(shopPrice(partie, "Dekolt"), null)
  assert.equal(shopPrice({ ...partie, variants: [] }, null), null)

  const source = (handle, variant = null) => ({ handle, variant })
  const linked = (item, price, src) => ({ item, price, group: null, source: src, link: null })
  const entry = procedure(10, "ultherapy-prime", {
    categoryId: 2,
    priceSummary: "3.000 Kč",
    priceSource: source("vstupni-diagnostika"),
    priceRows: [
      linked("Brow lift", null, source(partie.handle, "Brow lift")),
      linked("Dekolt", "17.000 Kč", source(partie.handle, "Dekolt")),
      linked("Konzultace", "zdarma", null),
      linked("Krk", null, source("vyprodano", "Krk")),
    ],
  })
  assert.deepEqual(priceSourceHandles([entry, entry]), ["vstupni-diagnostika", partie.handle, "vyprodano"])

  const priced = withShopPrices(entry, new Map([[partie.handle, partie], [diagnostika.handle, diagnostika]]))
  assert.equal(priced.priceSummary, "1.500 Kč")
  assert.deepEqual(priced.priceLink, { href: "/products/vstupni-diagnostika", title: "Vstupní diagnostika" })
  assert.deepEqual(
    priced.priceRows.map((r) => [r.item, r.price, r.link?.href ?? null]),
    [
      ["Brow lift", "6.000 Kč", `/products/${partie.handle}`],
      // A variant the product does not have: the typed price, still linked to the product.
      ["Dekolt", "17.000 Kč", `/products/${partie.handle}`],
      ["Konzultace", "zdarma", null],
      // A product the shop does not offer and no typed price: no price, so the row is not shown.
      ["Krk", null, null],
    ]
  )
  assert.deepEqual(shownPriceRows(priced.priceRows).map((r) => r.item), ["Brow lift", "Dekolt", "Konzultace"])

  // Ceník's purchase buttons: one per product; told apart by group when there are several.
  const bought = (item, group, href, title) => ({ item, price: "1 Kč", group, source: null, link: href ? { href, title } : null })
  assert.deepEqual(purchaseLinks([bought("1 sezení", "Senior", null), bought("5 sezení", "Senior", "/products/balicek", "Balíček")]), [
    { link: { href: "/products/balicek", title: "Balíček" }, label: null },
  ])
  assert.deepEqual(
    purchaseLinks([
      bought("Brow lift", "Prime", "/products/prime", "Prime partie"),
      bought("Krk", "Prime", "/products/prime", "Prime partie"),
      bought("Brow lift", "Prime Plus", "/products/plus", "Plus partie"),
      bought("Konzultace", null, "/products/konzultace", "Konzultace"),
    ]).map((p) => [p.link.href, p.label]),
    [["/products/prime", "Prime"], ["/products/plus", "Prime Plus"], ["/products/konzultace", "Konzultace"]]
  )
  assert.deepEqual(purchaseLinks([bought("Krk", null, null)]), [])

  // The page's voucher cards: the products the shop offers, each once, short price first.
  assert.deepEqual(purchaseHandles(priced), ["vstupni-diagnostika", partie.handle])
  assert.deepEqual(purchaseHandles(withShopPrices(entry, new Map())), [])

  // The shop unreachable: typed prices, no links.
  const offline = withShopPrices(entry, new Map())
  assert.equal(offline.priceSummary, "3.000 Kč")
  assert.equal(offline.priceLink, null)
  assert.deepEqual(shownPriceRows(offline.priceRows).map((r) => [r.item, r.link]), [["Dekolt", null], ["Konzultace", null]])
})

test("reserved slugs are exactly the shop's page folders next to /<slug>", () => {
  const dir = new URL("../src/app/(storefront)/[countryCode]/(main)/", import.meta.url)
  const folders = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("[") && !d.name.startsWith("("))
    .map((d) => d.name)
    .sort()
  assert.deepEqual([...RESERVED_SLUGS].sort(), folders)
})
