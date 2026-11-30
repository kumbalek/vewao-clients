import Image from "next/image"
import { useTranslations } from "next-intl"
import React from "react"

import { contact, footer, isFullSitePath } from "content/site"
import { consentCategories } from "@lib/consent"
import { CookieSettingsButton } from "@modules/common/components/cookie-consent"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Placeholder } from "@modules/common/components/placeholder"
import { Container, Heading, Text } from "@modules/design-system"
import type { MenuCategory } from "@lib/util/menu-categories"
import NewsletterForm from "@modules/newsletter/components/newsletter-form"

const linkClasses =
  "hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"

function Column({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <Heading
        id={id}
        level={2}
        size="sm"
        className="text-xs uppercase tracking-widest text-ink-subtle"
      >
        {title}
      </Heading>
      {children}
    </section>
  )
}

/** Global footer (wireframe 00 · D). */
export default function SiteFooter({
  shopCategories,
  shopOnly = false,
}: {
  /** The shop's product categories; the footer links the top level. */
  shopCategories: MenuCategory[]
  /** The e-shop alone (SITE_MODE=shop, #47): no links to the full site's pages. */
  shopOnly?: boolean
}) {
  const t = useTranslations("layout")
  const tNewsletter = useTranslations("newsletter")

  const allLinks = [
    ...shopCategories.map((c) => ({ label: c.title, href: `/categories/${c.handle}` })),
    { label: t("magazin"), href: "/magazin" },
    { label: t("about"), href: "/o-nas" },
    { label: t("customerService"), href: "/content/customer-service" },
    { label: t("shippingPayment"), href: "/content/shipping-and-payment" },
    { label: t("contact"), href: "/content/contact" },
  ]
  const quickLinks = shopOnly ? allLinks.filter((link) => !isFullSitePath(link.href)) : allLinks

  return (
    <footer className="border-t border-line bg-surface" data-testid="site-footer">
      <Container
        width="page"
        className="grid gap-10 py-12 xsmall:grid-cols-2 small:grid-cols-4 small:py-16"
      >
        {/* The cell stretches to the row's height: the logo sits in its middle,
            across and down (owner, 2026-11-25). */}
        <div className="flex items-center justify-center">
          {/* The full logo, the mark with the name, at 70 % of its column's
              width; the height follows its proportions (owner, 2026-11-25). */}
          <LocalizedClientLink href="/" className={`block w-[70%] ${linkClasses}`}>
            <Image
              src="/logo_new_full.svg"
              alt={t("logoAlt")}
              width={463}
              height={405}
              className="h-auto w-full"
            />
          </LocalizedClientLink>
        </div>

        <Column id="footer-links" title={t("quickLinks")}>
          <ul className="flex flex-col gap-2 text-sm text-ink-subtle">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <LocalizedClientLink href={link.href} className={linkClasses}>
                  {link.label}
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
        </Column>

        <Column id="footer-contact" title={t("contactAndHours")}>
          <address className="flex flex-col gap-1 text-sm not-italic text-ink-subtle">
            <span>{contact.name}</span>
            <span>{contact.street}</span>
            <span>{contact.city}</span>
            <a href={contact.phone.href} className={`mt-2 ${linkClasses}`}>
              {contact.phone.label}
            </a>
            <a href={`mailto:${contact.email}`} className={linkClasses}>
              {contact.email}
            </a>
          </address>
          <Text size="sm" tone="subtle">
            {contact.hours}
          </Text>
        </Column>

        {/* Newsletter sign-up with double opt-in (owner, 2026-11-30, #98). */}
        <Column id="footer-newsletter" title={t("newsletter")}>
          <Text size="sm" tone="subtle">
            {tNewsletter("text")}
          </Text>
          <NewsletterForm source="footer" />
        </Column>
      </Container>

      <div className="border-t border-line bg-white">
        <Container
          width="page"
          className="flex flex-col gap-4 py-6 text-xs text-ink-subtle small:flex-row small:items-center small:justify-between"
        >
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {footer.legal.map((link) => (
              <li key={link.label}>
                {link.href ? (
                  <LocalizedClientLink href={link.href} className={linkClasses}>
                    {link.label}
                  </LocalizedClientLink>
                ) : (
                  <Placeholder>{link.label}</Placeholder>
                )}
              </li>
            ))}
            {consentCategories().length > 0 && (
              <li>
                <CookieSettingsButton className={linkClasses} />
              </li>
            )}
            <li>{t("copyright", { year: new Date().getFullYear() })}</li>
          </ul>
          {/* The payment providers' logos, from the legacy shop (bbc-ng 3c88698). */}
          <Image
            src="/pws.png"
            alt={t("paymentMethods")}
            width={330}
            height={30}
            className="h-auto w-full max-w-[330px]"
            data-testid="footer-payment-methods"
          />
        </Container>
      </div>
    </footer>
  )
}
