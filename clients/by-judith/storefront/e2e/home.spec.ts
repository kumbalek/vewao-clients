import { expect, test, type Locator, type Page } from "@playwright/test"

import { NEEDS_PAYLOAD, hasPayload } from "./support/payload"

const SHOP = "http://127.0.0.1:8101"

const WHITE = "rgb(255, 255, 255)"

const background = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor)

/**
 * The hero as it is without WebGL: the logo instead of the glass, and the
 * carousel at once. On CI the glass renders in software and held the page up
 * for longer than a test may take (#111); the carousel specs are about the
 * carousel, which works the same either way.
 */
const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return type.startsWith("webgl") ? null : Reflect.apply(getContext, this, [type, ...rest])
      },
    })
  })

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

test.describe("the home page's magazine", () => {
  test.skip(!hasPayload, NEEDS_PAYLOAD)

  // Viewport positions of an article's photo, headline and paragraphs (its second column).
  const positions = (article: Locator) =>
    article.evaluate((element) => {
      const photo = element.querySelector("a")!.getBoundingClientRect()
      const text = element.children[1].getBoundingClientRect()
      return {
        photoTop: photo.top,
        photoBottom: photo.bottom,
        titleTop: element.querySelector("h3")!.getBoundingClientRect().top,
        textTop: text.top,
        textBottom: text.bottom,
      }
    })

  test("ends the page with the editors' articles in their order, under their headlines, with the picked paragraphs", async ({ page }) => {
    await page.goto("/cz")
    // No visible headline; the section is named for screen readers.
    // In the main content: the footer's sign-up is called "Magazín" too (#124).
    const section = page.getByRole("main").getByRole("region", { name: "Magazín", exact: true })
    await expect(section).toHaveAttribute("data-testid", "home-magazine")
    const articles = section.getByTestId("home-magazine-article")
    await expect(articles).toHaveCount(2)

    const first = articles.nth(0)
    await expect(first.getByRole("list", { name: "Témata" }).getByRole("listitem")).toHaveText(["Akupunktura", "Fytoterapie"])
    await expect(first.getByRole("heading", { level: 3 })).toHaveText("Akupunktura v praxi")
    await expect(first.getByRole("link", { name: "Akupunktura v praxi" })).toHaveAttribute("href", "/cz/magazin/akupunktura-v-praxi")
    await expect(first.getByRole("link", { name: "Číst celý rozhovor" })).toHaveAttribute("href", "/cz/magazin/akupunktura-v-praxi")
    // The picked paragraphs are one quotation (owner, 2026-12-04).
    await expect(first.locator("p", { hasText: /vybraný odstavec/ })).toHaveText([
      "„První vybraný odstavec.",
      "Druhý vybraný odstavec.",
      "Třetí vybraný odstavec.“",
    ])
    await expect(first.locator("img")).toBeVisible()
    // The headline under the photo, then the topics (owner, 2026-12-04).
    const headline = await first.getByRole("heading", { level: 3 }).boundingBox()
    const topics = await first.getByRole("list", { name: "Témata" }).boundingBox()
    expect(headline!.y + headline!.height).toBeLessThanOrEqual(topics!.y)

    // A headline of its own, still leading to the article; no paragraphs picked: the article's perex.
    const second = articles.nth(1)
    await expect(second.getByRole("heading", { level: 3 })).toHaveText("Klientka o akupunktuře")
    await expect(second.getByRole("link", { name: "Klientka o akupunktuře" })).toHaveAttribute(
      "href",
      "/cz/magazin/rozhovor-s-testovaci-klientkou"
    )
    await expect(second).toContainText("Perex testovacího rozhovoru.")
    // The editors' perex is not the interviewee's words: no quotation marks.
    await expect(second.locator("p", { hasText: "Perex testovacího rozhovoru." })).toHaveText("Perex testovacího rozhovoru.")
  })

  test("on desktop the paragraphs stay pinned while the photo and headline scroll past, then leave with them", async ({ page, isMobile }) => {
    test.skip(isMobile, "pinned only from 1024px")
    await page.goto("/cz")
    const articles = page.getByTestId("home-magazine-article")
    await expect(articles).toHaveCount(2)
    const [first, second] = [articles.nth(0), articles.nth(1)]
    const scrollTo = (article: Locator, y: number) =>
      article.evaluate((element, top) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - top), y)

    // The paragraphs pin 2rem under the header, which by now has pinned too.
    await scrollTo(first, 600)
    const pin = (await page.getByRole("banner").evaluate((header) => header.getBoundingClientRect().bottom)) + 32

    // The article comes up as one, then its paragraphs stop while the photo goes on.
    await scrollTo(first, pin + 50)
    const before = await positions(first)
    expect(before.textTop).toBeCloseTo(pin + 50, -1)
    expect(before.photoTop).toBeCloseTo(pin + 50, -1)
    await scrollTo(first, pin - 100)
    const pinned = await positions(first)
    expect(pinned.textTop).toBeCloseTo(pin, -1)
    expect(pinned.photoTop).toBeCloseTo(pin - 100, -1)

    // Past the first article: its paragraphs have left with it, the next
    // article's paragraphs have come up and pinned.
    await scrollTo(second, pin - 50)
    const [gone, next] = [await positions(first), await positions(second)]
    expect(next.textTop).toBeCloseTo(pin, -1)
    expect(next.photoTop).toBeCloseTo(pin - 50, -1)
    expect(gone.textBottom).toBeLessThan(next.photoTop)
  })

  test("on a phone the photo, headline and paragraphs follow one another", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone layout")
    await page.goto("/cz")
    const first = page.getByTestId("home-magazine-article").first()
    await first.scrollIntoViewIfNeeded()
    const { photoBottom, titleTop, textTop } = await positions(first)
    expect(photoBottom).toBeLessThanOrEqual(titleTop)
    expect(titleTop).toBeLessThan(textTop)
    expect(await first.evaluate((element) => getComputedStyle(element.children[1]).position)).toBe("static")
  })
})

