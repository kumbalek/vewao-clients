// Kept apart from diamond-scene.ts, so the panel does not pull three.js into the page.

/**
 * Everything the owner tunes on the home page (owner, 2026-11-30), with the
 * current look as defaults. Lengths are in logo units (the diamond is 198 tall).
 */
export type DiamondTuning = {
  /** The resting pose, no sway: turned right and tipped up, in degrees. */
  tiltRight: number
  tiltUp: number
  /** The diamond's size in its column, 1 = as laid out. */
  size: number
  /** Each facet's thickness. */
  thickness: number
  /** The facets' rounded edges (the bevel), kept inside their outline. */
  edgeRoundness: number
  /** How far a raised facet rises towards the camera. */
  raisedHeight: number
  /** The glass: how much of the logo's colour is lit (and shades), how much glows. */
  base: number
  glow: number
  roughness: number
  clearcoatRoughness: number
  metalness: number
  /** Environment reflections. */
  reflections: number
  /** The key light in front of the upper right, in the diamond's space. */
  keyIntensity: number
  keyX: number
  keyY: number
  keyZ: number
}

export const DEFAULT_TUNING: DiamondTuning = {
  tiltRight: 15,
  tiltUp: 5,
  size: 1,
  thickness: 10,
  edgeRoundness: 0.7,
  raisedHeight: 34,
  base: 0.55,
  glow: 0.26,
  roughness: 0.16,
  clearcoatRoughness: 0.04,
  metalness: 0.1,
  reflections: 1.7,
  keyIntensity: 4.6,
  keyX: 62,
  keyY: 88,
  keyZ: 170,
}
