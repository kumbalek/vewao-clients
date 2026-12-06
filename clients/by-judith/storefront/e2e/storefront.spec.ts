import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from "@playwright/test"

const MOCK = "http://127.0.0.1:9101"
const SHOP = "http://127.0.0.1:8101"

// Same attributes the storefront sets, so gateway returns behave as in production.
function cartCookie(value: string) {
  return { name: "_medusa_cart_id", value, url: SHOP, sameSite: "Lax" as const }
}

test.beforeEach(async ({ context, request }) => {
  await request.post(`${MOCK}/__reset`)
  await context.addCookies([
    cartCookie(`cart_test_${crypto.randomUUID()}`),
    {
      name: "_medusa_cache_id",
      value: crypto.randomUUID(),
      url: SHOP,
      sameSite: "Lax",
    },
  ])
})

async function mockRequests(request: APIRequestContext) {
  return (await (await request.get(`${MOCK}/__requests`)).json()) as {
    method: string
    path: string
  }[]
}

async function cartCookieValue(context: BrowserContext) {
  return (await context.cookies(SHOP)).find(
    ({ name }) => name === "_medusa_cart_id"
  )?.value
}

// Server-rendered radios ignore clicks until React hydrates them, which after a
// redirect can finish later than the URL assertion.
async function waitForPaymentHydration(page: Page) {
  await page.waitForFunction(() => {
    const radio = document.querySelector('[role="radio"]')
    return (
      !!radio && Object.keys(radio).some((key) => key.startsWith("__reactFiber"))
    )
  })
}

async function payWithComgate(page: Page) {
  await page.goto("/cz/checkout?step=payment")
  await waitForPaymentHydration(page)
  await page.getByRole("radio", { name: /Comgate/ }).click()
  await page.getByTestId("submit-payment-button").click()
  await expect(page).toHaveURL(/step=review/)
  await page.locator("#accept-agreement").click()
  await page.getByTestId("submit-order-button").click()
  await expect(page).toHaveURL(/^http:\/\/localhost:9101\/__comgate\/pay/)
  await page.getByRole("link", { name: "Zpět do obchodu" }).click()
}

test("keeps the Czech homepage and the brand's logos", async ({
  page,
}, testInfo) => {
  await page.goto("/cz")
  await expect(page.locator("html")).toHaveAttribute("lang", "cs")
  // The diamond in the header; the footer keeps the JuditH wordmark.
  await expect(page.getByRole("banner").locator('img[src="/logo_new.svg"]')).toBeVisible()
  await expect(page.getByRole("contentinfo").locator('img[src*="logo_new_full.svg"]')).toBeVisible()
  await expect(page.locator("main")).toBeVisible()
  await page.screenshot({
    path: testInfo.outputPath("homepage.png"),
    fullPage: true,
  })
})

test("checkout shows the diamond logo, leading home", async ({ page }) => {
  await page.goto("/cz/checkout?step=payment")
  const logo = page.getByTestId("store-link")
  await expect(logo).toHaveAttribute("href", "/cz")
  await expect(logo.getByRole("img", { name: "JuditH – úvodní stránka" })).toHaveAttribute(
    "src",
    "/logo_new.svg"
  )
})

test("keeps non-production hosts out of search results", async ({ page }) => {
  const home = await page.request.get("/cz")
  expect(home.ok()).toBe(true)
  expect(home.headers()["x-robots-tag"]).toBe("noindex, nofollow")

  const robots = await page.request.get("/robots.txt")
  expect(robots.headers()["content-type"]).toContain("text/plain")
  expect(await robots.text()).toContain("Allow: /")
  expect(await robots.text()).toContain(`Sitemap: ${SHOP}/sitemap.xml`)
})

test("the sitemap lists the public pages in both countries, with their twins", async ({ page }) => {
  const response = await page.request.get("/sitemap.xml")
  expect(response.ok()).toBe(true)
  const xml = await response.text()
  for (const country of ["cz", "sk"]) {
    expect(xml).toContain(`<loc>${SHOP}/${country}</loc>`)
    expect(xml).toContain(`<loc>${SHOP}/${country}/contact</loc>`)
    expect(xml).toContain(`<loc>${SHOP}/${country}/categories/gold-edition</loc>`)
    expect(xml).toContain(`<loc>${SHOP}/${country}/products/akcni-produkt</loc>`)
  }
  expect(xml).toContain(`hreflang="cs-SK" href="${SHOP}/sk/products/akcni-produkt"`)
  expect(xml).toContain(`hreflang="x-default" href="${SHOP}/cz/products/akcni-produkt"`)
  // Gift packaging is added at checkout only; one shopper's pages are not listed.
  expect(xml).not.toContain("darkove-baleni")
  expect(xml).not.toContain("/cart<")
})

