import { expect, test } from "@playwright/test"

import { NEEDS_PAYLOAD, hasPayload } from "./support/payload"

const MOCK = "http://127.0.0.1:9101"
const SHOP = "http://127.0.0.1:8101"

test.use({ reducedMotion: "reduce" })

test.beforeEach(async ({ context, request }) => {
  await request.post(`${MOCK}/__reset`)
  await context.addCookies([
    { name: "_medusa_cart_id", value: `cart_test_${crypto.randomUUID()}`, url: SHOP, sameSite: "Lax" },
    { name: "_medusa_cache_id", value: crypto.randomUUID(), url: SHOP, sameSite: "Lax" },
  ])
})

test("Ceník lists every priced procedure by category, with buttons and the shop under it", async ({ page }) => {
  test.skip(!hasPayload, NEEDS_PAYLOAD)
  await page.goto("/cz/cenik")
  await expect(page.getByRole("heading", { name: "Ceník", level: 1 })).toBeVisible()
  // No booking (owner, 2026-12-03): the clinic takes appointments by phone and e-mail (#128).
  await expect(page.getByRole("main").getByRole("link", { name: /Rezervovat/ })).toHaveCount(0)
  // No intro or contact button around the list (owner, 2026-12-05).
  await expect(page.getByRole("main").getByRole("link", { name: "Kontakt a otevírací doba" })).toHaveCount(0)

  const sections = page.getByTestId("price-list-section")
  await expect(sections.getByRole("heading", { level: 2 })).toHaveText(["Východní medicína", "Západní medicína"])
  // Names and prices are text: the buttons lead on (owner, 2026-12-05).
  await expect(sections.getByRole("heading").getByRole("link")).toHaveCount(0)
  // No jump links to the categories (owner, 2026-12-05); their anchors stay for links from elsewhere.
  await expect(page.getByRole("navigation", { name: "Kategorie ceníku" })).toHaveCount(0)
  await expect(sections.nth(1)).toHaveAttribute("id", "cenik-zapadni-medicina")

  // Druhá procedura has no price; hidden rows stay in the CMS.
  const east = sections.first()
  await expect(east.getByRole("heading", { level: 3 })).toHaveText(["Testovací procedura"])
  await expect(east.getByRole("term")).toHaveText(["Jedno sezení", "Balíček 5 sezení"])
  await expect(east.getByRole("definition")).toHaveText(["1.000 Kč", "4.000 Kč"])
  await expect(east.getByRole("definition").getByRole("link")).toHaveCount(0)
  await expect(east.getByRole("link", { name: "Více o proceduře: Testovací procedura" })).toHaveAttribute("href", "/cz/testovaci-procedura")
  // Its prices are typed, from no shop product: no voucher to buy.
  await expect(east.getByTestId("price-list-buy")).toHaveCount(0)

  // A sub-procedure's prices sit under its parent procedure.
  const west = sections.nth(1)
  await expect(west.getByRole("heading", { level: 3 })).toHaveText(["Injekční aplikace"])
  await expect(west.getByRole("heading", { level: 4 })).toHaveText(["Modelace rtů"])
  await expect(west.getByRole("term")).toHaveText(["Baby Lips"])
  // The parent has no prices of its own, so no button; its sub-procedure has one.
  await expect(west.getByTestId("price-list-more")).toHaveCount(1)
  await expect(west.getByRole("link", { name: "Více o proceduře: Modelace rtů" })).toHaveAttribute("href", "/cz/modelace-rtu")
  // A row's group heads its rows (Ultherapy® Prime and Prime Plus).
  await expect(west.getByTestId("price-group")).toHaveText(["Kyselina hyaluronová"])

  // Under the list, a line and the home page's shop.
  await expect(page.getByTestId("home-shop-intro")).toHaveText(
    "Produkty a poukazy na vybrané procedury si můžete zakoupit rovnou na e-shopu."
  )
  await expect(page.getByTestId("home-shop-categories").getByRole("link").first()).toBeVisible()
})

test("the header starts with Akce, links to Ceník and no longer to Novinky", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navigation")
  await page.goto("/cz/magazin")
  const nav = page.getByRole("navigation", { name: "Hlavní navigace" })
  // Akce leads to the home page's action cards, before the menus (owner, 2026-12-05).
  await expect(nav.getByRole("link").first()).toHaveText("Akce")
  await expect(nav.getByRole("link", { name: "Akce" })).toHaveAttribute("href", "/cz#akce")
  await expect(nav.getByRole("link", { name: "Ceník" })).toHaveAttribute("href", "/cz/cenik")
  await expect(nav.getByRole("link", { name: "Novinky a slevy" })).toHaveCount(0)
})
