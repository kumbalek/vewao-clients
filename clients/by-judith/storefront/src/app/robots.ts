import { MetadataRoute } from "next"

import { getBaseURL } from "@lib/util/env"

// Never block crawling here: a crawler that cannot fetch a page cannot see the
// X-Robots-Tag that keeps non-production hosts out of search results (see
// proxy.ts). One shopper's pages carry noindex instead (lib/util/seo.ts).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${getBaseURL()}/sitemap.xml` }
}
