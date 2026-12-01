/**
 * What a carousel slide lifts out of the diamond: one of five symmetric
 * sections by position (owner, 2026-12-01), no longer the logo's colours.
 * West and east follow the clinic's own story (the landing hero: Západ on the
 * left, Východ on the right).
 */
export type Region = "crown" | "west" | "heart" | "east" | "base"

/**
 * The order the slides raise them in, from the second slide on (the first
 * raises nothing): top, right, left, bottom, middle.
 */
export const REGIONS: Region[] = ["crown", "east", "west", "base", "heart"]

/** The section a slide raises, by its place in the carousel. */
export const regionOfSlide = (index: number): Region | null => (index === 0 ? null : REGIONS[(index - 1) % REGIONS.length])

/**
 * A facet's region by its centre in the logo's SVG coordinates (156.96 x
 * 198.43, y down), along the diamond's own lines; of its 30 facets:
 * - crown, the seven above y 56;
 * - west and east, the six on each side between y 56 and 147;
 * - heart, the large middle facet and the three around the lower point;
 * - base, the outer seven of the bottom ring.
 */
export function regionOf(x: number, y: number): Region {
  if (y < 56) return "crown"
  if (y >= 147) return x >= 60 && x <= 97 && y < 170 ? "heart" : "base"
  if (x < 60) return "west"
  if (x > 97) return "east"
  return "heart"
}
