import type { Metadata } from "next"

import { seo } from "content/site"

type OpenGraph = NonNullable<Metadata["openGraph"]>

/** The link preview's image for pages without their own (public/og-default.png: the logo on the hero's glow). */
export const DEFAULT_OG_IMAGE = { url: "/og-default.png", width: 1200, height: 630, alt: seo.siteName }

/**
 * A page's Open Graph tags over the site's. A page's own `openGraph` replaces
 * its parents' whole, so the site name, locale and default image come along.
 */
export function openGraph(page: OpenGraph = {}): OpenGraph {
  const own = Array.isArray(page.images) ? page.images.length > 0 : Boolean(page.images)
  return {
    siteName: seo.siteName,
    locale: "cs_CZ",
    type: "website",
    ...page,
    images: own ? page.images : [DEFAULT_OG_IMAGE],
  } as OpenGraph
}
