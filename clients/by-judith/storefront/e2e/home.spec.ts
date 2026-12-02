import { expect, test, type Locator } from "@playwright/test"

import { NEEDS_PAYLOAD, hasPayload } from "./support/payload"

const SHOP = "http://127.0.0.1:8101"

const WHITE = "rgb(255, 255, 255)"

const background = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor)

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "_medusa_cache_id", value: crypto.randomUUID(), url: SHOP, sameSite: "Lax" },
  ])
})

test("the home page ends with Východní and Západní medicína beside the doctor's clips", async ({ page }) => {
  test.skip(!hasPayload, NEEDS_PAYLOAD)
  await page.goto("/cz")
  const categories = page.getByTestId("home-medicine-category")
  await expect(categories).toHaveCount(2)

  // Menu order: Východní first with the clip in which she turns to screen right.
  const east = categories.nth(0)
  await expect(east.getByRole("heading", { level: 2 })).toHaveAccessibleName("Východní medicína")
  await expect(east.getByRole("link", { name: "Testovací procedura" })).toHaveAttribute("href", "/cz/testovaci-procedura")
  await expect(east.locator("video")).toHaveAttribute("src", "/assets/home/medicine/vychod.mp4")

  // Západní lists its procedures with their sub-procedures.
  const west = categories.nth(1)
  await expect(west.getByRole("heading", { level: 2 })).toHaveAccessibleName("Západní medicína")
  await expect(west.getByRole("link", { name: "Modelace rtů" })).toHaveAttribute("href", "/cz/modelace-rtu")
  await expect(west.locator("video")).toHaveAttribute("src", "/assets/home/medicine/zapad.mp4")

  // Hidden until it reaches the middle of the screen, then it fades in and plays once.
  const clip = east.getByTestId("medicine-clip")
  await expect(clip).not.toHaveAttribute("data-shown")
  await clip.evaluate((element) => element.scrollIntoView({ block: "center" }))
  await expect(clip).toHaveAttribute("data-shown", "")
  await expect.poll(() => clip.locator("video").evaluate((video: HTMLVideoElement) => video.ended), { timeout: 10_000 }).toBe(true)
})

test("pages without a dark hero keep the white header", async ({ page }) => {
  await page.goto("/cz/shop")
  await expect.poll(() => background(page.getByRole("banner"))).toBe(WHITE)
})

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" })

  test("each clip is its last frame, without a video", async ({ page }) => {
    test.skip(!hasPayload, NEEDS_PAYLOAD)
    await page.goto("/cz")
    const clips = page.getByTestId("medicine-clip")
    await expect(clips).toHaveCount(2)
    await expect(clips.locator("video")).toHaveCount(0)
    await expect(clips.nth(1).locator("img")).toHaveAttribute("src", "/assets/home/medicine/zapad-end.jpg")
  })
})

test("the header logo is the diamond and leads home", async ({ page }) => {
  await page.goto("/cz/shop")
  const logo = page.getByRole("banner").getByRole("link", { name: "JuditH – úvodní stránka" })
  await expect(logo.getByRole("img")).toHaveAttribute("src", "/logo_new.svg")
  await logo.click()
  await expect(page).toHaveURL(/\/cz$/)
  await expect(page.getByTestId("diamond-hero")).toBeVisible()
})

test("the former home page is the e-shop's front page", async ({ page }) => {
  // No menu link leads there (#70): in the e-shop-only site the logo does.
  await page.goto("/cz/shop")

  await expect(page).toHaveURL(/\/cz\/shop$/)
  await expect(page).toHaveTitle("Shop")
  await expect(page.getByTestId("category-rail").first()).toBeVisible()
})