test("the newsletter band under the magazine signs up for the magazine", async ({ page }) => {
  await page.goto("/cz")
  const band = page.getByRole("region", { name: "Odebírejte Magazín" })
  await expect(band.getByRole("listitem")).toHaveText([
    "Rozhovory se zajímavými lidmi, kteří navštěvují naši kliniku",
    "Žádná zbytečná reklama, jen to, co vás zajímá",
  ])
  const form = band.getByTestId("newsletter-form-magazin")
  await expect(form.locator('input[name="source"]')).toHaveValue("magazin")
  await expect(form.getByRole("button", { name: "Odebírat" })).toBeVisible()
  // Stacked on a phone, the field keeps its full height (it had collapsed to its text).
  const field = form.getByRole("textbox", { name: "Adresa pro magazín" })
  expect((await field.boundingBox())!.height).toBeCloseTo(44, 0)

  // The consent sits behind an "i" beside the button, and still describes the field.
  await expect(field).toHaveAccessibleDescription(/^Odesláním souhlasíte se zasíláním magazínu e-mailem/)
  const privacy = form.getByRole("link", { name: "Zásadách ochrany osobních údajů" })
  await expect(privacy).toBeHidden()
  await form.getByRole("button", { name: "Informace o odběru" }).click()
  await expect(privacy).toBeVisible()
  await expect(privacy).toHaveAttribute("href", "/cz/privacy-policy")
  // Opened next to the button, the panel stays on the screen.
  const panel = await form.getByRole("tooltip").boundingBox()
  expect(panel!.x).toBeGreaterThanOrEqual(0)
  expect(panel!.x + panel!.width).toBeLessThanOrEqual(page.viewportSize()!.width)

  await expect(band.getByRole("link", { name: "Nebo si přečtěte všechny rozhovory zde" })).toHaveAttribute("href", "/cz/magazin")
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

test("the hero's steps choose a slide, and its one button follows the slide", async ({ page }) => {
  await withoutWebGL(page)
  await page.goto("/cz")
  const carousel = page.getByTestId("diamond-carousel")
  const steps = carousel.getByRole("list").getByRole("button")
  await expect(steps).toHaveCount(3)
  // Neither arrows nor a "01 / 03" counter (owner, 2026-12-03).
  await expect(carousel.getByRole("button", { name: /Předchozí|Další/ })).toHaveCount(0)
  await expect(carousel.getByText(/\d{2} \/ \d{2}/)).toHaveCount(0)

  // The "byJudith" mark beside the titles stands still while they change.
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const mark = carousel.getByTestId("diamond-signature")
  await expect(mark).toBeVisible()
  const markAt = await mark.boundingBox()

  // One button for all slides: its text stays, its link follows the slide.
  // Choosing a step stops the slides changing on their own, so the slide
  // cannot move on under these checks.
  const button = carousel.getByTestId("diamond-cta")
  for (const [title, href] of [
    ["Acupuncture", "/cz/diagnostika-tcm"],
    ["Clinic", "/cz/zapadni-medicina"],
    ["Herbs", "/cz/chinese-herbs-formula"],
  ]) {
    const step = carousel.getByRole("list").getByRole("button", { name: title, exact: true })
    await step.click()
    await expect(step).toHaveAttribute("aria-current", "true")
    await expect(button).toHaveText("Zobrazit více")
    await expect(button).toHaveAttribute("href", href)
    await expect(button).toHaveAccessibleDescription(title)
  }
  expect(await mark.boundingBox()).toEqual(markAt)
})

test("the hero's slides move on when the current step fills, and its pause holds the fill", async ({ page }) => {
  await withoutWebGL(page)
  await page.goto("/cz")
  const carousel = page.getByTestId("diamond-carousel")
  const steps = carousel.getByRole("list").getByRole("button")
  const current = carousel.getByRole("list").locator('button[aria-current="true"]')
  await expect(steps.nth(0)).toHaveAttribute("aria-current", "true")
  // The step fills over 6 s; then the next slide. A slow machine may show
  // the one after before a check reads it: wait for any next slide, then
  // pause it there.
  await expect(steps.nth(0)).not.toHaveAttribute("aria-current", "true", { timeout: 15_000 })
  await carousel.getByRole("button", { name: "Zastavit přepínání" }).click()

  const progress = carousel.getByTestId("diamond-progress")
  await expect(progress).toHaveCSS("animation-play-state", "paused")
  const held = await current.getAttribute("aria-label")
  expect(held === "Clinic" || held === "Herbs").toBe(true)
  // A pause takes hold on a later frame, which on CI came seconds after the
  // click (the fill still moved 2–10 px): read how far the fill has run once
  // its animation is ready, i.e. paused for good.
  const fill = () =>
    progress.evaluate(async (element) => {
      const [animation] = element.getAnimations()
      await animation.ready
      return { state: animation.playState, time: Number(animation.currentTime) }
    })
  const filled = await fill()
  expect(filled.state).toBe("paused")
  await page.waitForTimeout(1_000)
  expect(await fill()).toEqual(filled)
  await expect(current).toHaveAttribute("aria-label", held ?? "")
})

test("the former home page is the e-shop's front page", async ({ page }) => {
  // No menu link leads there (#70): in the e-shop-only site the logo does.
  await page.goto("/cz/shop")

  await expect(page).toHaveURL(/\/cz\/shop$/)
  await expect(page).toHaveTitle("Shop | JuditH")
  await expect(page.getByTestId("category-rail").first()).toBeVisible()
})
