import assert from "node:assert/strict"
import test from "node:test"

import { homeActionCard, isActionRunning, paragraphs } from "../src/lib/util/home-actions.ts"

test("a textarea's paragraphs are split on blank lines", () => {
  assert.deepEqual(paragraphs("První odstavec.\n\nDruhý\nřádek.\r\n  \r\nTřetí. "), ["První odstavec.", "Druhý\nřádek.", "Třetí."])
  assert.deepEqual(paragraphs("  "), [])
  assert.deepEqual(paragraphs(null), [])
})

test("a card shows without sales, or while one of them runs", () => {
  const running = new Set(["VANOCE-HERBS-2PLUS1", "Vánoční ceny"])
  assert.equal(isActionRunning(null, running), true)
  assert.equal(isActionRunning([" "], running), true)
  assert.equal(isActionRunning(["VANOCE-ULTHERAPY-10", "Vánoční ceny"], running), true)
  assert.equal(isActionRunning(["VANOCE-ULTHERAPY-10"], running), false)
})

test("a CMS document becomes the card's props", () => {
  const card = homeActionCard(
    {
      id: 7,
      brand: " Herbs by JuditH ",
      title: "Darujte zdraví",
      lead: "Podpořte imunitu.\n\nTřetí balení zdarma.",
      offersTitle: "",
      offers: [
        { name: "Ideální pod stromeček", text: "2 + 1 zdarma", tag: "", detail: null, was: null, now: null },
        { name: "  ", text: "bez názvu se neukáže" },
        { name: "Diagnostika", tag: "sleva 50 %", was: "3 000 Kč", now: "1 500 Kč" },
      ],
      note: null,
      ctaLabel: "Vybrat bylinky",
      ctaHref: "/categories/herbs",
      image: { url: "https://shop.test/api/media/file/herbs.jpg", alt: "Herbs" },
      sales: ["VANOCE-HERBS-2PLUS1"],
    },
    (url) => url.replace("https://shop.test", "")
  )
  assert.deepEqual(card, {
    key: "7",
    badge: undefined,
    brand: "Herbs by JuditH",
    title: "Darujte zdraví",
    lead: ["Podpořte imunitu.", "Třetí balení zdarma."],
    offersTitle: undefined,
    offers: [
      { name: "Ideální pod stromeček", tag: undefined, text: "2 + 1 zdarma", detail: undefined, was: undefined, now: undefined },
      { name: "Diagnostika", tag: "sleva 50 %", text: undefined, detail: undefined, was: "3 000 Kč", now: "1 500 Kč" },
    ],
    note: undefined,
    href: "/categories/herbs",
    cta: "Vybrat bylinky",
    media: { kind: "image", src: "/api/media/file/herbs.jpg", alt: "Herbs" },
  })
})

test("an upload that is not populated, or has no file, is no media", () => {
  const doc = { id: 1, title: "Akce", ctaLabel: "Více", ctaHref: "/shop" }
  assert.equal(homeActionCard({ ...doc, image: 12 }).media, null)
  assert.equal(homeActionCard({ ...doc, image: { url: null, alt: "x" } }).media, null)
  assert.equal(homeActionCard({ ...doc, video: 3 }).media, null)
  assert.equal(homeActionCard(doc).media, null)
})

test("a video replaces the image, with its poster when it has one", () => {
  const doc = {
    id: 1,
    title: "Ultherapy",
    ctaLabel: "Vybrat voucher",
    ctaHref: "/categories/ultherapy",
    image: { url: "https://shop.test/api/media/file/u.png", alt: "Logo" },
  }
  const src = (url) => url.replace("https://shop.test", "")
  assert.deepEqual(
    homeActionCard({ ...doc, video: { url: "https://shop.test/api/videos/file/u.mp4", alt: " Ošetření ", poster: { url: "https://shop.test/api/media/file/p.jpg" } } }, src).media,
    { kind: "video", src: "/api/videos/file/u.mp4", label: "Ošetření", poster: "/api/media/file/p.jpg" }
  )
  assert.deepEqual(
    homeActionCard({ ...doc, video: { url: "https://shop.test/api/videos/file/u.mp4", alt: "Ošetření", poster: 9 } }, src).media,
    { kind: "video", src: "/api/videos/file/u.mp4", label: "Ošetření", poster: undefined }
  )
  // The poster's size is the video's: its box keeps the video's shape.
  const poster = { url: "https://shop.test/api/media/file/p.jpg", width: 720, height: 1280 }
  assert.deepEqual(
    homeActionCard({ ...doc, video: { url: "https://shop.test/api/videos/file/u.mp4", alt: "Ošetření", poster } }, src).media,
    { kind: "video", src: "/api/videos/file/u.mp4", label: "Ošetření", poster: "/api/media/file/p.jpg", width: 720, height: 1280 }
  )
})

test("a badge shows with its text, its gift only when chosen", () => {
  const doc = { id: 1, title: "Akce", ctaLabel: "Více", ctaHref: "/shop" }
  assert.deepEqual(homeActionCard({ ...doc, badge: " Vánoční akce ", badgeIcon: "gift" }).badge, { label: "Vánoční akce", icon: "gift" })
  assert.deepEqual(homeActionCard({ ...doc, badge: "Novinka", badgeIcon: "none" }).badge, { label: "Novinka", icon: undefined })
  assert.equal(homeActionCard({ ...doc, badge: "  ", badgeIcon: "gift" }).badge, undefined)
  assert.equal(homeActionCard(doc).badge, undefined)
})