test("pages name their canonical address, their twin and the brand; one shopper's pages are noindex", async ({ page }) => {
  const head = page.locator("head")
  await page.goto("/sk/products/akcni-produkt")
  await expect(page).toHaveTitle("Akční produkt | JuditH")
  await expect(head.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SHOP}/sk/products/akcni-produkt`)
  await expect(head.locator('link[rel="alternate"][hreflang="cs-CZ"]')).toHaveAttribute("href", `${SHOP}/cz/products/akcni-produkt`)
  await expect(head.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", `${SHOP}/cz/products/akcni-produkt`)
  // The texts the page shows, not the name again.
  await expect(head.locator('meta[name="description"]')).toHaveAttribute("content", /Popis produktu/)
  await expect(head.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "JuditH")
  // Search results can show the price in the country's currency.
  const data = await page.locator('script[type="application/ld+json"]').allTextContents()
  const product = data.map((text) => JSON.parse(text)).find((item) => item["@type"] === "Product")
  expect(product.name).toBe("Akční produkt")
  expect([product.offers].flat()[0]).toMatchObject({ priceCurrency: "EUR", url: `${SHOP}/sk/products/akcni-produkt` })

  // A page without an image of its own shares the default one.
  await page.goto("/cz/contact")
  await expect(page).toHaveTitle("Kontakt | JuditH")
  await expect(head.locator('meta[property="og:image"]')).toHaveAttribute("content", `${SHOP}/og-default.png`)
  await expect(head.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SHOP}/cz/contact`)

  await page.goto("/cz/cart")
  await expect(head.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow")
  await expect(head.locator('link[rel="canonical"]')).toHaveCount(0)
})

test("serves pages to clients without cookies, such as crawlers, without a redirect", async ({ playwright }) => {
  // A fresh context: no cookies from beforeEach, and none kept between requests.
  const crawler = await playwright.request.newContext({ baseURL: SHOP, storageState: { cookies: [], origins: [] } })
  const home = await crawler.get("/cz", { maxRedirects: 0 })
  expect(home.status()).toBe(200)
  expect(home.headers()["set-cookie"]).toContain("_medusa_cache_id=")
  await crawler.dispose()
})

test("security headers on every page, without naming the framework", async ({ page }) => {
  const headers = (await page.request.get("/cz")).headers()
  expect(headers["x-content-type-options"]).toBe("nosniff")
  expect(headers["x-frame-options"]).toBe("SAMEORIGIN")
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin")
  expect(headers["x-powered-by"]).toBeUndefined()
})

test("offers Comgate without loading obsolete payment scripts", async ({
  page,
  request,
}) => {
  const obsoleteRequests: string[] = []
  page.on("request", (req) => {
    if (/stripe\.com|stripe\.network/.test(req.url()))
      obsoleteRequests.push(req.url())
  })
  await page.goto("/cz/checkout?step=payment")
  await expect(page.getByTestId("checkout-container")).toBeVisible()
  await expect(page.getByRole("radio", { name: /Comgate/ })).toBeVisible()
  await expect(page.getByRole("radio")).toHaveCount(1)
  await expect(page.getByTestId("submit-payment-button")).toBeDisabled()
  await waitForPaymentHydration(page)
  await page.getByRole("radio", { name: /Comgate/ }).focus()
  await page.getByRole("radio", { name: /Comgate/ }).press("Space")
  await expect(page.getByRole("radio", { name: /Comgate/ })).toBeChecked()
  await page.getByTestId("submit-payment-button").click()
  await expect(page).toHaveURL(/step=review/)
  await expect(page.getByTestId("submit-order-button")).toBeDisabled()
  await page.locator("#accept-agreement").focus()
  await page.locator("#accept-agreement").press("Space")
  await expect(page.getByTestId("submit-order-button")).toBeEnabled()
  const requests = await (
    await request.get("http://127.0.0.1:9101/__requests")
  ).json()
  expect(requests).toContainEqual(
    expect.objectContaining({
      method: "POST",
      body: expect.objectContaining({ provider_id: "pp_comgate_comgate" }),
    })
  )
  expect(
    requests.some((req: { path: string }) => req.path.endsWith("/complete"))
  ).toBe(false)
  expect(obsoleteRequests).toEqual([])
})

