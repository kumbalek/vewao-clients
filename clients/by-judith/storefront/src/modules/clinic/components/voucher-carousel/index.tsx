"use client"

import { clx } from "@medusajs/ui"
import { Children, useRef, useState } from "react"

import { ChevronIcon } from "@modules/design-system/components/icons"

const REDUCED = "(prefers-reduced-motion: reduce)"

/**
 * The vouchers of a procedure one at a time (owner, 2026-12-05): a row that
 * snaps to each card, swiped on phones, with dots under it and arrows beside
 * them. A voucher's add-to-cart reached by keyboard scrolls it into view.
 */
export default function VoucherCarousel({
  label,
  slideLabels,
  labels,
  children,
}: {
  /** The carousel's name, e.g. Zakoupit poukaz. */
  label: string
  /** Each slide's name, e.g. Poukaz 1 z 2: also its dot's. */
  slideLabels: string[]
  labels: { previous: string; next: string }
  children: React.ReactNode
}) {
  const slides = Children.toArray(children)
  const trackRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)

  const go = (to: number) => {
    const track = trackRef.current
    if (!track) return
    const reduced = window.matchMedia(REDUCED).matches
    track.scrollTo({ left: to * track.clientWidth, behavior: reduced ? "auto" : "smooth" })
  }
  const onScroll = () => {
    const track = trackRef.current
    if (track) setIndex(Math.round(track.scrollLeft / track.clientWidth))
  }

  const arrow = "flex size-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:opacity-40 disabled:hover:bg-white"

  return (
    <div aria-roledescription="carousel" aria-label={label} data-testid="voucher-carousel">
      {/* py-1 / px-1: room for the cards' focus outlines inside the scrolling row. */}
      <ul ref={trackRef} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-1">
        {slides.map((slide, slideIndex) => (
          <li
            key={slideIndex}
            role="group"
            aria-roledescription="slide"
            aria-label={slideLabels[slideIndex]}
            className="w-full shrink-0 snap-start px-1"
          >
            {slide}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="-ml-2 flex">
          {slides.map((_, slideIndex) => (
            // A 24px target around an 8px dot (WCAG 2.5.8).
            <button
              key={slideIndex}
              type="button"
              onClick={() => go(slideIndex)}
              aria-label={slideLabels[slideIndex]}
              aria-current={slideIndex === index || undefined}
              className="group flex size-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
              data-testid="voucher-dot"
            >
              <span className={clx("size-2 rounded-full transition-colors", slideIndex === index ? "bg-ink" : "bg-ink/20 group-hover:bg-ink/40")} />
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={labels.previous} className={arrow}>
            <ChevronIcon className="rotate-90" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index >= slides.length - 1}
            aria-label={labels.next}
            className={arrow}
          >
            <ChevronIcon className="-rotate-90" />
          </button>
        </div>
      </div>
    </div>
  )
}
