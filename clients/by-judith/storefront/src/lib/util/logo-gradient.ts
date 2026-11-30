/**
 * A gradient in the colours of the diamond logo (public/logo_new.svg), for
 * an icon list item without an icon (vewao-clients#101). It looks random but
 * is fixed per seed (the item's title): the same ingredient gets the same
 * circle on every product and every render.
 */

// The logo's facets: light ones, and the deeper ones each gradient runs into.
const LIGHT = ["#f3e7d0", "#efd2bb", "#e6d39f", "#dcd6c6", "#bcbfa5"] as const
const DEEP = ["#cda082", "#c5a677", "#aa813a", "#965a40", "#82967a", "#7f674a", "#78836a"] as const

/** FNV-1a, 32 bits: a stable spread for short strings. */
function hash(seed: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

export function logoGradient(seed: string): string {
  const h = hash(seed)
  const light = LIGHT[h % LIGHT.length]
  const deep = DEEP[(h >>> 8) % DEEP.length]
  const angle = (h >>> 16) % 360
  return `linear-gradient(${angle}deg, ${light} 10%, ${deep} 90%)`
}
