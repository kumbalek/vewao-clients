"use client"

import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useEffect, useId, useRef, useState } from "react"

import { ButtonLink } from "@modules/design-system"

import type { DiamondScene } from "./diamond-scene"
import type { Tint } from "@modules/common/glass/tints"

export type DiamondSlide = {
  key: string
  title: string
  description: string | null
  href: string
  /** The category diamond whose colours the slide gives the facets; none leaves them clear. */
  tint: Tint | null
}

const REDUCED = "(prefers-reduced-motion: reduce)"
/**
 * When the intro last played in this browser. It plays again once that is a
 * day old (owner, 2026-12-04; before, once per browser for good); the rewind
 * button plays it again at any time.
 */
const PLAYED_KEY = "animation_played"
const INTRO_AGAIN_AFTER_MS = 24 * 60 * 60 * 1000
const AUTOPLAY_MS = 6000
/**
 * The titles' size, and so the "byJudith" mark's: 32.4 px, 43.2 px from
 * 1024px (36 and 48 scaled down 10% to fit the larger mark, owner 2026-12-04),
 * smaller where the carousel is too narrow for "Acupuncture" and the mark on
 * one line (about 11.85 of this size wide, so 8.28% of the carousel's width).
 */
const TITLE_SIZE = "text-[length:min(2.025rem,8.28cqw)] small:text-[length:min(2.7rem,8.28cqw)]"

function introPlayed() {
  try {
    // Nothing kept reads as 0 and the old flag ("true", no time) as NaN: both play.
    const playedAt = Number(window.localStorage.getItem(PLAYED_KEY))
    return Number.isFinite(playedAt) && Date.now() - playedAt < INTRO_AGAIN_AFTER_MS
  } catch {
    // Storage blocked: the intro plays on every visit.
    return false
  }
}

