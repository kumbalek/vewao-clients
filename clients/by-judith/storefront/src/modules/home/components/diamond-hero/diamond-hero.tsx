"use client"

import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"

import { ButtonLink } from "@modules/design-system"

import type { DiamondScene } from "./diamond-scene"
import type { Region } from "./regions"

export type DiamondSlide = {
  key: string
  title: string
  description: string | null
  href: string
  /** The button's label; "Zobrazit nabídku" without one. */
  cta: string | null
  /** The section of the diamond the slide raises, or none. */
  highlight: Region | null
}

const REDUCED = "(prefers-reduced-motion: reduce)"
/** The intro plays once per browser (owner, 2026-12-01); the rewind button plays it again. */
const PLAYED_KEY = "animation_played"
const AUTOPLAY_MS = 6000

function introPlayed() {
  try {
    return window.localStorage.getItem(PLAYED_KEY) === "true"
  } catch {
    // Storage blocked: the intro plays on every visit.
    return false
  }
}

function rememberIntro() {
  try {
    window.localStorage.setItem(PLAYED_KEY, "true")
  } catch {
    // Not kept: it plays again next time.
  }
}

/**
 * The diamond and the carousel beside it (below it on phones). The WebGL
 * canvas covers the whole hero: the facets fly in and scatter across it while
 * three big claims rise in one after another (owner, 2026-12-01), then lock
 * into the diamond on the anchor, the left column, which shows a small loader
 * until WebGL draws its first frame (the logo SVG only without WebGL). The
 * intro plays on the first visit only, never with reduced motion; afterwards
 * a rewind button in the hero's bottom right plays it again. The carousel
 * appears once the diamond is whole; at once without WebGL, and after a few
 * seconds without JavaScript (CSS fallback).
 * Slides change on their own every 6 s until the visitor uses the controls or
 * pauses them (WCAG 2.2.2).
 */