test("offers pay-on-site only with clinic pickup, never for free delivery", async ({
  page,
  context,
}) => {
  await context.addCookies([cartCookie(`cart_pickup_${crypto.randomUUID()}`)])
  await page.goto("/cz/checkout?step=payment")
  await expect(page.getByRole("radio", { name: /Comgate/ })).toBeVisible()
  await expect(page.getByRole("radio", { name: /Osobní platba/ })).toBeVisible()
  await expect(page.getByRole("radio")).toHaveCount(2)

  await context.addCookies([cartCookie(`cart_freeppl_${crypto.randomUUID()}`)])
  await page.goto("/cz/checkout?step=payment")
  await expect(page.getByRole("radio", { name: /Comgate/ })).toBeVisible()
  await expect(page.getByRole("radio")).toHaveCount(1)
})

test("creates a Comgate order only after the gateway returns paid", async ({
  page,
  context,
  request,
}) => {
  await payWithComgate(page)

  await expect(page).toHaveURL(/\/cz\/order\/order_cart_test_.+\/confirmed$/)
  await expect(page.getByTestId("order-complete-container")).toContainText(
    "Děkujeme"
  )
  // Items 490 + PPL 150: the subtotal line must not already include shipping.
  await expect(page.getByTestId("cart-subtotal")).toHaveAttribute("data-value", "490")
  await expect(page.getByTestId("cart-shipping")).toHaveAttribute("data-value", "150")
  const paths = (await mockRequests(request)).map(({ path }) => path)
  const gateway = paths.indexOf("/__comgate/pay")
  const completions = paths.filter((path) => path.endsWith("/complete"))
  expect(gateway).toBeGreaterThan(-1)
  expect(completions).toHaveLength(1)
  expect(paths.findIndex((path) => path.endsWith("/complete"))).toBeGreaterThan(
    gateway
  )
  expect(await cartCookieValue(context)).toBeFalsy()
})

test("returns a cancelled Comgate payment to the payment step with the cart kept", async ({
  page,
  context,
  request,
}) => {
  await request.post(`${MOCK}/__comgate/outcome`, {
    data: { status: "CANCELLED" },
  })
  const cartId = await cartCookieValue(context)

  await payWithComgate(page)

  await expect(page).toHaveURL(/\/cz\/checkout\?step=payment&payment=failed$/)
  await expect(page.getByTestId("payment-failed-message")).toBeVisible()
  expect(await cartCookieValue(context)).toBe(cartId)

  // Retrying creates a fresh gateway session and clears the failure notice.
  await waitForPaymentHydration(page)
  await page.getByRole("radio", { name: /Comgate/ }).click()
  await page.getByTestId("submit-payment-button").click()
  await expect(page).toHaveURL(/step=review/)
  await expect(page).not.toHaveURL(/payment=failed/)
})

test("explains a gateway setup failure in Czech and stays on payment", async ({
  page,
  context,
}) => {
  await context.addCookies([cartCookie(`cart_gatewaydown_${crypto.randomUUID()}`)])
  await page.goto("/cz/checkout?step=payment")
  await waitForPaymentHydration(page)
  await page.getByRole("radio", { name: /Comgate/ }).click()
  await page.getByTestId("submit-payment-button").click()

  await expect(page.getByTestId("payment-method-error-message")).toHaveText(
    /Platbu se nepodařilo připravit/
  )
  await expect(page).toHaveURL(/step=payment/)
})

test("shows a pending Comgate payment without claiming success", async ({
  page,
  request,
}) => {
  await request.post(`${MOCK}/__comgate/outcome`, {
    data: { status: "PENDING" },
  })

  await payWithComgate(page)

  await expect(page).toHaveURL(/\/cz\/order\/pending$/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Vaše platba ještě nebyla vyřízena."
  )
  await expect(page.getByTestId("order-pending-container")).not.toContainText(
    "Děkujeme"
  )

  await request.post(`${MOCK}/__comgate/outcome`, { data: { status: "PAID" } })
  await page.getByTestId("check-payment-link").click()
  await expect(page).toHaveURL(/\/cz\/order\/order_cart_test_.+\/confirmed$/)
})

