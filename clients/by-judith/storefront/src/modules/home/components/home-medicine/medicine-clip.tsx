"use client"

import { clx } from "@medusajs/ui"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

const REDUCED = "(prefers-reduced-motion: reduce)"
/** The clip starts playing as it starts fading in, over this long (owner, 2026-12-02). */
const FADE_MS = 450
/**
 * The band in the middle of the screen the clip has to reach: its top edge
 * crossing 55 % of the viewport's height starts it.
 */
const CENTRE_BAND = "-45% 0px -45% 0px"

/**
 * Feathers the square into the section, so its edges are never seen: the
 * sides and top a little, the bottom (her shoulders) more.
 */
const FEATHER = {
  maskImage:
    "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 72%, transparent)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 72%, transparent)",
  WebkitMaskComposite: "source-in",
} as const

const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const prefersReduced = () => window.matchMedia(REDUCED).matches

/**
 * One of the doctor's square clips (#106). Hidden until it reaches the middle
 * of the screen, then it fades in and plays once; she ends turned toward the
 * procedures beside her and stays so. Once it is off screen again it is reset
 * and plays again next time. With reduced motion, the last frame as a still.
 * Decorative: the procedures beside it carry the content.
 */
export default function MedicineClip({ name, className }: { name: string; className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduced = useSyncExternalStore(subscribeReduced, prefersReduced, () => false)
  const [shown, setShown] = useState(false)
  const src = `/assets/home/medicine/${name}`

  useEffect(() => {
    if (reduced) return
    const frame = frameRef.current
    const video = videoRef.current
    if (!frame || !video) return
    // React does not render `muted` as an attribute; autoplay needs it.
    video.muted = true

    const centre = new IntersectionObserver(
      ([entry]) => {
        // Playing or played: it waits for the reset below.
        if (!entry.isIntersecting || !video.paused || video.currentTime > 0) return
        setShown(true)
        video.play().catch(() => {
          // Playback refused (e.g. data saver): she stays on the first frame.
        })
      },
      { rootMargin: CENTRE_BAND }
    )
    const away = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return
      video.pause()
      video.currentTime = 0
      setShown(false)
    })
    centre.observe(frame)
    away.observe(frame)
    return () => {
      centre.disconnect()
      away.disconnect()
    }
  }, [reduced])

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className={clx("relative aspect-square", className)}
      data-testid="medicine-clip"
      data-shown={reduced || shown ? "" : undefined}
      style={FEATHER}
    >
      {reduced ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${src}-end.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <video
          ref={videoRef}
          src={`${src}.mp4`}
          poster={`${src}-start.jpg`}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          className={clx(
            "absolute inset-0 h-full w-full object-cover transition-opacity ease-out",
            shown ? "opacity-100" : "opacity-0"
          )}
          style={{ transitionDuration: `${FADE_MS}ms` }}
        />
      )}
    </div>
  )
}
