import assert from "node:assert/strict"
import test from "node:test"

import { countryAlternates, metaDescription, pageSeo } from "../src/lib/util/seo.ts"
import { productJsonLd } from "../src/lib/util/product-json-ld.ts"

const COUNTRIES = ["cz", "sk"]

test("every page names itself canonical, without the query, and its twins as hreflang", () => {
  assert.deepEqual(pageSeo("/sk/products/heal-acute", COUNTRIES), {
    alternates: {
      canonical: "/sk/products/heal-acute",
      languages: {
        "cs-CZ": "/cz/products/heal-acute",
        "cs-SK": "/sk/products/heal-acute",
        "x-default": "/cz/products/heal-acute",
      },
    },
  })
  // The home page and a nested category.
  assert.equal(pageSeo("/cz", COUNTRIES).alternates?.canonical, "/cz")
  assert.deepEqual(countryAlternates("", COUNTRIES), { "cs-CZ": "/cz", "cs-SK": "/sk", "x-default": "/cz" })
  assert.equal(pageSeo("/cz/categories/herbs/acute", COUNTRIES).alternates?.canonical, "/cz/categories/herbs/acute")
})

test("one shopper's pages get noindex instead; addresses outside the countries get nothing", () => {
  for (const path of ["/cz/cart", "/cz/checkout", "/sk/account/orders", "/cz/order/123/confirmed", "/cz/store", "/cz/newsletter/potvrzeni"]) {
    assert.deepEqual(pageSeo(path, COUNTRIES), { robots: { index: false, follow: true } }, path)
  }
  // Only the exact segment: /storefront-news would be a page of its own.
  assert.ok(pageSeo("/cz/storefront-news", COUNTRIES).alternates)
  assert.deepEqual(pageSeo("/de/shop", COUNTRIES), {})
  assert.deepEqual(pageSeo("/", COUNTRIES), {})
})

test("a meta description joins the texts as sentences and cuts at a word", () => {
  assert.equal(metaDescription(["Bylinná směs", "  Podpora  imunity. "]), "Bylinná směs. Podpora imunity.")
  assert.equal(metaDescription(["Otázka?", null, "", "Odpověď"]), "Otázka? Odpověď")
  assert.equal(metaDescription([null, undefined]), "")
  const long = metaDescription(["slovo ".repeat(50)], 20)
  assert.equal(long, "slovo slovo slovo…")
})

const variant = (over) => ({
  id: "v1",
  title: "60 tablet",
  sku: "HA-60",
  manage_inventory: true,
  allow_backorder: false,
  inventory_quantity: 3,
  calculated_price: { calculated_amount: 890, currency_code: "czk" },
  ...over,
})

test("product data: one offer with the price, currency and stock", () => {
  const data = productJsonLd(
    { title: "Heal Acute", thumbnail: "https://cdn/a.webp", images: [{ id: "i1", url: "https://cdn/a.webp" }, { id: "i2", url: "https://cdn/b.webp" }], variants: [variant()] },
    { url: "https://shop/cz/products/heal-acute", description: "Bylinná směs." }
  )
  assert.deepEqual(data, {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Heal Acute",
    description: "Bylinná směs.",
    image: ["https://cdn/a.webp", "https://cdn/b.webp"],
    offers: {
      "@type": "Offer",
      sku: "HA-60",
      price: 890,
      priceCurrency: "CZK",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      url: "https://shop/cz/products/heal-acute",
    },
  })
})

test("product data: an offer per priced variant, named; sold out without backorders", () => {
  const data = productJsonLd(
    {
      title: "Krém",
      thumbnail: null,
      images: [],
      variants: [
        variant({ title: "30 ml", sku: null, inventory_quantity: 0 }),
        variant({ title: "50 ml", sku: null, manage_inventory: false, calculated_price: { calculated_amount: 25, currency_code: "eur" } }),
        variant({ title: "Bez ceny", calculated_price: null }),
      ],
    },
    { url: "u", description: "" }
  )
  assert.equal(data.image, undefined)
  assert.equal(data.description, undefined)
  assert.deepEqual(
    data.offers.map((o) => [o.name, o.price, o.priceCurrency, o.availability.split("/").pop()]),
    [
      ["30 ml", 890, "CZK", "OutOfStock"],
      ["50 ml", 25, "EUR", "InStock"],
    ]
  )
  // No priced variant: no offers at all.
  assert.equal(productJsonLd({ title: "X", thumbnail: null, images: [], variants: [] }, { url: "u", description: "" }).offers, undefined)
})
