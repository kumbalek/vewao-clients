import { clx } from "@medusajs/ui"
import { Metadata } from "next"

import { listPriceList } from "@lib/data/procedures"
import { fullSiteOnly } from "@lib/site-mode"
import { purchaseLinks, singlePrice, type PriceListEntry, type PriceListSection } from "@lib/util/procedures"
import ClinicHeading from "@modules/clinic/components/clinic-heading"
import PriceRows, { PriceValue } from "@modules/clinic/components/price-rows"
import { ButtonLink, Heading, Section, Text } from "@modules/design-system"
import HomeShop from "@modules/home/components/home-shop"

export const metadata: Metadata = {
  title: "Ceník",
  description:
    "Ceník procedur kliniky Beauty Body Clinic v Praze: diagnostika TCM, akupunktura a byliny, Ultherapy® Prime, injekční aplikace a plastická chirurgie.",
}

/**
 * Every procedure's prices, by category (vewao-clients#20, #43), built from
 * the procedures' Cena tab in the CMS, so it never needs its own edits. Its
 * top as on the clinic pages; each category in its colour, as its procedures'
 * cards; a procedure priced as a whole has its price beside its name, a
 * sub-procedure sits under its parent (#128). A price from a shop product is
 * the shop's for the country. Names and prices are text; under a priced
 * procedure's name, buttons to its page and to the vouchers its prices come
 * from, then its rows; under the list, the home page's shop; no jump links to
 * the categories (owner, 2026-12-05). No booking: the
 * clinic takes appointments by phone and e-mail (owner, 2026-12-03).
 */
export default async function PriceListPage(props: { params: Promise<{ countryCode: string }> }) {
  fullSiteOnly()
  const { countryCode } = await props.params
  const sections = await listPriceList(countryCode)

  return (
    <>
      <Section spacing="md" className="pb-0 small:pb-0">
        <ClinicHeading title="Ceník" subtitle={null} perex={null} tint={null} />
      </Section>

      <Section spacing="md">
        <div className="mx-auto flex max-w-3xl flex-col gap-8 small:gap-10">
          {sections.length === 0 ? (
            <Text tone="subtle" className="text-center" data-testid="price-list-empty">
              Ceník právě připravujeme.
            </Text>
          ) : (
            sections.map((section) => <CategoryPrices key={section.slug} section={section} />)
          )}
        </div>
      </Section>

      <HomeShop
        countryCode={countryCode}
        className="pt-4 small:pt-8"
        intro="Produkty a poukazy na vybrané procedury si můžete zakoupit rovnou na e-shopu."
      />
    </>
  )
}

function CategoryPrices({ section }: { section: PriceListSection }) {
  const headingId = `cenik-${section.slug}-heading`
  return (
    <section
      id={`cenik-${section.slug}`}
      aria-labelledby={headingId}
      className={clx("scroll-mt-32 rounded-card px-6 py-8 small:px-12 small:py-12", section.tone)}
      data-testid="price-list-section"
    >
      <Heading id={headingId} level={2} size="lg">
        {section.name}
      </Heading>
      <div className="mt-4 divide-y divide-ink/15">
        {section.entries.map((entry) => (
          <div key={entry.slug} className="flex flex-col gap-4 py-8 last:pb-0">
            <EntryPrices entry={entry} level={3} />
            {entry.children.length > 0 && (
              <div className="flex flex-col gap-8 border-l border-ink/15 pl-4 small:pl-6">
                {entry.children.map((child) => (
                  <EntryPrices key={child.slug} entry={child} level={4} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * A procedure's name and duration with its one price beside them, its
 * buttons under them, then its rows. A procedure without prices of its own
 * (a parent of priced sub-procedures) is only its name.
 */
function EntryPrices({ entry, level }: { entry: PriceListEntry; level: 3 | 4 }) {
  const single = singlePrice(entry.rows)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-6">
        <div className="flex flex-col gap-1">
          <Heading level={level} size={level === 3 ? "md" : "sm"}>
            {entry.name}
          </Heading>
          {entry.duration && (
            <Text size="xs" tone="muted">
              {entry.duration}
            </Text>
          )}
        </div>
        {/* A long price ("od 2.500 Kč dle rozsahu") wraps at half the row instead of leaving the card. */}
        {single && (
          <p className="max-w-[50%] shrink-0 text-right text-ink tabular-nums [text-wrap:balance]">
            <PriceValue price={single.price} link={null} />
          </p>
        )}
      </div>
      {entry.rows.length > 0 && <EntryActions entry={entry} />}
      {!single && <PriceRows rows={entry.rows} fallback={entry.name} tinted linked={false} className="mt-4" />}
    </div>
  )
}

/**
 * "Více o proceduře" and a "Zakoupit poukaz" per shop product the prices come
 * from, told apart by their rows' group when there are several (Prime, Prime
 * Plus). Screen readers hear which procedure and which product each is for.
 */
function EntryActions({ entry }: { entry: PriceListEntry }) {
  return (
    <div className="mt-2 flex flex-wrap gap-3">
      {/* aria-label, not a hidden span: Chrome names "text + sr-only span" with a space before the colon. */}
      <ButtonLink
        href={entry.href}
        variant="secondary"
        size="sm"
        aria-label={`Více o proceduře: ${entry.name}`}
        data-testid="price-list-more"
      >
        Více o proceduře
      </ButtonLink>
      {purchaseLinks(entry.rows).map(({ link, label }) => (
        <ButtonLink
          key={link.href}
          href={link.href}
          variant="secondary"
          size="sm"
          aria-label={label ? undefined : `Zakoupit poukaz: ${link.title}`}
          data-testid="price-list-buy"
        >
          {label ? `Zakoupit poukaz – ${label}` : "Zakoupit poukaz"}
        </ButtonLink>
      ))}
    </div>
  )
}
