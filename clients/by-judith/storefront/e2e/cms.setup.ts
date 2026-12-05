import { test as setup } from "@playwright/test"

import { BOLD, NEEDS_PAYLOAD, ensureDoc, ensureImage, hasPayload, lexical, payloadAuth } from "./support/payload"

const { doc, p, text, br, link } = lexical

/**
 * CMS content the shop's specs share (#43): two categories, procedures, a
 * sub-procedure and their prices. Runs once before the desktop and mobile
 * projects; idempotent by slug, created in menu order.
 */
setup("procedure fixtures", async ({ request }) => {
  setup.skip(!hasPayload, NEEDS_PAYLOAD)
  const auth = await payloadAuth(request)
  const published = { _status: "published" }

  const east = await ensureDoc(request, auth, "procedure-categories", "slug", "tradicni-cinska-medicina", {
    ...published,
    name: "Východní medicína",
    title: "Tradiční čínská medicína",
    subtitle: "Podnadpis východní medicíny",
    menuDescription: "Akupunktura, diagnostika a byliny.",
    perex: "Perex východní medicíny.",
    sections: [{ blockType: "textSection", heading: "Jak východní medicína pomáhá?", content: doc(p(text("Text kategorie."))) }],
    seo: { title: "Tradiční čínská medicína Praha | By JuditH", description: "Popis kategorie pro vyhledávače." },
  })
  const west = await ensureDoc(request, auth, "procedure-categories", "slug", "zapadni-medicina", {
    ...published,
    name: "Západní medicína",
    perex: "Perex západní medicíny.",
  })

  await ensureDoc(request, auth, "procedures", "slug", "testovaci-procedura", {
    ...published,
    name: "Testovací procedura",
    subtitle: "Podnadpis testovací procedury",
    category: east,
    annotation: "Anotace testovací procedury.",
    annotationLink: "Více o testovací proceduře →",
    perex: "Perex testovací procedury.",
    card: { points: [{ label: "Délka", text: "45 minut." }, { label: "Pro koho", text: "Pro každého." }] },
    priceSummary: "od 1.000 Kč",
    duration: "45 min",
    priceRows: [
      { item: "Jedno sezení", price: "1.000 Kč" },
      { item: "Balíček 5 sezení", price: "4.000 Kč" },
      { item: "Skrytý řádek", price: "1 Kč", hidden: true },
    ],
    sections: [
      { blockType: "textSection", heading: "Jak procedura působí", content: doc(p(text("Popis "), text("procedury", BOLD), text("."))) },
      { blockType: "pointsSection", heading: "Průběh", style: "steps", points: [{ title: "Diagnostika", text: "Nejdřív pulz." }, { title: "Ošetření", text: "Pak jehličky." }] },
    ],
  })
  await ensureDoc(request, auth, "procedures", "slug", "druha-procedura", {
    ...published,
    name: "Druhá procedura",
    category: east,
    card: { heading: "Co vás čeká" },
  })
  const injections = await ensureDoc(request, auth, "procedures", "slug", "injekcni-aplikace", {
    ...published,
    name: "Injekční aplikace",
    category: west,
    ctaLabel: "Rezervovat konzultaci",
    ctaHref: "/contact",
  })
  await ensureDoc(request, auth, "procedures", "slug", "modelace-rtu", {
    ...published,
    name: "Modelace rtů",
    parent: injections,
    priceRows: [{ item: "Baby Lips", price: "5.900 Kč / 0,5 ml", group: "Kyselina hyaluronová" }],
    // The preparation in its own box, apart from the content (owner, 2026-12-05).
    details: {
      name: "Neauvia® Organic",
      tagline: "Modelace a hydratace rtů",
      points: [{ label: "Princip", text: doc(p(text("Kyselina hyaluronová síťovaná PEG."))) }],
    },
  })
})

/**
 * The magazine (#39): three published articles, their creation order (oldest
 * first) the magazine's order. The home page's Magazín (#122) shows two of
 * them: the first under the article's title with picked paragraphs, the
 * second under a headline of its own with the article's perex.
 */
setup("magazine fixtures", async ({ request }) => {
  setup.skip(!hasPayload, NEEDS_PAYLOAD)
  const auth = await payloadAuth(request)
  const photo = await ensureImage(request, auth, "Testovací fotografie")
  const treatment = await ensureImage(request, auth, "Ošetření")
  const acupuncture = await ensureDoc(request, auth, "topics", "name", "akupunktura", {})
  const herbs = await ensureDoc(request, auth, "topics", "name", "fytoterapie", {})
  const article = (slug: string, data: Record<string, unknown>) =>
    ensureDoc(request, auth, "articles", "slug", slug, { ...data, _status: "published" })

  const practice = await article("akupunktura-v-praxi", {
    title: "Akupunktura v praxi",
    excerpt: "Jak probíhá ošetření.",
    body: doc(p(text("Jak probíhá ošetření."))),
    topics: [acupuncture, herbs],
    image: treatment,
  })
  await article("o-bylinach", {
    title: "O bylinách",
    body: doc(p(text("Byliny "), text("pomáhají", BOLD), text("."))),
  })
  const interview = await article("rozhovor-s-testovaci-klientkou", {
    title: "Rozhovor s testovací klientkou",
    excerpt: "Perex testovacího rozhovoru.",
    body: doc(
      p(text("Jak jste se k nám dostala?", BOLD), br(), text("A proč právě akupunktura?", BOLD)),
      p(text("Díky "), link("https://example.com/", text("doporučení")), text("."))
    ),
    topics: [acupuncture],
    image: photo,
  })

  // Created in this order, which is the list's order.
  await ensureDoc(request, auth, "home-magazine", "label", "Akupunktura v praxi", {
    article: practice,
    text: "První vybraný odstavec.\n\nDruhý vybraný odstavec.\n\nTřetí vybraný odstavec.",
    _status: "published",
  })
  await ensureDoc(request, auth, "home-magazine", "label", "Klientka o akupunktuře", {
    article: interview,
    title: "Klientka o akupunktuře",
    _status: "published",
  })
})
