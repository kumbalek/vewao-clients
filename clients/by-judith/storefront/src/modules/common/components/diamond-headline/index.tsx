"use client"

import { clx } from "@medusajs/ui"
import { useEffect, useRef } from "react"

import type { Tint } from "@modules/common/glass/tints"

import type { DiamondHeadlineScene } from "./diamond-headline-scene"

const REDUCED = "(prefers-reduced-motion: reduce)"

/**
 * A main headline with random pieces of the diamond floating around it
 * (three unless `pieces` says otherwise), like the hero's intro claims
 * (owner, 2026-12-02): the hero's glass, drifting slowly (still with reduced
 * motion), catching the text's edges.
 * The heading stays a real h1/h2/h3 with its text visible to the page, for
 * search engines and screen readers; the canvas only lies over it, painting
 * the same text where the page lays it out. `className` sets the type: the
 * room around the text, for the pieces, is in em of it. `tint` colours the
 * pieces as the hero's slides colour the diamond; without it they are clear.
 */
export default function DiamondHeadline({
  children,
  as: Tag = "h2",
  className,
  tint = null,
  pieces,
}: {
  children: string
  as?: "h1" | "h2" | "h3"
  className?: string
  tint?: Tint | null
  /** How many pieces: three if left out, at most six (owner, 2026-12-05: six on the procedure pages). */
  pieces?: number
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const host = hostRef.current
    const heading = headingRef.current
    if (!host || !heading) return
    let disposed = false
    let scene: DiamondHeadlineScene | null = null
    const reducedMotion = window.matchMedia(REDUCED).matches
    import("./diamond-headline-scene")
      .then(({ createDiamondHeadlineScene }) =>
        createDiamondHeadlineScene(host, heading, { reducedMotion, tint, pieces })
      )
      .then((created) => {
        if (disposed) created.dispose()
        else scene = created
      })
      // Without WebGL the heading stays as it is.
      .catch(() => undefined)
    return () => {
      disposed = true
      scene?.dispose()
    }
  }, [children, tint, pieces])

  return (
    // Centred, with room around the text for the pieces, which keep clear of
    // the letters: 1.4em above and below, 1.6em at the sides from 1024px
    // (a piece too large for it is made smaller). On phones the text keeps
    // the width and the side pieces go above and below.
    <div
      ref={hostRef}
      className={clx(
        "relative mx-auto block w-fit max-w-full px-[0.5em] py-[1.4em] text-center small:px-[1.6em]",
        className
      )}
      data-testid="diamond-headline"
      data-tint={tint ?? undefined}
    >
      <Tag ref={headingRef}>{children}</Tag>
    </div>
  )
}
