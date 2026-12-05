/**
 * The colours a carousel slide gives the diamond's facets (owner, 2026-12-03,
 * instead of raising a section of them): those of the shop's category
 * diamonds, the categories' images (content/dia_*.jpeg), which colour the
 * logo's facets each in a shade of its own. Each facet's colour is the median
 * of the image's pixels inside it, in the order of the facets in
 * public/logo_new.svg (30); the white facet stays clear. The procedure
 * pages' headlines take the same colours for their pieces (owner,
 * 2026-12-05).
 */
export type Tint = "east" | "herbs" | "west"

export const TINTS: Record<Tint, readonly string[]> = {
  // Východní medicína: red.
  east: [
    "#a26548", "#b67b5b", "#874523", "#663320", "#b67b5b", "#cea182",
    "#cea182", "#874523", "#b27f64", "#cea182", "#eed0b8", "#eed0b8",
    "#fefefe", "#e3beac", "#b67b5b", "#cea182", "#b27f64", "#a26548",
    "#a26548", "#eed0b8", "#874523", "#874523", "#94563f", "#663320",
    "#94563f", "#a26548", "#cea182", "#b67b5b", "#874523", "#cea182",
  ],
  // Herbs: green.
  herbs: [
    "#81957a", "#9ca789", "#6c673d", "#524f37", "#9ca789", "#bdc0a3",
    "#bdc0a3", "#6c673d", "#9da993", "#bdc0a3", "#e6ddcc", "#e6ddcc",
    "#fefefe", "#dbd4c4", "#9ca789", "#bdc0a3", "#9da993", "#81957a",
    "#81957a", "#e6ddcc", "#6c673d", "#6c673d", "#768369", "#524f37",
    "#768369", "#81957a", "#bdc0a3", "#9ca789", "#6c673d", "#bdc0a3",
  ],
  // Západní medicína: gold.
  west: [
    "#d7b369", "#c6a778", "#aa8038", "#7d6446", "#c6a778", "#e5d0a1",
    "#c6a778", "#aa8038", "#ddc38a", "#eee1d1", "#f3e7cf", "#f3e7cf",
    "#fefefe", "#e5d0a1", "#c6a778", "#e5d0a1", "#ddc38a", "#d7b369",
    "#d7b369", "#f3e7cf", "#aa8038", "#c6a778", "#a6835b", "#7d6446",
    "#a6835b", "#d7b369", "#e5d0a1", "#c6a778", "#aa8038", "#e5d0a1",
  ],
}
