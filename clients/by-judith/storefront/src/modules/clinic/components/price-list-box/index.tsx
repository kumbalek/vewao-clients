"use client"

import { clx } from "@medusajs/ui"
import { useLayoutEffect, useRef, useState } from "react"

import type { ShownPriceRow } from "@lib/util/procedures"
import Modal from "@modules/common/components/modal"
import PriceRows, { PriceValue } from "@modules/clinic/components/price-rows"
import { Button, Card, Heading } from "@modules/design-system"

/**
 * A procedure's price box (owner, 2026-12-05): its short price and duration,
 * and its price list, prices without links. Its parent may set its height
 * (`h-full`), beside the vouchers' box: then the rows that do not fit are
 * hidden, whole, and "Celý ceník" opens the full list in a dialog. The short
 * price ("od …") shows without a price list, or when the list is cut.
 */
export default function PriceListBox({
  price,
  duration,
  rows,
  name,
  labels,
  className,
}: {
  /** The short price, e.g. od 6.000 Kč. */
  price: string | null
  duration: string | null
  rows: ShownPriceRow[]
  /** The procedure's name: the row priced as a whole, and the dialog's title. */
  name: string
  labels: { price: string; duration: string; priceList: string; fullPriceList: string }
  className?: string
}) {
  const listRef = useRef<HTMLDivElement>(null)
  // The first row that does not fit; null while all do.
  const [hiddenFrom, setHiddenFrom] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  // Showing the short price only takes room from the list, so a cut list stays cut.
  const facts = [
    { label: labels.price, value: rows.length && hiddenFrom === null ? null : price },
    { label: labels.duration, value: duration },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value))

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    // Hidden rows keep their place, so measuring again finds the same rows.
    const measure = () => {
      const limit = list.clientHeight + 1
      const rowEls = Array.from(list.querySelectorAll<HTMLElement>("[data-price-row]"))
      const first = rowEls.findIndex((row) => row.offsetTop + row.offsetHeight > limit)
      setHiddenFrom(first === -1 ? null : first)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [rows])

  return (
    <Card tone="outline" className={clx("flex flex-col overflow-hidden", className)} data-testid="procedure-box">
      {facts.length > 0 && (
        <dl className={clx("flex shrink-0 flex-wrap gap-x-10 gap-y-4", rows.length > 0 && "mb-8")}>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-xs uppercase tracking-widest text-ink-muted">{fact.label}</dt>
              <dd className="mt-1 text-xl text-ink">
                <PriceValue price={fact.value} link={null} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {rows.length > 0 && (
        <>
          {/* No row fits: no heading over an empty list; invisible, so the room it takes stays the same. */}
          <Heading level={2} size="sm" className={clx("shrink-0", hiddenFrom === 0 && "invisible")}>
            {labels.priceList}
          </Heading>
          {/* relative: the rows' offsets are measured from here. */}
          <div ref={listRef} className="relative mt-2 min-h-0 flex-auto overflow-hidden" data-testid="price-list">
            <PriceRows rows={rows} fallback={name} linked={false} hiddenFrom={hiddenFrom} />
          </div>
          {hiddenFrom !== null && (
            <div className="shrink-0 pt-4">
              <Button
                variant="secondary"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                data-testid="full-price-list-button"
              >
                {labels.fullPriceList}
              </Button>
            </div>
          )}
          <Modal isOpen={open} close={() => setOpen(false)} size="medium" data-testid="full-price-list">
            <Modal.Title>
              {labels.priceList} – {name}
            </Modal.Title>
            <div className="mt-4 min-h-0 overflow-y-auto px-1">
              <PriceRows rows={rows} fallback={name} linked={false} />
            </div>
          </Modal>
        </>
      )}
    </Card>
  )
}
