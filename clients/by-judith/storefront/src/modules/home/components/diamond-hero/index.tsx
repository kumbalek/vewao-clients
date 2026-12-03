import DiamondHeroClient, { type DiamondSlide } from "./diamond-hero"

/**
 * The slides, with the owner's titles, descriptions, links and order
 * (2026-12-03): Acupuncture, Clinic, Herbs. Each colours the diamond in its
 * own diamond's colours: Acupuncture in Východní medicína's red, the clinic in
 * the west's gold ("Preciznost západu"), Herbs in green.
 */
const FEATURED: DiamondSlide[] = [
  {
    key: "acupuncture",
    title: "Acupuncture",
    description: "obnova vnitřní rovnováhy a zdraví organismu",
    href: "/diagnostika-tcm",
    tint: "east",
  },
  {
    key: "clinic",
    title: "Clinic",
    description: "špičkové technologie a lékařská preciznost",
    href: "/zapadni-medicina",
    tint: "west",
  },
  {
    key: "herbs",
    title: "Herbs",
    description: "autentická síla bylinných receptur",
    href: "/chinese-herbs-formula",
    tint: "herbs",
  },
]

/**
 * The e-shop's hero, prototype (owner, 2026-11-25): the logo's diamond built
 * from its facets in WebGL, with a carousel of the slides beside it.
 */
export default function DiamondHero() {
  return <DiamondHeroClient slides={FEATURED} />
}
