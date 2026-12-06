import { expect, test } from "@playwright/test"

import { NEEDS_PAYLOAD, SHOP, hasPayload } from "./support/payload"

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "_medusa_cache_id", value: crypto.randomUUID(), url: SHOP, sameSite: "Lax" },
  ])
})

test("O nás tells the clinic's story and shows the team in admin order", async ({ page }) => {
  await page.goto("/cz/o-nas")
  await expect(page.getByRole("heading", { level: 1, name: "O nás" })).toBeVisible()
  await expect(page.getByText("Perex o klinice.")).toBeVisible()
  await expect(page.getByText("Text o klinice.")).toBeVisible()

  // Members with a medailonek get a big box with their photo under the name
  // and the whole text, full width above the row; the row has the others
  // (owner, 2026-12-05).
  const bios = page.getByTestId("team-bio")
  await expect(bios.getByRole("heading", { level: 3 })).toHaveText(["Mgr. Testovací Terapeutka"])
  await expect(bios.getByText("terapeutka", { exact: true })).toBeVisible()
  await expect(bios.getByText("První odstavec medailonku.")).toBeVisible()
  await expect(bios.getByText("Druhý odstavec medailonku.")).toBeVisible()
  await expect(page.getByText("Celý medailonek")).toHaveCount(0)
  const photo = bios.getByRole("img", { name: "Testovací terapeutka" })
  await expect(photo).toBeVisible()
  const nameBox = await bios.getByRole("heading", { level: 3 }).boundingBox()
  expect((await photo.boundingBox())!.y).toBeGreaterThan(nameBox!.y + nameBox!.height)

  const team = page.getByTestId("team-member")
  await expect(team.getByRole("heading", { level: 3 })).toHaveText(["Jana Recepční"])
  // Without a photo, a member shows a decorative monogram.
  await expect(team.first()).toContainText("J")
  await expect(team.first().getByRole("img")).toHaveCount(0)

  const bioBox = await bios.boundingBox()
  const rowBox = await page.getByRole("region", { name: "Náš tým" }).getByRole("list").boundingBox()
  expect(Math.abs(bioBox!.width - rowBox!.width)).toBeLessThan(2)
  expect(bioBox!.y + bioBox!.height).toBeLessThan(rowBox!.y)
})

