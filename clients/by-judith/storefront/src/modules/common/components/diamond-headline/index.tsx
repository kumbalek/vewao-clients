"use client"

import { clx } from "@medusajs/ui"
import { useEffect, useRef } from "react"

import type { DiamondHeadlineScene } from "./diamond-headline-scene"

const REDUCED = "(prefers-reduced-motion: reduce)"

/**
 * A main headline with three random pieces of the diamond floating around
 * it, like the hero's intro claims (owner, 2026-12-02): the hero's glass,
 * drifting slowly (still with reduced motion), catching the text's edges.
 * The heading stays a real h1/h2/h3 with its text visible to the page, for
 * search engines and screen readers; the canvas only lies over it, painting
 * the same text where the page lays it out. `className` sets the type: the
 * room around the text, for the pieces, is in em of it.
 */
export default function DiamondHeadline({
  children,
  as: Tag = "h2",
  className,
}: {
  children: string
  as?: "h1" | "h2" | "h3"
  className?: string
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
        createDiamondHeadlineScene(host, heading, { reducedMotion })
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
  }, [children])

  return (
    // Centred, with room around the text for the pieces: 1em at the sides,
    // 0.75em above and below.
    <div
      ref={hostRef}
      className={clx(
        "relative mx-auto block w-fit max-w-full px-[1em] py-[0.75em] text-center",
        className
      )}
      data-testid="diamond-headline"
    >
      <Tag ref={headingRef}>{children}</Tag>
    </div>
  )
}
