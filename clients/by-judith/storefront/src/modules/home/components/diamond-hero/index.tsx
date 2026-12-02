import { listMenuCategories } from "@lib/data/categories"
import type { MenuCategory } from "@lib/util/menu-categories"

import DiamondHeroClient, { type DiamondSlide } from "./diamond-hero"
import { regionOfSlide } from "./regions"

/**
 * The first three slides (owner, 2026-11-25). Their texts come from the
 * shop's categories where there is one, the clinic's from the landing
 * ("Snoubíme západ s východem"). The first raises nothing, the next ones a
 * section of the diamond each, in the order of REGIONS (owner, 2026-12-01).
 */
const FEATURED: {
  key: string
  title?: string
  category?: string
  description?: string
  href?: string
  cta?: string
}[] = [
  { key: "akupunktura", title: "Akupunktura", category: "vychodni-medicina" },
  {
    key: "klinika",
    title: "Klinika",
    description: "Snoubíme západ s východem",
    href: "/content/contact",
    cta: "Kontakt a otevírací doba",
  },
  { key: "herbs", category: "herbs" },
]

/**
 * The e-shop's hero, prototype (owner, 2026-11-25): the logo's diamond built
 * from its facets in WebGL, with a carousel of the three slides beside it.
 */
export default async function DiamondHero() {
  const categories = await listMenuCategories().catch(() => [] as MenuCategory[])
  const byHandle = new Map(categories.map((category) => [category.handle, category]))

  const featured: DiamondSlide[] = FEATURED.map((slide, index) => {
    const category = slide.category ? byHandle.get(slide.category) : undefined
    return {
      key: slide.key,
      title: slide.title ?? category?.title ?? slide.key,
      description: slide.description ?? category?.subtitle ?? null,
      href: slide.href ?? (category ? `/categories/${category.handle}` : "/shop"),
      cta: slide.cta ?? null,
      highlight: regionOfSlide(index),
    }
  })
  return <DiamondHeroClient slides={featured} />
}
