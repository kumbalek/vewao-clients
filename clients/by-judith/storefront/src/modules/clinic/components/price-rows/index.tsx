import { ArrowUpRightMini } from "@medusajs/icons"
import { clx } from "@medusajs/ui"

import { priceGroups, priceText, type PriceLink, type ShownPriceRow } from "@lib/util/procedures"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * A price as text, or for a price from the shop a link to its product (#128).
 * Ink with an underline and the arrow: the sage link colour is too faint on
 * the categories' colours in Ceník.
 */
export function PriceValue({ price, link }: { price: string; link: PriceLink | null }) {
  const text = priceText(price)
  if (!link) return <>{text}</>
  return (
    <LocalizedClientLink
      href={link.href}
      className="group text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      data-testid="price-link"
    >
      {text}
      <ArrowUpRightMini
        aria-hidden="true"
        className="ml-0.5 inline-block align-[-0.2em] transition-transform duration-150 group-hover:rotate-45"
      />
      <span className="sr-only">{` – ${link.title} v e-shopu`}</span>
    </LocalizedClientLink>
  )
}

/**
 * A procedure's price rows, in its box and in Ceník (#128): each item with its
 * price, the rows of a group (Ultherapy® Prime Plus) under the group's name.
 * A row without an item is the price of the whole procedure, named `fallback`.
 */
export default function PriceRows({
  rows,
  fallback,
  tinted = false,
  linked = true,
  hiddenFrom = null,
  className,
}: {
  rows: ShownPriceRow[]
  fallback: string
  /** On a category's colour (Ceník), where the line colour would vanish into linen. */
  tinted?: boolean
  /** Prices from the shop link to their product; Ceník has buttons for that instead (owner, 2026-12-05). */
  linked?: boolean
  /**
   * The rows from this one on (counted across groups) are hidden, keeping
   * their place, with the heading of a group whose first row is hidden: a
   * box that shows only the rows that fit (the procedure page, owner 2026-12-05).
   */
  hiddenFrom?: number | null
  className?: string
}) {
  if (!rows.length) return null
  const hidden = (index: number) => hiddenFrom !== null && index >= hiddenFrom
  const groups = priceGroups(rows)
  // Each group's first row, counted across groups.
  const starts = groups.map((_, index) => groups.slice(0, index).reduce((sum, g) => sum + g.rows.length, 0))
  return (
    <div className={clx("flex flex-col gap-6", className)}>
      {groups.map((group, index) => (
        <div key={index}>
          {group.group && (
            <p
              className={clx("pb-1 text-xs uppercase tracking-widest text-ink-muted", hidden(starts[index]) && "invisible")}
              data-testid="price-group"
            >
              {group.group}
            </p>
          )}
          <dl className={clx("divide-y text-sm", tinted ? "divide-ink/10" : "divide-line")}>
            {group.rows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className={clx("flex items-baseline justify-between gap-6 py-3", hidden(starts[index] + rowIndex) && "invisible")}
                data-price-row
              >
                <dt className="text-ink-subtle">{row.item ?? fallback}</dt>
                <dd className="max-w-[50%] shrink-0 text-right text-ink tabular-nums [text-wrap:balance]">
                  <PriceValue price={row.price} link={linked ? row.link : null} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}
