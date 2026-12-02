"use client"

import { clx } from "@medusajs/ui"
import { Fragment, useEffect, useRef, useState } from "react"

import type { GoogleReview } from "content/google-reviews"

const REDUCED = "(prefers-reduced-motion: reduce)"
// The hero's claims' pace (diamond-scene.ts): each word rises into its box
// over 0.72 s and out of it over 0.48 s, 72 ms after the one before.
const WORD_IN_MS = 720
const WORD_OUT_MS = 480
const WORD_STAGGER_MS = 72
/** How long a review stays to be read once it is in: a base and a little per word. */
const HOLD_MS = 2400
const HOLD_PER_WORD_MS = 180

/** A review's pieces that rise one after another: its words in Czech quotes, then its author. */
const unitsOf = (review: GoogleReview) => {
  const words = `„${review.text}“`.split(" ")
  return [...words, `— ${review.author}`]
}

/**
 * The selected reviews one at a time, switching like the hero's intro claims
 * (owner, 2026-12-02): the words rise in one after another, stay to be read,
 * and rise on out before the next review comes in. The first review stands
 * as the page renders; they change only while the section is on screen.
 * With reduced motion the first review just stays (owner, 2026-12-02: no
 * pause button). Centred under the rating. On phones all reviews are laid in
 * one cell, the others hidden, so the box keeps the height of the longest
 * and a shorter one stands in its middle; from 1024px, where each takes one
 * line, only the review shown. Visual only: the section lists the reviews
 * for screen readers.
 */
export default function ReviewTicker({ reviews }: { reviews: GoogleReview[] }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState(false)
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
    const units = unitsOf(review).length
    const spread = (units - 1) * WORD_STAGGER_MS
    if (leaving) {
      // Once it has gone, the next one.
      const timer = window.setTimeout(() => {
        setIndex((current) => (current + 1) % reviews.length)
        setLeaving(false)
        setMoved(true)
      }, WORD_OUT_MS + spread)
      return () => window.clearTimeout(timer)
    }
    if (!visible) return
    const risen = moved ? WORD_IN_MS + spread : 0
    const timer = window.setTimeout(
      () => setLeaving(true),
      risen + HOLD_MS + HOLD_PER_WORD_MS * units
    )
    return () => window.clearTimeout(timer)
  }, [index, leaving, moved, visible, reviews, switching])

  const motion = leaving ? "review-word-out" : moved ? "review-word-in" : ""

  return (
    <div
      ref={rootRef}
      className="grid w-full min-w-0 text-center small:w-auto small:max-w-full"
      aria-hidden="true"
    >
      {reviews.map((review, at) => (
        <p
          key={at}
          className={clx(
            "col-start-1 row-start-1 self-center text-base leading-relaxed text-ink small:text-lg",
            at !== index && "invisible small:hidden"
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
                      at === index && motion,
                      author && "text-sm text-ink-subtle small:text-base"
                    )}
                    style={
                      at === index && motion
                        ? { animationDelay: `${place * WORD_STAGGER_MS}ms` }
                        : undefined
                    }
                  >
                    {unit}
                  </span>
                </span>
              </Fragment>
            )
          })}
        </p>
      ))}
    </div>
  )
}
