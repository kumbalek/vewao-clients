import type { Metadata } from "next"

/**
 * Canonical addresses, hreflang and descriptions for search engines
 * (pre-launch review, 2026-12-06). Pure, so unit tests load it directly.
 */

/** The request header the proxy sets to the page's path, without the query. */
export const PATHNAME_HEADER = "x-pathname"

export const DEFAULT_COUNTRY = "cz"

/**
 * One shopper's pages, which search engines must not list: cart, checkout,
 * account, order results, search results (/store?q=) and the newsletter
 * confirmation.
 */
const PRIVATE_PATHS = ["/cart", "/checkout", "/account", "/order", "/store", "/newsletter"]

/** The country and the path after it: "/sk/products/x" → ["sk", "/products/x"]. */
function splitCountry(pathname: string): [string, string] {
  const [, country = "", ...rest] = pathname.split("/")
  const path = rest.join("/")
  return [country, path ? `/${path}` : ""]
}

/**
 * The page's address in every delivery country, for hreflang: the same Czech
 * pages at /<country>, each with its currency (#45), Czech as the default.
 */
export function countryAlternates(path: string, countries: string[]): Record<string, string> {
  const languages = Object.fromEntries(countries.map((country) => [`cs-${country.toUpperCase()}`, `/${country}${path}`]))
  return { ...languages, "x-default": `/${DEFAULT_COUNTRY}${path}` }
}

/**
 * Canonical address and hreflang for a page, from its path: every page names
 * itself, without the query, and its twins in the other countries. One
 * shopper's pages get noindex instead.
 */
export function pageSeo(pathname: string, countries: string[]): Pick<Metadata, "alternates" | "robots"> {
  const [country, path] = splitCountry(pathname)
  if (!countries.includes(country)) return {}
  if (PRIVATE_PATHS.some((p) => path === p || path.startsWith(`${p}/`))) {
    return { robots: { index: false, follow: true } }
  }
  return { alternates: { canonical: `/${country}${path}`, languages: countryAlternates(path, countries) } }
}

/**
 * A meta description from the given texts in order, as sentences, cut at a
 * word to `length` characters; empty texts are left out.
 */
export function metaDescription(texts: (string | null | undefined)[], length = 160): string {
  const flat = texts
    .map((text) => (text ?? "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((text, i, all) => (i < all.length - 1 && !/[.!?…:]$/.test(text) ? `${text}.` : text))
    .join(" ")
  return flat.length > length ? `${flat.slice(0, length).replace(/\s+\S*$/, "")}…` : flat
}
