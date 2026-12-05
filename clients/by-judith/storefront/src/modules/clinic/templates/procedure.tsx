import { clx } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"

import { getProcedureMedia, getVoucherProducts } from "@lib/data/procedures"
import { getBaseURL } from "@lib/util/env"
import {
  breadcrumbs,
  procedureCard,
  procedureTint,
  purchaseHandles,
  shownPriceRows,
  type CardPoint,
  type Located,
} from "@lib/util/procedures"
import EditLink from "@modules/cms/components/edit-link"
import ActionMediaBox from "@modules/common/components/action-cards/action-media-box"
import Breadcrumbs from "@modules/common/components/breadcrumbs"
import ClinicHeading from "@modules/clinic/components/clinic-heading"
import HowItGoes from "@modules/clinic/components/how-it-goes"
import PriceListBox from "@modules/clinic/components/price-list-box"
import ProcedureCard from "@modules/clinic/components/procedure-card"
import ProcedureSections, { PreparationCard } from "@modules/clinic/components/procedure-sections"
import ProcedureVouchers from "@modules/clinic/components/procedure-vouchers"
import { Heading, Section, Text } from "@modules/design-system"

type ProcedurePage = Extract<Located, { kind: "procedure" }>

/**
 * A procedure or sub-procedure (wireframe 03), top to bottom (owner,
 * 2026-12-05): its title as a diamond headline with pieces in the colour of
 * what it is, and its subtitle; two columns of boxes, each as tall as its
 * content (one column on phones, left first): on the left the perex, the
 * price box with the vouchers' box beside it, how the procedure goes and its
 * details box; on the right its video (else its image); then its content in
 * one column, its sub-procedures and the procedures beside it.
 */
export default async function ProcedureTemplate({
  page,
  countryCode,
  edit = false,
}: {
  page: ProcedurePage
  countryCode: string
  /** A CMS preview with edit links. */
  edit?: boolean
}) {
  const [t, tCards, media, vouchers] = await Promise.all([
    getTranslations("procedures"),
    getTranslations("actionCards"),
    getProcedureMedia(page.procedure),
    getVoucherProducts(purchaseHandles(page.procedure), countryCode),
  ])
  const { procedure, children, siblings } = page
  // How the procedure goes, and the editor's button (owner, 2026-11-30: no booking yet).
  const card = procedureCard(page, {
    heading: t("card.heading"),
    placeholders: t.raw("card.placeholders") as CardPoint[],
  })
  const cardHeadingId = `procedure-${procedure.id}-how`
  const path = [{ name: t("home"), href: "/" }, ...breadcrumbs(page)]
  const prices = shownPriceRows(procedure.priceRows)
  const hasPriceBox = Boolean(procedure.priceSummary || procedure.duration || prices.length)
  const related = siblings.slice(0, 3)

  return (
    <>
      <BreadcrumbData path={[...path, { name: procedure.name, href: procedure.href }]} countryCode={countryCode} />
      <Section spacing="md" className="pb-0 small:pb-0">
        <Breadcrumbs path={path} />
        <ClinicHeading title={procedure.title} subtitle={procedure.subtitle} tint={procedureTint(page)} />
        {edit && (
          <div className="mt-2 flex justify-center">
            <EditLink collection="procedures" id={procedure.id} label={`Upravit proceduru ${procedure.name}`} />
          </div>
        )}
      </Section>

      <Section spacing="md" className="small:pt-16">
        {/* items-start and columns of their own: no box stretches to the one beside it. */}
        <div className="grid items-start gap-4 small:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] small:gap-6">
          <div className="flex min-w-0 flex-col gap-4 small:gap-6" data-testid="procedure-main">
            {procedure.perex && (
              <div className="rounded-card bg-surface p-8 small:p-10">
                <Text
                  size="lead"
                  className="whitespace-pre-line leading-relaxed text-ink small:text-xl small:leading-relaxed"
                  data-testid="procedure-perex"
                >
                  {procedure.perex}
                </Text>
              </div>
            )}
            {(hasPriceBox || vouchers) && (
              // Beside the vouchers, each half the column; from 1024px the price box as
              // tall as the vouchers' box (owner, 2026-12-05): its cell adds no height to
              // the row (contain: size) and takes the row's, which the vouchers' box sets.
              // With a price list, both at least 24rem: room for the short price beside a cut list's first rows.
              <div
                className={clx(
                  "grid gap-4 small:gap-6",
                  vouchers && "small:grid-cols-2",
                  vouchers && prices.length > 0 && "small:auto-rows-[minmax(24rem,auto)]"
                )}
              >
                {hasPriceBox && (
                  <div className={clx("min-w-0", vouchers && "small:[contain:size]")}>
                    <PriceListBox
                      price={procedure.priceSummary}
                      duration={procedure.duration}
                      rows={prices}
                      name={procedure.name}
                      labels={{ price: t("price"), duration: t("duration"), priceList: t("priceList"), fullPriceList: t("fullPriceList") }}
                      className={vouchers ? "small:h-full" : undefined}
                    />
                  </div>
                )}
                {vouchers && (
                  <ProcedureVouchers
                    products={vouchers.products}
                    region={vouchers.region}
                    heading={t("vouchers")}
                    labels={{
                      previous: t("previousVoucher"),
                      next: t("nextVoucher"),
                      slideOf: (index, total) => t("voucherOf", { index, total }),
                    }}
                  />
                )}
              </div>
            )}
            <HowItGoes id={cardHeadingId} heading={card.heading} points={card.points} cta={card.cta} tone={card.tone} />
            {procedure.details && (
              <PreparationCard
                name={procedure.details.name}
                tagline={procedure.details.tagline}
                points={procedure.details.points}
                data-testid="procedure-details"
              />
            )}
          </div>

          {media && (
            <div className="min-w-0" data-testid="procedure-aside">
              <ActionMediaBox media={media} labels={{ pauseVideo: tCards("pauseVideo"), playVideo: tCards("playVideo") }} />
            </div>
          )}
        </div>
      </Section>

      {procedure.sections.length > 0 && (
        <Section spacing="md" className="pt-0 small:pt-0">
          {/* min-w-0: a wide comparison table scrolls in its box instead of widening the page. */}
          <div className="mx-auto min-w-0 max-w-3xl">
            <ProcedureSections sections={procedure.sections} countryCode={countryCode} />
          </div>
        </Section>
      )}

      {children.length > 0 && (
        <Section spacing="md" aria-labelledby="procedures-offer">
          <Heading id="procedures-offer" level={2} size="lg">
            {t("offer")}
          </Heading>
          <ul className="mt-8 grid gap-x-6 gap-y-12 xsmall:grid-cols-2 small:grid-cols-3">
            {children.map((child) => (
              <li key={child.id}>
                <ProcedureCard procedure={child} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section spacing="lg" aria-labelledby="related-procedures">
          <Heading id="related-procedures" level={2} size="lg">
            {t("related")}
          </Heading>
          <ul className="mt-8 grid gap-x-6 gap-y-12 xsmall:grid-cols-2 small:grid-cols-3">
            {related.map((item) => (
              <li key={item.id}>
                <ProcedureCard procedure={item} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

/** The trail to this page for search engines (schema.org BreadcrumbList). */
function BreadcrumbData({ path, countryCode }: { path: { name: string; href: string }[]; countryCode: string }) {
  const base = `${getBaseURL().replace(/\/+$/, "")}/${countryCode}`
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: path.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${base}${item.href === "/" ? "" : item.href}`,
    })),
  }
  // JSON in a script element: "<" escaped so text cannot end the element.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
