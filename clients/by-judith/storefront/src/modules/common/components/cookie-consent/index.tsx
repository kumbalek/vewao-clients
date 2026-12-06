"use client"

import { usePathname, useSearchParams } from "next/navigation"
import Script from "next/script"
import { Suspense, useEffect, useRef } from "react"
// The components entry, not the package root: the root also exports the
// Medusa client and checkout, which this client component must not pull in.
import {
  ConsentGate,
  CookieConsent,
  openCookieSettings,
  useConsent,
  type ConsentCategoryOption,
} from "@vewao/storefront-kit/components"
import type { ConsentRecord } from "@vewao/storefront-kit"

import { cookieConsent } from "content/site"
import { CONSENT_VERSION, PRIVATE_QUERY_PARAMS, consentCategories, gaMeasurementId } from "@lib/consent"

const COUNTRY = process.env.NEXT_PUBLIC_DEFAULT_REGION || "cz"

const OPTIONS: Record<string, ConsentCategoryOption> = {
  analytics: { id: "analytics", ...cookieConsent.analytics },
}

/** Deletes Google Analytics cookies on this host and its parent domains. */
function clearAnalyticsCookies() {
  const names = document.cookie
    .split("; ")
    .map((entry) => entry.split("=")[0] ?? "")
    .filter((name) => name === "_ga" || name.startsWith("_ga_"))
  const parts = window.location.hostname.split(".")
  const domains = [""].concat(parts.map((_, i) => `; Domain=.${parts.slice(i).join(".")}`))
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Path=/; Max-Age=0${domain}`
    }
  }
}

/** Queues a gtag.js command; gtag.js reads the arguments object itself, not an array. */
function gtag(..._args: unknown[]) {
  const w = window as Window & { dataLayer?: unknown[] }
  ;(w.dataLayer ??= []).push(arguments)
}

/** This page's address without the query parameters with personal data or secrets. */
function publicLocation(): string {
  const url = new URL(window.location.href)
  for (const name of PRIVATE_QUERY_PARAMS) url.searchParams.delete(name)
  return url.href
}

// Once per page load: the tag's set-up, and the address last counted.
let configured = false
let lastCounted: string | null = null

/**
 * One page view per page, also when the shop changes pages without loading
 * them. Not left to the config command: an address given there sticks to
 * every later event, so each page of a visit would count as the first one
 * (pre-launch review, 2026-12-06). The property's enhanced measurement must
 * not count history changes too (onboarding.md, Analytics).
 */
function PageViews({ id }: { id: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (!configured) {
      configured = true
      gtag("js", new Date())
      // The consent covers measurement only: nothing for advertising.
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      })
      gtag("config", id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false })
    }
    const location = publicLocation()
    // Once per address: React runs effects twice in development, and the
    // withdrawal form only drops the private parameters from this address.
    if (location === lastCounted) return
    lastCounted = location
    gtag("event", "page_view", { page_location: location })
  }, [id, pathname, searchParams])

  return null
}

/** GA4, rendered only inside the analytics consent gate. */
function GoogleAnalytics({ id }: { id: string }) {
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      {/* The search parameters need a boundary of their own outside dynamic pages. */}
      <Suspense fallback={null}>
        <PageViews id={id} />
      </Suspense>
    </>
  )
}

/**
 * The kit's consent banner with By Judith's copy, and the scripts it gates.
 * Renders nothing while no optional category is configured. A script cannot
 * be unloaded, so withdrawing analytics consent deletes GA's cookies and
 * reloads the page without it.
 */
export default function SiteCookieConsent() {
  const categories = consentCategories()
  const measurementId = gaMeasurementId()
  const record = useConsent({ version: CONSENT_VERSION })
  const analyticsGranted = useRef(false)

  useEffect(() => {
    analyticsGranted.current = record?.granted.includes("analytics") ?? false
  }, [record])

  if (categories.length === 0) {
    return null
  }

  const handleChange = (next: ConsentRecord) => {
    if (analyticsGranted.current && !next.granted.includes("analytics")) {
      clearAnalyticsCookies()
      window.location.reload()
    }
  }

  return (
    <>
      <CookieConsent
        version={CONSENT_VERSION}
        categories={categories.map((id) => OPTIONS[id]).filter((option): option is ConsentCategoryOption => !!option)}
        copy={cookieConsent.copy}
        policyHref={`/${COUNTRY}/cookies`}
        policyLabel={cookieConsent.policyLabel}
        onChange={handleChange}
      />
      {measurementId && (
        <ConsentGate category="analytics" version={CONSENT_VERSION}>
          <GoogleAnalytics id={measurementId} />
        </ConsentGate>
      )}
    </>
  )
}

/** Reopens the banner; the footer shows it only while consent is in use. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => openCookieSettings()}>
      {cookieConsent.settingsLabel}
    </button>
  )
}