export default function DiamondHeroClient({ slides }: { slides: DiamondSlide[] }) {
  const t = useTranslations("diamondHero")
  const tHero = useTranslations("hero")
  const canvasRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const sceneRef = useRef<DiamondScene | null>(null)
  const [drawing, setDrawing] = useState(false)
  // No WebGL: the logo instead of the glass.
  const [failed, setFailed] = useState(false)
  const [assembled, setAssembled] = useState(false)
  // The rewind button: from the first time the diamond is whole, unless motion is reduced.
  const [replayable, setReplayable] = useState(false)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)

  // three.js loads after the page, as its own chunk.
  useEffect(() => {
    let disposed = false
    const container = canvasRef.current
    const anchor = anchorRef.current
    const text = textRef.current
    if (!container || !anchor || !text) return
    const reducedMotion = window.matchMedia(REDUCED).matches
    import("./diamond-scene")
      .then(({ createDiamondScene }) =>
        createDiamondScene(container, anchor, {
          svgUrl: "/logo_new.svg",
          forestUrl: "/mossy_forest_256.hdr",
          claims: [t("east"), t("west"), t("goal")],
          text,
          intro: !introPlayed(),
          reducedMotion,
          onReady: () => !disposed && setDrawing(true),
          onAssembled: () => {
            if (disposed) return
            setAssembled(true)
            if (reducedMotion) return
            setReplayable(true)
            rememberIntro()
          },
        })
      )
      .then((scene) => {
        if (disposed) scene.dispose()
        else sceneRef.current = scene
      })
      // No WebGL: the static logo and the carousel at once.
      .catch(() => {
        if (disposed) return
        setFailed(true)
        setAssembled(true)
      })
    return () => {
      disposed = true
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
    // The claims are read once, as the intro starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (assembled) sceneRef.current?.setHighlight(slides[index]?.highlight ?? null)
  }, [assembled, index, slides])

  useEffect(() => {
    if (!assembled || !playing || slides.length < 2) return
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % slides.length), AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [assembled, playing, index, slides.length])

  if (!slides.length) return null

  // A visitor's choice stops the slides changing on their own.
  const go = (next: number) => {
    setPlaying(false)
    setIndex((next + slides.length) % slides.length)
  }

  // The intro again; the carousel waits for the diamond, then starts from the first slide.
  const replay = () => {
    setAssembled(false)
    setIndex(0)
    sceneRef.current?.replay()
  }

  return (
    // On desktop the menu and the hero take 90% of the screen's height (owner,
    // 2026-12-01). --menu is the site header's height above it: the bar and
    // the booking button under it below 1280px, the bar with its top line from there.
    <section data-testid="diamond-hero" className="relative overflow-hidden small:[--menu:129px] medium:[--menu:114px]">
      <h1 className="sr-only">{tHero("claim")}</h1>
      {/* The canvas, over the whole hero and under its content; it fades in. */}
      <div
        ref={canvasRef}
        className={clx(
          "pointer-events-none absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
          drawing ? "opacity-100" : "opacity-0"
        )}
        data-testid="diamond-stage"
      />
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-6 py-6 small:grid-cols-2 small:gap-12 small:py-10">
        {/*
          Where the diamond comes to rest, with nothing behind it (owner,
          2026-12-01). On desktop it sets the hero's height: 90% of the screen
          less the menu and the hero's padding (py-10).
        */}
        <div
          ref={anchorRef}
          className="relative h-[36svh] min-h-[240px] small:h-[calc(90svh_-_var(--menu)_-_5rem)] small:min-h-[420px]"
          data-testid="diamond-anchor"
        >
          {/* The claims' font and colour: WebGL sets them as this element's style says. */}
          <span ref={textRef} aria-hidden="true" className="hidden text-ink" />
          {failed ? (
            // Without WebGL, the logo stands in for the glass.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/logo_new.svg"
              alt=""
              className="absolute left-1/2 top-1/2 h-[74%] w-auto -translate-x-1/2 -translate-y-1/2 animate-[diamond-in_500ms_ease-out] motion-reduce:animate-none"
            />
          ) : (
            !drawing && (
              // While the glass starts, a small loader (owner, 2026-12-01: not
              // the colourful logo); after a moment only, so a quick start shows none.
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -ml-3 -mt-3 h-6 w-6 animate-[diamond-fallback_300ms_ease-out_400ms_both] opacity-0"
                data-testid="diamond-loader"
              >
                <span className="block h-full w-full animate-spin rounded-full border-2 border-ink/15 border-t-ink/60" />
              </span>
            )
          )}
        </div>

        <div
          aria-roledescription="carousel"
          aria-label={t("label")}
          data-testid="diamond-carousel"
          className={clx(
            "flex flex-col gap-6",
            assembled
              ? "opacity-100 transition-opacity duration-500"
              : drawing
                ? // The intro is running: out of sight and out of the tab order.
                  "invisible opacity-0"
                : "animate-[diamond-fallback_500ms_ease-out_3500ms_both] opacity-0"
          )}
        >
          <div aria-live={playing ? "off" : "polite"}>
            {slides.map((slide, slideIndex) => (
              <div
                key={slide.key}
                role="group"
                aria-roledescription="slide"
                aria-label={t("slideOf", { index: slideIndex + 1, total: slides.length })}
                hidden={slideIndex !== index}
                data-testid="diamond-slide"
                // `flex` would override the hidden attribute, so only the shown slide gets it.
                className={clx(
                  "animate-[diamond-in_500ms_ease-out] flex-col gap-4 motion-reduce:animate-none",
                  slideIndex === index ? "flex" : "hidden"
                )}
              >
                <p className="text-xs uppercase tracking-[0.2em] text-ink-muted">
                  {String(slideIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                </p>
                <h2 className="text-4xl leading-tight text-ink small:text-5xl">{slide.title}</h2>
                {slide.description && <p className="max-w-md text-lg text-ink-subtle">{slide.description}</p>}
                <div className="pt-2">
                  <ButtonLink href={slide.href} size="lg">
                    {slide.cta ?? t("show")}
                  </ButtonLink>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <ControlButton label={t("previous")} onClick={() => go(index - 1)}>
              <path d="M10 3 5 8l5 5" />
            </ControlButton>
            <ul className="flex items-center gap-1">
              {slides.map((slide, slideIndex) => (
                <li key={slide.key}>
                  <button
                    type="button"
                    onClick={() => go(slideIndex)}
                    aria-label={slide.title}
                    aria-current={slideIndex === index ? "true" : undefined}
                    className="group flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <span
                      className={clx(
                        "block h-1.5 rounded-full transition-all duration-300",
                        slideIndex === index ? "w-5 bg-ink" : "w-1.5 bg-ink/30 group-hover:bg-ink/60"
                      )}
                    />
                  </button>
                </li>
              ))}
            </ul>
            <ControlButton label={t("next")} onClick={() => go(index + 1)}>
              <path d="m6 3 5 5-5 5" />
            </ControlButton>
            <ControlButton label={playing ? t("pause") : t("play")} onClick={() => setPlaying((current) => !current)}>
              {playing ? <path d="M5.5 3v10M10.5 3v10" /> : <path d="M5 3v10l8-5z" />}
            </ControlButton>
          </div>
        </div>
      </div>
      {/* Stays once shown, also while the intro replays, so the focus is not lost. */}
      {replayable && (
        <div className="absolute bottom-4 right-4 animate-[diamond-in_500ms_ease-out] small:bottom-6 small:right-6" data-testid="diamond-replay">
          <ControlButton label={t("replay")} onClick={replay}>
            {/* A round arrow, as on a refresh button (owner, 2026-12-01). */}
            <path d="M14 8a6 6 0 1 1-6-6c1.68 0 3.29.67 4.49 1.83L14 5.33" />
            <path d="M14 2v3.33h-3.33" />
          </ControlButton>
        </div>
      )}
    </section>
  )
}

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  )
}
