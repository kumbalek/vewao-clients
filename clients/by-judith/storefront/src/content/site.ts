/**
 * By Judith content for the global header and footer.
 *
 * Real values come from the current contact page and the launch setup agreed on
 * 2026-09-24 (../onboarding.md). What the merchant has not supplied yet is a
 * `pending(...)` value: it renders visibly marked "[doplnit]" and must be
 * replaced before production. Pages that do not exist yet have no `href`.
 */

export type Pending = { pending: string }
export type Copy = string | Pending

export const pending = (what: string): Pending => ({ pending: what })
export const isPending = (copy: Copy): copy is Pending => typeof copy !== "string"

export const contact = {
  name: "Beauty Body Clinic",
  street: "Kosmická 19",
  city: "149 00 Praha 4 – Háje",
  phone: { label: "+420 720 980 530", href: "tel:+420720980530" },
  // The address the new terms and privacy information give (owner, 2026-11-25, vewao-clients#85).
  email: "info@by-judith.com",
  hours: "Po–Pá 10:00–18:00",
}

/**
 * Free PPL delivery from this item total, per currency. Must match the
 * backend's PPL price rules (FREE_DELIVERY_FROM and FREE_DELIVERY_FROM_EUR in
 * ../seed/seed-dev.ts); a unit test checks it. The EUR value is a placeholder
 * until the merchant sets it (vewao-clients#45).
 */
// EUR: 10 € delivery, free from 220 € (owner, 2026-11-22).
export const freeDeliveryFrom: Record<string, number> = { czk: 5000, eur: 220 }

/**
 * The brand in page titles ("Kontakt | JuditH") and link previews, as the
 * logo spells it. Product and category titles used it before 2026-12-06; the
 * CMS meta titles spell their own ("… | Clinic by JuditH").
 */
export const seo = { siteName: "JuditH" }

/** Where the shop delivers, in Czech; each country is a region with its own currency (#45). */
export const deliveryCountries: Record<string, string> = { cz: "Česko", sk: "Slovensko" }

export type NavLink = { label: string; href?: string }

/** A column of the header's "Procedury" menu, built from the CMS. */
export type ProcedureCategory = {
  title: string
  description: Copy
  href?: string
  /** Western procedures have sub-procedures (#43). */
  procedures: { title: Copy; href?: string; children?: { title: string; href: string }[] }[]
}

/** Pages of the full site, hidden while only the e-shop is live (SITE_MODE=shop, #47). */
export const fullSitePaths = ["/magazin", "/cenik", "/o-nas"]
export const isFullSitePath = (href?: string) =>
  !!href && fullSitePaths.some((path) => href === path || href.startsWith(`${path}/`))

/** The home page's action cards (Úvodní stránka → Akce), the target of `actionsLink`. */
export const homeActionsId = "akce"

/**
 * First in the navigation, before the two menus (owner, 2026-12-05): the
 * action cards on the home page. Full site only; the e-shop's front page
 * has no actions.
 */
export const actionsLink = { label: "Akce", href: `#${homeActionsId}` } satisfies NavLink

/**
 * Top-level navigation after the two menus (Procedury, Shop). Novinky a slevy
 * and its page are gone; Akce took their place (owner, 2026-12-05).
 */
export const navigationLinks: NavLink[] = [
  { label: "Magazín", href: "/magazin" },
  { label: "Ceník", href: "/cenik" },
  { label: "Kontakt", href: "/contact" },
]

export const footer = {
  about: pending("krátký popis značky a kliniky") as Copy,
  social: pending("odkazy na sociální sítě") as Copy,
  legal: [
    { label: "Ochrana osobních údajů", href: "/privacy-policy" },
    { label: "Obchodní podmínky", href: "/terms-of-use" },
    // The withdrawal function must stay easy to find on every page (§ 1830a).
    { label: "Odstoupit od smlouvy", href: "/odstoupeni-od-smlouvy" },
    { label: "Cookies", href: "/cookies" },
  ] satisfies NavLink[],
}

/**
 * Cookie banner copy (vewao-clients#22). Shown only while an optional category
 * is in use; needs the merchant's approval with the cookies page.
 */
export const cookieConsent = {
  copy: {
    title: "Cookies na tomto webu",
    body: "Nezbytné cookies potřebujeme pro košík a objednávku. Analytické cookies použijeme jen s vaším souhlasem, abychom viděli, jak web používáte, a mohli ho zlepšovat.",
    acceptAll: "Přijmout vše",
    rejectAll: "Odmítnout vše",
    customize: "Nastavit",
    save: "Uložit výběr",
  },
  policyLabel: "Více o cookies",
  settingsLabel: "Nastavení cookies",
  analytics: {
    label: "Analytické",
    description: "Google Analytics 4 měří návštěvnost a používání webu. Údaje zpracovává Google Ireland Limited.",
  },
}
