import { getBaseURL } from "@lib/util/env"
import { openGraph } from "@lib/util/open-graph"
import { PATHNAME_HEADER, pageSeo } from "@lib/util/seo"
import { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { headers } from "next/headers"
import { deliveryCountries, seo } from "content/site"
import SiteCookieConsent from "@modules/common/components/cookie-consent"
import "styles/globals.css"

/**
 * The site's metadata: the brand after every page title, link previews with
 * the default image, and each page's canonical address and hreflang from the
 * path the proxy passes on (pre-launch review, 2026-12-06).
 */
export async function generateMetadata(): Promise<Metadata> {
  const pathname = (await headers()).get(PATHNAME_HEADER)
  return {
    metadataBase: new URL(getBaseURL()),
    title: { default: seo.siteName, template: `%s | ${seo.siteName}` },
    openGraph: openGraph(),
    twitter: { card: "summary_large_image" },
    ...(pathname ? pageSeo(pathname, Object.keys(deliveryCountries)) : {}),
  }
}

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="cs" data-mode="light">
      <head>
        <link rel="stylesheet" href="https://use.typekit.net/jwc1iop.css" />
      </head>
      <body>
        <div className="relative">
          <NextIntlClientProvider>{props.children}</NextIntlClientProvider>
        </div>
        <SiteCookieConsent />
      </body>
    </html>
  )
}
