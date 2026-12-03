"use client"

import { clx } from "@medusajs/ui"
import { Fragment, useEffect, useRef, useState } from "react"

import type { GoogleReview } from "content/google-reviews"

const REDUCED = "(prefers-reduced-motion: reduce)"
/** Where each review takes one line (Tailwind's `small`). */
const ONE_LINE = "(min-width: 1024px)"
// The hero's claims' pace (diamond-scene.ts): each word rises into its box
// over 0.72 s and out of it over 0.48 s, 72 ms after the one before...
const WORD_IN_MS = 720
const WORD_OUT_MS = 480
const WORD_STAGGER_MS = 72
// ...so the longest claim, four words, spreads over 216 ms. A review has up
// to 13 pieces: they come closer together to rise within the same 216 ms, so
// a review changes as fast as a claim (owner, 2026-12-03).
const MAX_SPREAD_MS = 3 * WORD_STAGGER_MS
// The next one starts rising this long before the one before has gone, as
// the claims do where they take one line; on two or more lines only once it
// has gone, as there the claims also wait.
const OVERLAP_MS = 400
/** How long a review stays to be read once it is in: a base and a little per word. */
const HOLD_MS = 2400
const HOLD_PER_WORD_MS = 180

/** A review's pieces that rise one after another: its words in Czech quotes, then its author. */
const unitsOf = (review: GoogleReview) => {
  const words = `„${review.text}“`.split(" ")
  return [...words, `— ${review.author}`]
}

/** The delay between a review's pieces, and from its first piece to its last. */
const cascadeOf = (review: GoogleReview) => {
  const gaps = unitsOf(review).length - 1
  const stagger = gaps > 0 ? Math.min(WORD_STAGGER_MS, MAX_SPREAD_MS / gaps) : 0
  return { stagger, spread: stagger * gaps }
}

/**
 * The selected reviews one at a time, switching like the hero's intro claims
 * (owner, 2026-12-02): the words rise in one after another, stay to be read,
 * and rise on out as the next review comes in. The first review stands
 * as the page renders; they change only while the section is on screen.
 * With reduced motion the first review just stays (owner, 2026-12-02: no
 * pause button). Centred under the rating. On phones all reviews are laid in
 * one cell, the others hidden, so the box keeps the height of the longest
 * and a shorter one stands in its middle; from 1024px, where each takes one
 * line, only the review shown, and the one leaving while they overlap.
 * Visual only: the section lists the reviews for screen readers.
 */
export default function ReviewTicker({ reviews }: { reviews: GoogleReview[] }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState(false)
  /** The review still rising out while the next one rises in. */
  const [previous, setPrevious] = useState<number | null>(null)
  // The first review stands as rendered; the following ones rise in.
  const [moved, setMoved] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reduced, setReduced] = useState(false)
  const switching = reviews.length > 1 && !reduced

  useEffect(() => {
    setReduced(window.matchMedia(REDUCED).matches)
    const root = rootRef.current
    if (!root) return
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting)
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const review = reviews[index]
    if (!switching || !review) return
    const { spread } = cascadeOf(review)
    if (leaving) {
      // The next one, a little before this one has gone where they take one line.
      const overlap = window.matchMedia(ONE_LINE).matches ? OVERLAP_MS : 0
      const timer = window.setTimeout(() => {
        setPrevious(overlap ? index : null)
        setIndex((index + 1) % reviews.length)
        setLeaving(false)
        setMoved(true)
      }, WORD_OUT_MS + spread - overlap)
      return () => window.clearTimeout(timer)
    }
    if (!visible) return
    const risen = moved ? WORD_IN_MS + spread : 0
    const timer = window.setTimeout(
      () => setLeaving(true),
      risen + HOLD_MS + HOLD_PER_WORD_MS * unitsOf(review).length
    )
    return () => window.clearTimeout(timer)
  }, [index, leaving, moved, visible, reviews, switching])

  // The one before is gone once the overlap is over.
  useEffect(() => {
    if (previous === null) return
    const timer = window.setTimeout(() => setPrevious(null), OVERLAP_MS)
    return () => window.clearTimeout(timer)
  }, [previous])

  const motionOf = (at: number) => {
    if (at === previous) return "review-word-out"
    if (at !== index) return ""
    return leaving ? "review-word-out" : moved ? "review-word-in" : ""
  }

  return (
    <div
      ref={rootRef}
      className="grid w-full min-w-0 text-center small:w-auto small:max-w-full"
      aria-hidden="true"
    >
      {reviews.map((review, at) => {
        const motion = motionOf(at)
        const { stagger } = cascadeOf(review)
        return (
          <p
            key={at}
            className={clx(
              "col-start-1 row-start-1 self-center text-base leading-relaxed text-ink small:text-lg",
              at !== index && at !== previous && "invisible small:hidden"
            )}
          >
            {unitsOf(review).map((unit, place, units) => {
              const author = place === units.length - 1
              return (
                <Fragment key={place}>
                  {place > 0 && " "}
                  {/* The box the word rises through: room above and below for accents and descenders. */}
                  <span className="-my-[0.2em] inline-block overflow-hidden py-[0.2em] align-top">
                    <span
                      className={clx(
                        "inline-block",
                        motion,
                        author && "text-sm text-ink-subtle small:text-base"
                      )}
                      style={motion ? { animationDelay: `${place * stagger}ms` } : undefined}
                    >
                      {unit}
                    </span>
                  </span>
                </Fragment>
              )
            })}
          </p>
        )
      })}
    </div>
  )
}
