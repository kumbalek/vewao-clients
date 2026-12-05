import { clx } from "@medusajs/ui"

import type { CmsMedia } from "@lib/cms/client"
import type { LexicalState } from "@lib/cms/lexical"
import CmsRichText from "@modules/cms/components/cms-rich-text"
import type { ProcedureSection } from "@lib/util/procedures"
import { Prose } from "@modules/common/components/rich-text"
import { Card, Heading, Text } from "@modules/design-system"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CategoryProducts, ComparisonTable, ProductCard, QuoteFigure, SelectedProducts } from "@modules/cms/components/shared-sections"

/**
 * A procedure or category page's content sections (CMS blocks, #43). Each
 * block has one component here, so editors fill in content and never style it.
 */
export default function ProcedureSections({
  sections,
  countryCode = "cz",
}: {
  sections: ProcedureSection[]
  /** For the product sections' prices and links. */
  countryCode?: string
}) {
  return (
    <div className="flex flex-col gap-12" data-testid="procedure-sections">
      {sections.map((section, index) => (
        <ProcedureSectionView key={section.id ?? index} section={section} countryCode={countryCode} />
      ))}
    </div>
  )
}

function ProcedureSectionView({ section, countryCode }: { section: ProcedureSection; countryCode: string }) {
  switch (section.blockType) {
    // The microsites' sections (vewao-clients#103), sized for the text column.
    case "quote":
      return (
        <section className="flex flex-col gap-4">
          {section.heading && (
            <Heading level={2} size="md">
              {section.heading}
            </Heading>
          )}
          <QuoteFigure
            text={section.text}
            author={section.author}
            role={section.role}
            portrait={section.portrait as CmsMedia | number | null | undefined}
          />
        </section>
      )

    case "comparisonTable":
      return (
        <section className="flex flex-col gap-4">
          {section.heading && (
            <Heading level={2} size="md">
              {section.heading}
            </Heading>
          )}
          {section.intro && <Text>{section.intro}</Text>}
          <ComparisonTable columns={section.columns} rows={section.rows} highlightColumn={section.highlightColumn} />
        </section>
      )

    case "productFeature": {
      const handle = typeof section.product === "object" ? section.product?.handle : null
      if (!handle) return null
      return (
        <section className="grid items-center gap-6 xsmall:grid-cols-[minmax(0,16rem)_1fr]">
          <ProductCard countryCode={countryCode} handle={handle} />
          {section.note && <Text size="lead">{section.note}</Text>}
        </section>
      )
    }

    case "productRail":
      return (
        <section className="flex flex-col gap-6">
          {(section.heading || section.linkLabel) && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              {section.heading && (
                <Heading level={2} size="md">
                  {section.heading}
                </Heading>
              )}
              {section.linkLabel && (
                <LocalizedClientLink href={`/categories/${section.category}`} className="text-sm underline underline-offset-4">
                  {section.linkLabel}
                </LocalizedClientLink>
              )}
            </div>
          )}
          <CategoryProducts countryCode={countryCode} category={section.category} limit={section.limit} column />
        </section>
      )

    case "selectedProducts":
      return (
        <section className="flex flex-col gap-6">
          {section.heading && (
            <Heading level={2} size="md">
              {section.heading}
            </Heading>
          )}
          <SelectedProducts countryCode={countryCode} products={section.products} />
        </section>
      )

    case "textSection":
      return (
        <section className="flex flex-col gap-4">
          {section.heading && (
            <Heading level={2} size="md">
              {section.heading}
            </Heading>
          )}
          <Prose><CmsRichText state={section.content as LexicalState} /></Prose>
        </section>
      )

    case "pointsSection":
      return (
        <section className="flex flex-col gap-4">
          {section.heading && (
            <Heading level={2} size="md">
              {section.heading}
            </Heading>
          )}
          {section.intro && <Text>{section.intro}</Text>}
          {section.style === "labels" ? (
            <ul className="flex list-disc flex-col gap-3 pl-6 text-ink">
              {section.points.map((point, index) => (
                <li key={point.id ?? index}>
                  <strong className="font-bold">{point.title}</strong>
                  {point.text ? `: ${point.text}` : null}
                </li>
              ))}
            </ul>
          ) : (
            <Points ordered={section.style === "steps"}>
              {section.points.map((point, index) => (
                <li key={point.id ?? index} className={section.style === "steps" ? "flex flex-col gap-2" : POINT_CELL}>
                  <Heading level={3} size="sm">
                    {point.title}
                  </Heading>
                  {point.text && <Text tone="subtle">{point.text}</Text>}
                </li>
              ))}
            </Points>
          )}
        </section>
      )

    case "preparation":
      return <PreparationCard name={section.name} tagline={section.tagline} points={section.points} />

    default:
      return null
  }
}

/**
 * A preparation or device with its labelled points: a content block, and a
 * procedure's details box (owner, 2026-12-05).
 */
export function PreparationCard({
  name,
  tagline,
  points,
  className,
  "data-testid": testId,
}: {
  name: string | null
  tagline?: string | null
  points?: { id?: string | null; label: string; text: unknown }[] | null
  className?: string
  "data-testid"?: string
}) {
  return (
    <Card as="section" tone="outline" className={clx("flex flex-col gap-4", className)} data-testid={testId}>
      {(name || tagline) && (
        <div>
          {name && (
            <Heading level={2} size="md">
              {name}
            </Heading>
          )}
          {tagline && (
            <Text tone="subtle" className="mt-1 italic">
              {tagline}
            </Text>
          )}
        </div>
      )}
      {points?.length ? (
        <dl className="flex flex-col gap-4">
          {points.map((point, index) => (
            <div key={point.id ?? index}>
              <dt className="text-xs uppercase tracking-widest text-ink-muted">{point.label}</dt>
              <dd className="mt-1">
                <Prose className="text-base leading-7 [&_p]:mt-2 [&_ul]:mt-2">
                  <CmsRichText state={point.text as LexicalState} />
                </Prose>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Card>
  )
}

/**
 * A plain point's cell in the two-column grid (owner, 2026-12-05): room above
 * and below, and hairlines between them, a cross between four. Phones: one
 * column, lines between the points. From 1024px: a line under the first row
 * and one between the columns, not beside a last point alone in its row.
 */
const POINT_CELL = [
  "flex flex-col gap-2 border-line py-8 [&:not(:first-child)]:border-t",
  "small:py-10 small:odd:pr-10 small:even:pl-10 small:[&:nth-child(2)]:border-t-0",
  "small:odd:[&:not(:last-child)]:border-r",
].join(" ")

/** Numbered steps or plain points with headings, two columns from 1024px. */
function Points({ ordered, children }: { ordered: boolean; children: React.ReactNode }) {
  return ordered ? (
    <ol className="flex list-decimal flex-col gap-6 pl-6 marker:text-ink-muted">{children}</ol>
  ) : (
    <ul className="grid small:grid-cols-2">{children}</ul>
  )
}