// Procedures come from the CMS (#43): fixtures in e2e/cms.setup.ts.
test.describe("procedures", () => {
  test.skip(!hasPayload, NEEDS_PAYLOAD)

  test("a category shows its text, then its procedures with their annotations", async ({ page }) => {
    await page.goto("/cz/tradicni-cinska-medicina")
    await expect(page).toHaveTitle("Tradiční čínská medicína Praha | By JuditH")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tradiční čínská medicína")
    // Title, subtitle and perex as a procedure's (owner, 2026-12-05): the hero's red pieces.
    await expect(page.getByTestId("diamond-headline")).toHaveAttribute("data-tint", "east")
    await expect(page.getByTestId("procedure-subtitle")).toHaveText("Podnadpis východní medicíny")
    await expect(page.getByTestId("procedure-perex")).toHaveText("Perex východní medicíny.")
    await expect(page.getByRole("heading", { level: 2, name: "Jak východní medicína pomáhá?" })).toBeVisible()

    const cards = page.getByTestId("procedure-card")
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText(["Testovací procedura", "Druhá procedura"])
    const first = cards.first()
    await expect(first).toContainText("Anotace testovací procedury.")
    await expect(first).toContainText("45 min · od 1.000 Kč")
    await expect(first.getByRole("link", { name: "Testovací procedura", exact: true })).toHaveAttribute("href", "/cz/testovaci-procedura")
    await expect(first.getByRole("link", { name: /Více o testovací proceduře/ })).toHaveAttribute("href", "/cz/testovaci-procedura")
  })

  test("a procedure shows its title on top, two columns of boxes, then its content", async ({ page }) => {
    await page.goto("/cz/testovaci-procedura")
    // Without a meta title: the heading and its subtitle, then the brand.
    await expect(page).toHaveTitle("Testovací procedura – Podnadpis testovací procedury | JuditH")
    await expect(page.getByRole("heading", { level: 1, name: "Testovací procedura" })).toBeVisible()
    // The title on top as a diamond headline, outside the booking box (owner, 2026-12-05).
    await expect(page.getByTestId("diamond-headline").getByRole("heading", { level: 1 })).toHaveText("Testovací procedura")
    // The rest of the long title under it, outside the h1 (owner, 2026-12-05).
    await expect(page.getByTestId("procedure-subtitle")).toHaveText("Podnadpis testovací procedury")
    await expect(page.getByTestId("procedure-box")).toBeVisible()
    await expect(page.getByTestId("procedure-box").getByRole("heading", { level: 1 })).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Východní medicína" }).first()).toHaveAttribute("href", "/cz/tradicni-cinska-medicina")
    // Left column (owner, 2026-12-05): the perex in its box, the price box, then how the procedure goes in numbered points.
    const main = page.getByTestId("procedure-main")
    const card = main.getByRole("article", { name: "Jak probíhá procedura" })
    await expect(card.getByRole("heading")).toHaveText(["Jak probíhá procedura"])
    await expect(card.getByRole("listitem")).toHaveText([/1\s*Délka\s*45 minut\./, /2\s*Pro koho\s*Pro každého\./])
    await expect(main.getByTestId("procedure-perex")).toHaveText("Perex testovací procedury.")
    const perexBox = await page.getByTestId("procedure-perex").boundingBox()
    const cardBox = await card.boundingBox()
    expect(perexBox!.y + perexBox!.height).toBeLessThanOrEqual(cardBox!.y)
    // No details box without details.
    await expect(page.getByTestId("procedure-details")).toHaveCount(0)
    // The prices between the perex and the card, without links; with a price list, no short price ("od …").
    const priceBox = main.getByTestId("procedure-box")
    await expect(priceBox.getByRole("link")).toHaveCount(0)
    await expect(priceBox.locator("dl").first().getByRole("term")).toHaveText(["Délka"])
    await expect(priceBox).not.toContainText("od 1.000 Kč")
    const priceBoxBox = await priceBox.boundingBox()
    expect(priceBoxBox!.y).toBeGreaterThanOrEqual(perexBox!.y + perexBox!.height)
    expect(priceBoxBox!.y + priceBoxBox!.height).toBeLessThanOrEqual(cardBox!.y)
    // No vouchers' box without shop products; all rows fit, so no "Celý ceník".
    await expect(page.getByTestId("procedure-vouchers")).toHaveCount(0)
    await expect(page.getByTestId("full-price-list-button")).toHaveCount(0)
    // The content under the columns.
    await expect(page.getByTestId("procedure-sections").locator("strong")).toHaveText("procedury")
    const mainBox = await main.boundingBox()
    const sectionsBox = await page.getByTestId("procedure-sections").boundingBox()
    expect(sectionsBox!.y).toBeGreaterThanOrEqual(mainBox!.y + mainBox!.height)
    await expect(page.getByRole("heading", { level: 3 })).toContainText(["Diagnostika", "Ošetření"])
    // No booking button unless an editor places one (owner, 2026-11-30).
    await expect(page.getByTestId("procedure-cta")).toHaveCount(0)
    await expect(page.getByRole("main").getByRole("link", { name: /Rezervovat/ })).toHaveCount(0)

    // Hidden rows stay in the CMS.
    const prices = page.getByTestId("price-list")
    await expect(prices.getByRole("term")).toHaveText(["Jedno sezení", "Balíček 5 sezení"])
    await expect(prices.getByRole("definition")).toHaveText(["1.000 Kč", "4.000 Kč"])

    const related = page.getByRole("region", { name: "Související procedury" })
    await expect(related.getByTestId("procedure-card")).toHaveText([/Druhá procedura/])

    const trail = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}")
    expect(trail.itemListElement.map((i: { name: string }) => i.name)).toEqual(["Hlavní stránka", "Východní medicína", "Testovací procedura"])

    // Nothing for a price box: no empty box.
    await page.goto("/cz/druha-procedura")
    await expect(page.getByTestId("diamond-headline").getByRole("heading", { level: 1 })).toHaveText("Druhá procedura")
    await expect(page.getByTestId("procedure-box")).toHaveCount(0)
    await expect(page.getByTestId("procedure-subtitle")).toHaveCount(0)
    // Its own card heading; no points yet: placeholders for the content to come.
    const ownCard = page.getByRole("article", { name: "Co vás čeká" })
    await expect(ownCard.getByRole("listitem")).toHaveText([/Jak dlouho trvá/, /Pro koho je/, /Co dělá/])

  })

  test("a procedure lists its sub-procedures; a sub-procedure sits under it", async ({ page }) => {
    await page.goto("/cz/injekcni-aplikace")
    // Západní medicína: the headline's pieces are the hero's gold.
    await expect(page.getByTestId("diamond-headline")).toHaveAttribute("data-tint", "west")
    // The card with the editor's button, its own text and link.
    await expect(page.getByTestId("procedure-cta")).toHaveText("Rezervovat konzultaci")
    await expect(page.getByTestId("procedure-cta")).toHaveAttribute("href", "/cz/contact")
    const offer = page.getByRole("region", { name: "Co vám nabízíme?" })
    await expect(offer.getByTestId("procedure-card").getByRole("heading", { level: 3 })).toHaveText(["Modelace rtů"])
    // Cards link to the detail only, no booking.
    await expect(offer.getByRole("link", { name: /Rezervovat/ })).toHaveCount(0)

    await page.goto("/cz/modelace-rtu")
    await expect(page.getByTestId("diamond-headline")).toHaveAttribute("data-tint", "west")
    await expect(page.getByRole("link", { name: "Západní medicína" }).first()).toHaveAttribute("href", "/cz/zapadni-medicina")
    await expect(page.getByRole("link", { name: "Injekční aplikace" }).first()).toHaveAttribute("href", "/cz/injekcni-aplikace")
    // Its details box in the left column, apart from the content (owner, 2026-12-05).
    const details = page.getByTestId("procedure-main").getByTestId("procedure-details")
    await expect(details.getByRole("heading", { level: 2, name: "Neauvia® Organic" })).toBeVisible()
    await expect(details.getByText("Kyselina hyaluronová síťovaná PEG.")).toBeVisible()
    await expect(page.getByTestId("procedure-sections")).toHaveCount(0)
    await expect(page.getByTestId("price-list").getByRole("term")).toHaveText(["Baby Lips"])
  })

  test("unknown slugs and the old /procedury addresses are 404", async ({ page }) => {
    expect((await page.goto("/cz/neexistuje"))?.status()).toBe(404)
    expect((await page.goto("/cz/procedury/tradicni-cinska-medicina"))?.status()).toBe(404)
  })
})