function rememberIntro() {
  try {
    window.localStorage.setItem(PLAYED_KEY, String(Date.now()))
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
 * intro plays when this browser has not seen it for a day (or ever), never
 * with reduced motion; afterwards a rewind button beside stop/play plays it
 * again (owner, 2026-12-03), and hides with the carousel while it runs.
 * The carousel appears once the diamond is whole; at once without WebGL, and
 * after a few seconds without JavaScript (CSS fallback). Everything in it is
 * set to the right (owner, 2026-12-03).
 * Slides change on their own (owner, 2026-12-03): the current slide's wide
 * step fills from grey to black over 6 s, and the next slide comes when it is
 * full. Choosing a step or pausing stops it (WCAG 2.2.2); a paused fill stays
 * where it is. A slide changes as the intro's claims do: its title rises out
 * of its box and the next title into it, and the description follows a moment
 * later. The button under them stands still; only its link changes.
 */
export default function DiamondHeroClient({ slides }: { slides: DiamondSlide[] }) {
  const t = useTranslations("diamondHero")
  const tHero = useTranslations("hero")
  const canvasRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const sceneRef = useRef<DiamondScene | null>(null)
  // Whether the diamond is assembling in the intro (or a replay), so only a
  // played intro restarts the day; a visit that skips it leaves the time alone.
  const introRunning = useRef(false)
  const replayButtonRef = useRef<HTMLButtonElement>(null)
  // The replay button had the focus as the carousel hid for a replay: it gets it back.
  const refocusReplay = useRef(false)
  // The slide titles' ids, which name where the button leads.
  const titleId = useId()
  const [drawing, setDrawing] = useState(false)
  // No WebGL: the logo instead of the glass.
  const [failed, setFailed] = useState(false)
  const [assembled, setAssembled] = useState(false)
  // The rewind button: from the first time the diamond is whole, unless motion is reduced.
  const [replayable, setReplayable] = useState(false)
  const [index, setIndex] = useState(0)
  // The slide on its way out while the next one rises in.
  const [leaving, setLeaving] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  // Restarts the step's fill when the intro replays onto the same first slide.
  const [round, setRound] = useState(0)

  // three.js loads after the page, as its own chunk.
  useEffect(() => {
    let disposed = false
    const container = canvasRef.current
    const anchor = anchorRef.current
    const text = textRef.current
    if (!container || !anchor || !text) return
    const reducedMotion = window.matchMedia(REDUCED).matches
    introRunning.current = !reducedMotion && !introPlayed()
    import("./diamond-scene")
      .then(({ createDiamondScene }) =>
        createDiamondScene(container, anchor, {
          svgUrl: "/logo_new.svg",
          forestUrl: "/mossy_forest_256.hdr",
          claims: [t("east"), t("west"), t("goal")],
          text,
          intro: introRunning.current,
          firstTint: slides[0]?.tint ?? null,
          reducedMotion,
          onReady: () => !disposed && setDrawing(true),
          onAssembled: () => {
            if (disposed) return
            setAssembled(true)
            if (reducedMotion) return
            setReplayable(true)
            if (!introRunning.current) return
            introRunning.current = false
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
    if (assembled) sceneRef.current?.setTint(slides[index]?.tint ?? null)
  }, [assembled, index, slides])

  const show = (next: number) => {
    const target = (next + slides.length) % slides.length
    if (target === index) return
    setLeaving(index)
    setIndex(target)
  }

  // The carousel is back after a replay: the focus returns to the replay
  // button, unless the visitor has moved it elsewhere meanwhile.
  useEffect(() => {
    if (!assembled || !refocusReplay.current) return
    refocusReplay.current = false
    const active = document.activeElement
    if (active && active !== document.body && active !== replayButtonRef.current) return
    replayButtonRef.current?.focus({ preventScroll: true })
  }, [assembled])

  if (!slides.length) return null
  const currentSlide = slides[index] ?? slides[0]
  // The whole carousel, the replay button included (owner, 2026-12-05), waits for the diamond.
  const concealed = assembled
    ? "opacity-100 transition-opacity duration-500"
    : drawing
      ? // The intro is running: out of sight and out of the tab order.
        "invisible opacity-0"
      : "animate-[diamond-fallback_500ms_ease-out_3500ms_both] opacity-0"

  // A visitor's choice stops the slides changing on their own.
  const go = (next: number) => {
    setPlaying(false)
    show(next)
  }

  // The intro again; the carousel waits for the diamond, then starts from the first slide.
  const replay = () => {
    refocusReplay.current = document.activeElement === replayButtonRef.current
    setAssembled(false)
    setIndex(0)
    setLeaving(null)
    setRound((current) => current + 1)
    introRunning.current = true
    sceneRef.current?.replay()
  }

  return (
    // On desktop the menu and the hero take 90% of the screen's height (owner,
    // 2026-12-01). --menu is the site header's height above it: the bar below
    // 1280px, the bar with its top line from there.
    <section data-testid="diamond-hero" className="relative overflow-hidden small:[--menu:65px] medium:[--menu:114px]">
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
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-6 py-6 small:grid-cols-2 small:gap-0 small:py-10">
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
          // Room on the right, 1em, 2em side by side with the diamond (owner, 2026-12-03).
          className={clx("flex flex-col gap-6 pr-[1em] small:pr-[2em]", concealed)}
        >
          {/*
            The slides lie on top of each other, their titles in one row and
            their descriptions in the next, each row as tall as its tallest, so
            the button and the controls under them stay put. The title and the
            description each move in a box of their own that cuts off what
            leaves it (with a little room around them). Beside the titles, on
            the right, the "byJudith" mark stands still (owner, 2026-12-03);
            the titles are set to the right, so the gap to it never changes.
          */}
          <div
            aria-live={playing ? "off" : "polite"}
            className="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto] gap-y-4 [container-type:inline-size]"
          >
            {slides.map((slide, slideIndex) => {
              const motion =
                slideIndex === index
                  ? // Rises in once the diamond is whole, and as the next slide.
                    assembled && "diamond-slide-in"
                  : slideIndex === leaving && "diamond-slide-out"
              return (
                <div
                  key={slide.key}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={t("slideOf", { index: slideIndex + 1, total: slides.length })}
                  aria-hidden={slideIndex !== index || undefined}
                  inert={slideIndex !== index}
                  data-testid="diamond-slide"
                  className={clx(
                    "col-span-2 col-start-1 row-span-2 row-start-1 grid grid-cols-subgrid grid-rows-subgrid",
                    slideIndex !== index && slideIndex !== leaving && "invisible"
                  )}
                >
                  <div className="col-start-1 row-start-1 -m-2 overflow-hidden p-2">
                    {/* A short title sits on its content, however tall the row. */}
                    <div className={clx("flex h-full flex-col justify-end", motion)}>
                      <h2 id={`${titleId}-${slideIndex}`} className={clx("text-right leading-tight text-ink", TITLE_SIZE)}>
                        {slide.title}
                      </h2>
                    </div>
                  </div>
                  <div className="col-span-2 col-start-1 row-start-2 -m-2 overflow-hidden p-2">
                    <div className={clx("h-full [--diamond-stagger:120ms]", motion)}>
                      {slide.description && <p className="ml-auto max-w-md text-right text-lg text-ink-subtle">{slide.description}</p>}
                    </div>
                  </div>
                </div>
              )
            })}
            {/*
              The mark is 1.18em tall, the owner's ratio to the title
              (2026-12-04). Its baseline (the foot of its d, 75.5 of 93.76
              units) is then 0.23em above its foot. It stands in a line of
              text like the title's, same font size and line height, on that
              line's baseline: the browser rounds the font's ascent and
              descent alike in both lines, so the baselines meet at every size
              (a margin in em missed by up to 2px).
            */}
            <div className={clx("col-start-2 row-start-1 ml-[0.25em] self-end", TITLE_SIZE)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/byJudith.svg"
                alt=""
                width={423}
                height={94}
                className="inline h-[1.18em] w-auto align-[-0.23em]"
                data-testid="diamond-signature"
              />
            </div>
          </div>

          {/*
            One button for every slide, standing still (owner, 2026-12-03):
            only where it leads follows the slide. The current title tells
            screen readers where "Zobrazit více" goes.
          */}
          <div className="flex justify-end">
            <ButtonLink href={currentSlide.href} size="lg" aria-describedby={`${titleId}-${index}`} data-testid="diamond-cta">
              {t("show")}
            </ButtonLink>
          </div>

          <div className="flex items-center justify-end gap-3">
            <ul className="flex items-center gap-1">
              {slides.map((slide, slideIndex) => {
                const active = slideIndex === index
                return (
                  <li key={slide.key}>
                    <button
                      type="button"
                      onClick={() => go(slideIndex)}
                      aria-label={slide.title}
                      aria-current={active ? "true" : undefined}
                      className="group flex h-6 min-w-6 items-center justify-center rounded-full px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      <span
                        className={clx(
                          "relative block h-1.5 overflow-hidden rounded-full transition-all duration-300",
                          active ? "w-8 bg-ink/30" : "w-1.5 bg-ink/30 group-hover:bg-ink/60"
                        )}
                      >
                        {active &&
                          (slides.length > 1 ? (
                            // The time to the next slide; its end brings the next one.
                            <span
                              key={round}
                              data-testid="diamond-progress"
                              className="diamond-progress absolute inset-0 rounded-full bg-ink"
                              style={{
                                animationDuration: `${AUTOPLAY_MS}ms`,
                                animationPlayState: assembled && playing ? "running" : "paused",
                              }}
                              onAnimationEnd={() => show(index + 1)}
                            />
                          ) : (
                            <span className="absolute inset-0 bg-ink" />
                          ))}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <ControlButton label={playing ? t("pause") : t("play")} onClick={() => setPlaying((current) => !current)}>
              {playing ? <path d="M5.5 3v10M10.5 3v10" /> : <path d="M5 3v10l8-5z" />}
            </ControlButton>
            {/*
              Beside stop/play (owner, 2026-12-04), and like them hidden while
              the intro replays (owner, 2026-12-05).
            */}
            {replayable && (
              <div data-testid="diamond-replay">
                <ControlButton ref={replayButtonRef} label={t("replay")} onClick={replay}>
                  {/* A round arrow, as on a refresh button (owner, 2026-12-01). */}
                  <path d="M14 8a6 6 0 1 1-6-6c1.68 0 3.29.67 4.49 1.83L14 5.33" />
                  <path d="M14 2v3.33h-3.33" />
                </ControlButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function ControlButton({
  ref,
  label,
  onClick,
  children,
}: {
  ref?: React.Ref<HTMLButtonElement>
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      ref={ref}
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