test("a gateway return without the cart cookie says the payment awaits verification", async ({
  page,
  context,
}) => {
  // Another browser or cleared cookies: the webhook still completes a paid
  // order, so the page must claim neither success nor a pending payment.
  await context.clearCookies({ name: "_medusa_cart_id" })
  await page.goto("/cz/checkout/payment-return?id=TEST-0000-0000&refId=payses_test")

  await expect(page).toHaveURL(/\/cz\/order\/pending\?cart=missing$/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Vaše platba čeká na ověření, o stavu objednávky vás informujeme e-mailem."
  )
  await expect(page.getByTestId("order-pending-container")).not.toContainText(
    "nebyla vyřízena"
  )
  await expect(page.getByTestId("check-payment-link")).toHaveCount(0)
})

test("places a pay-on-site pickup order directly, but never from the gateway return link", async ({
  page,
  context,
  request,
}) => {
  await context.addCookies([cartCookie(`cart_pickup_${crypto.randomUUID()}`)])
  await page.goto("/cz/checkout?step=payment")
  await waitForPaymentHydration(page)
  await page.getByRole("radio", { name: /Osobní platba/ }).click()
  await page.getByTestId("submit-payment-button").click()
  await expect(page).toHaveURL(/step=review/)

  // A crafted link to the return route must not complete a pay-on-site cart.
  await page.goto("/cz/checkout/payment-return")
  await expect(page).toHaveURL(/step=payment&payment=failed$/)
  expect(
    (await mockRequests(request)).some(({ path }) => path.endsWith("/complete"))
  ).toBe(false)

  await page.goto("/cz/checkout?step=review")
  await page.locator("#accept-agreement").click()
  await page.getByTestId("submit-order-button").click()
  await expect(page).toHaveURL(/\/cz\/order\/order_cart_pickup_.+\/confirmed$/)
})

test("announces a sale only against the 30-day lowest price", async ({
  page,
  request,
}) => {
  await page.goto("/cz/products/akcni-produkt")
  await expect(page.getByTestId("product-price").first()).toHaveAttribute("data-value", "1490")
  // The reference is the ledger's 30-day lowest (1 690), not Medusa's list price (1 890).
  await expect(page.getByTestId("reference-product-price").first()).toHaveAttribute("data-value", "1690")
  await expect(page.getByTestId("product-price-discount").first()).toHaveText("-11 %")
  // The struck price explains itself in a tooltip (owner, 2026-11-22).
  const info = page.getByTestId("product-container").getByRole("button", { name: "Informace o ceně" })
  await expect(info).toHaveAccessibleDescription(/Nejnižší cena za 30 dní před slevou: 1\.690 Kč\. Sleva -11 %/)
  await info.click()
  await expect(page.getByRole("tooltip").filter({ visible: true }).first()).toContainText("Nejnižší cena za 30 dní před slevou")

  await request.post(`${MOCK}/__price-history`, { data: { history_complete: false } })
  await page.goto("/cz/products/akcni-produkt?incomplete")
  await expect(page.getByTestId("product-price").first()).toHaveAttribute("data-value", "1490")
  await expect(page.getByTestId("reference-product-price")).toHaveCount(0)
  await expect(page.getByTestId("product-price-discount")).toHaveCount(0)
})

test("product photos are named after the product; product thumbnails are decorative", async ({ page }) => {
  await page.goto("/cz/products/akcni-produkt")
  await expect(page.getByRole("img", { name: "Akční produkt – foto 1" })).toBeVisible()
  await expect(page.getByRole("img", { name: "Akční produkt – foto 2" })).toBeAttached()
  await expect(page.locator('img[alt="Thumbnail"], img[alt^="Product image"]')).toHaveCount(0)

  await page.goto("/cz/shop")
  const card = page.getByTestId("product-wrapper").filter({ hasText: "Akční produkt" })
  // The name is right below the photo, so the photo itself is not announced again.
  await expect(card.locator("img").first()).toHaveAttribute("alt", "")
})

test("emphasises allergens in the ingredients list", async ({ page }) => {
  await page.goto("/cz/products/akcni-produkt")
  await page.getByRole("button", { name: "Složení" }).click()
  const list = page.getByRole("list").filter({ hasText: "Meruňka obecná" })
  await expect(list.getByRole("listitem")).toHaveCount(2)
  await expect(list.locator("strong")).toHaveText(["Hořčice"])
  await expect(list).toContainText("Hořčice setá (extrakt ze semene) 640 mg")
})
