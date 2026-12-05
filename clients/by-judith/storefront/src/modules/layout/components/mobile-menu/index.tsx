"use client"

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import React, { useState } from "react"

import { actionsLink, type NavLink, type ProcedureCategory } from "content/site"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CopyText, Placeholder } from "@modules/common/components/placeholder"
import { ButtonLink } from "@modules/design-system"
import type { RegionOption } from "@lib/util/region-options"
import RegionSwitch from "@modules/layout/components/region-switch"
import { ChevronIcon, CloseIcon, MenuIcon } from "@modules/design-system/components/icons"
import type { MenuCategory } from "@lib/util/menu-categories"
import SearchForm from "@modules/layout/components/search-form"
import CategoryBox from "@modules/layout/components/category-box"

const rowClasses = "flex w-full items-center justify-between py-4 text-lg text-ink"
const subLinkClasses = "block py-2 text-base text-ink-subtle hover:text-ink"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary
        className={`${rowClasses} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        {title}
        <ChevronIcon className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  )
}

/** Below the `medium` breakpoint the header collapses into this full-screen menu. */
export default function MobileMenu({
  countryCode,
  categories,
  shopCategories,
  links,
  cartCount,
  regionOptions,
  shopOnly = false,
}: {
  countryCode: string
  categories: ProcedureCategory[]
  /** The shop's product categories with their subcategories. */
  shopCategories: MenuCategory[]
  links: NavLink[]
  cartCount: number
  regionOptions: RegionOption[]
  /** The e-shop alone (#47): no procedures. */
  shopOnly?: boolean
}) {
  const t = useTranslations("layout")
  const [open, setOpen] = useState(false)
  /** The shop category whose subcategories are open. */
  const [openCategory, setOpenCategory] = useState<string | null>(null)
  const close = () => setOpen(false)

  return (
    <>
      <button
        type="button"
        aria-label={t("openMenu")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        data-testid="nav-menu-button"
        className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink overlay:text-white overlay:hover:bg-white/10 overlay:focus-visible:outline-white"
      >
        <MenuIcon size={24} />
      </button>
      <Dialog open={open} onClose={close} className="fixed inset-0 z-[60]">
        <DialogPanel
          transition
          data-testid="nav-menu-popup"
          // Capture phase: Next's Link prevents the click's default to navigate
          // client-side, and Headless UI skips handlers for prevented events.
          onClickCapture={(event) => {
            if ((event.target as Element).closest("a")) close()
          }}
          onSubmit={close}
          className="flex h-full flex-col bg-white transition duration-200 data-[closed]:opacity-0 motion-reduce:transition-none"
        >
          <DialogTitle className="sr-only">{t("menu")}</DialogTitle>
          <div className="flex h-16 flex-none items-center justify-between border-b border-line px-6">
            <LocalizedClientLink href="/">
              <Image
                src="/logo_new.svg"
                alt={t("logoAlt")}
                width={157}
                height={198}
                className="h-11 w-auto"
              />
            </LocalizedClientLink>
            <button
              type="button"
              autoFocus
              aria-label={t("closeMenu")}
              onClick={close}
              className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
            >
              <CloseIcon size={24} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            <SearchForm countryCode={countryCode} />
            <nav aria-label={t("mainNavigation")} className="mt-2">
              <ul className="divide-y divide-line">
                {!shopOnly && (
                  <li>
                    <LocalizedClientLink href={actionsLink.href} className={rowClasses}>
                      {actionsLink.label}
                    </LocalizedClientLink>
                  </li>
                )}
                {!shopOnly && (
                  <li>
                    <Section title={t("procedures")}>
                      {!categories.length && (
                        <Placeholder className="text-base">{t("procedures")}</Placeholder>
                      )}
                      {categories.map((category) => (
                        <div key={category.title} className="py-2">
                          {category.href ? (
                            <LocalizedClientLink href={category.href} className={subLinkClasses}>
                              {category.title}
                            </LocalizedClientLink>
                          ) : (
                            <span className="block py-2 text-base text-ink">{category.title}</span>
                          )}
                          <ul className="border-l border-line pl-4">
                            {category.procedures.map((procedure, index) => (
                              <li key={index}>
                                {procedure.href ? (
                                  <LocalizedClientLink href={procedure.href} className={subLinkClasses}>
                                    <CopyText value={procedure.title} />
                                  </LocalizedClientLink>
                                ) : (
                                  <span className="block py-2 text-base">
                                    <CopyText value={procedure.title} />
                                  </span>
                                )}
                                {procedure.children?.length ? (
                                  <ul className="border-l border-line pl-4">
                                    {procedure.children.map((child) => (
                                      <li key={child.href}>
                                        <LocalizedClientLink href={child.href} className={subLinkClasses}>
                                          {child.title}
                                        </LocalizedClientLink>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </Section>
                  </li>
                )}
                <li>
                  <Section title={t("shop")}>
                    <ul className="flex flex-col gap-2">
                      {shopCategories.map((category) => {
                        const expanded = openCategory === category.id
                        const listId = `menu-subcategories-${category.id}`
                        return (
                          <li key={category.id}>
                            <CategoryBox
                              href={`/categories/${category.handle}`}
                              title={category.title}
                              subtitle={category.subtitle}
                              image={category.image}
                              action={
                                category.children.length > 0 && (
                                  <button
                                    type="button"
                                    aria-expanded={expanded}
                                    aria-controls={listId}
                                    aria-label={t("showSubcategories", { category: category.title })}
                                    onClick={() => setOpenCategory(expanded ? null : category.id)}
                                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                                  >
                                    <ChevronIcon
                                      className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                                    />
                                  </button>
                                )
                              }
                            />
                            {category.children.length > 0 && (
                              <ul
                                id={listId}
                                aria-label={category.title}
                                hidden={!expanded}
                                className="ml-4 mt-2 flex-col gap-1.5 border-l border-line pl-4 [&:not([hidden])]:flex"
                              >
                                {category.children.map((child) => (
                                  <li key={child.id}>
                                    <CategoryBox
                                      href={`/categories/${child.handle}`}
                                      title={child.title}
                                      image={child.image}
                                      size="small"
                                    />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </Section>
                </li>
                {links.map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <LocalizedClientLink href={link.href} className={rowClasses}>
                        {link.label}
                      </LocalizedClientLink>
                    ) : (
                      <span className={rowClasses}>
                        <Placeholder>{link.label}</Placeholder>
                      </span>
                    )}
                  </li>
                ))}
                <li>
                  <LocalizedClientLink href="/account" className={rowClasses}>
                    {t("accountLabel")}
                  </LocalizedClientLink>
                </li>
              </ul>
            </nav>
            <RegionSwitch options={regionOptions} className="mt-4 flex-wrap text-sm text-ink-subtle" />
          </div>

          {/* No "Rezervovat" beside it until online booking comes (owner, 2026-12-03). */}
          <div className="grid flex-none border-t border-line p-4">
            <ButtonLink href="/cart" variant="secondary">
              {t("cartCount", { count: cartCount })}
            </ButtonLink>
          </div>
        </DialogPanel>
      </Dialog>
    </>
  )
}
