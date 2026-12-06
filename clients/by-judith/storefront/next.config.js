import { withPayload } from "@payloadcms/next/withPayload"
import createNextIntlPlugin from "next-intl/plugin"

import checkEnvVariables from "./check-env-variables.js"

const withNextIntl = createNextIntlPlugin()
checkEnvVariables()

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  // No generated AGENTS.md: the repository has its own agent guidance.
  agentRules: false,
  reactStrictMode: true,
  // The vendored kit ships TypeScript source (vendor/README.md).
  transpilePackages: ["@vewao/storefront-kit"],
  output: "standalone",
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // No X-Powered-By (Next's, or the "Next.js, Payload" withPayload adds).
  poweredByHeader: false,
  // Baseline security headers (pre-launch review, 2026-12-06). Frames only from
  // the site itself: Payload's live preview shows the pages in an iframe on
  // /admin. HSTS for this host only; browsers ignore it over plain http.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ]
  },
  // The herb lines were collections until 2026-11-22; they are Herbs'
  // subcategories now (vewao-clients#67). Old links keep working.
  async redirects() {
    return [
      { source: "/:countryCode/collections/gold", destination: "/:countryCode/categories/gold-edition", permanent: true },
      { source: "/:countryCode/collections/acute", destination: "/:countryCode/categories/acute", permanent: true },
      // The list of all products is gone (vewao-clients#70); /store?q= still
      // serves the header search.
      {
        source: "/:countryCode/store",
        missing: [{ type: "query", key: "q" }],
        destination: "/:countryCode/shop",
        permanent: true,
      },
      // Contact, customer service, shipping, terms, privacy and cookies were
      // under /content/ in the legacy shop and until 2026-12-05 (#130); e-mails
      // and search results still link there. Country codes only, never /admin
      // or /api.
      {
        source: "/:countryCode([a-z]{2})/content/:page+",
        destination: "/:countryCode/:page+",
        permanent: true,
      },
    ]
  },
  images: {
    // Next 16 allows only quality 75 by default; thumbnails use 50.
    qualities: [50, 75],
    // Next 16 refuses to optimise images from local IPs (SSRF guard). Local dev
    // and the Playwright mock serve images from 127.0.0.1; production fetches
    // them from the public backend and S3 domains.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    remotePatterns: [
      // Files uploaded to Medusa (content and product images) are served from
      // /static. A bare URL would allow only its own path "/", nothing below it.
      ...(process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
        ? [new URL("/static/**", process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL)]
        : []),
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "https",
        hostname: "vewao.stream",
      },
    ],
    // remotePatterns: [
    //   {
    //     protocol: "http",
    //     hostname: "localhost",
    //   },
    //   {
    //     protocol: "https",
    //     hostname: "medusa-public-images.s3.eu-west-1.amazonaws.com",
    //   },
    //   {
    //     protocol: "https",
    //     hostname: "medusa-server-testing.s3.amazonaws.com",
    //   },
    //   {
    //     protocol: "https",
    //     hostname: "medusa-server-testing.s3.us-east-1.amazonaws.com",
    //   },
    // ],
  },
}

// Payload CMS runs inside the storefront (D22): admin at /admin, REST under /api.
export default withPayload(withNextIntl(nextConfig))
