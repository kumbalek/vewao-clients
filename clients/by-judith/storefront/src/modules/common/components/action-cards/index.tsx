"use client"

import { clx } from "@medusajs/ui"
import Image from "next/image"
import React, {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import { Badge, ButtonLink, Heading } from "@modules/design-system"
import { GiftIcon } from "@modules/design-system/components/icons"

/** An offer of an action: its name, and either its terms in a sentence or a description with its prices. */
export type ActionOffer = {
  name: string
  text?: string
  /** A short badge after the name, e.g. "sleva 50 %". */
  tag?: string
  /** What the price is for, e.g. "1 ml Neuvia HA". */
  detail?: string
  was?: string
  now?: string
}

/** The card beside the text: an image, or a short muted video. */
export type ActionMedia =
  | { kind: "image"; src: string; alt: string }
  | {
      kind: "video"
      src: string
      /** What it shows, for screen readers. */
      label: string
      /** Shown until the video plays, and instead of it where it does not start by itself. */
      poster?: string
    }

export type ActionCard = {
  key: string
  /** A badge on the text card's top left, e.g. "Vánoční akce" with a gift. */
  badge?: { label: string; icon?: "gift" }
  /** The line above the title, e.g. "Clinic by JuditH". */
  brand?: string
  title: string
  lead: string[]
  offersTitle?: string
  offers: ActionOffer[]
  note?: string
  /** A shop path without the country code, or an https:// address. */
  href: string
  cta: string
  media: ActionMedia | null
}

/** The texts of the section itself: its name for screen readers, and the video button's. */
export type ActionCardsLabels = {
  section: string
  pauseVideo: string
  playVideo: string
}

type Variables = React.CSSProperties & Record<`--${string}`, number | string>

/** How far below the one before each card sticks: phones (text and media apart), and pairs from 1024px. */
const PHONE_STEP = 12
const PAIR_STEP = 25
/** On phones, how far a text card lies over its media card's bottom until the media card sticks. */
const PHONE_OVERLAP = 32

const REDUCED = "(prefers-reduced-motion: reduce)"
const DESKTOP = "(min-width: 1024px)"
/** The text cards' colours in turn, all from the brand's palette, all carrying ink text. */
const TONES = ["bg-sand", "bg-greige", "bg-cream", "bg-sage"]
/**
 * Each stacked card ends this much smaller per card above it, the first ones
 * the most, but never by more than MAX_SHRINK: on phones twice as many cards
 * stack (text and media apart).
 */
const SHRINK = 0.05
const MAX_SHRINK = 0.2
/** An image starts this much larger as its card comes up and settles to its size as the card sticks; videos do not. */
const IMAGE_ZOOM = 2
/**
 * How much a text card leaves out to fit its height, in steps: 1 the priced
 * offers' descriptions, 2 also the lead after its first paragraph, 3 also the
 * offers' heading and the note, 4 also the rest of the lead (title, offers
 * and the button always stay). On a tall screen it shows everything.
 */
const MOST_LEFT_OUT = 4
/** The longest the stack stays hidden while it settles (fonts, images on screen). */
const REVEAL_WAIT = 1500

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)
const present = <T,>(element: T | null): element is T => element !== null

/**
 * Actions as cards that stack as the page scrolls (owner, 2026-12-01, after
 * Olivier Larose's "cards parallax"), all content by props. Each action is a
 * text card and a media card (an image or a video):
 * - from 1024px a pair, the media card on the right over the text card by
 *   5em; the pair sticks near the top of the screen a little lower than the
 *   one before, 16em after it (owner, 2026-12-02);
 * - on phones two cards of the same size, the media first (owner,
 *   2026-12-03: the video covered the button): the text card follows it,
 *   over its bottom by PHONE_OVERLAP, goes on over it once the media card
 *   sticks, and sticks a little lower; the next action follows 16em after it.
 * The cards underneath shrink as the next ones slide over them (from 1024px
 * with the whole stack's progress; on phones as the next card covers more
 * than PHONE_OVERLAP, so the overlap stays the same until the media card
 * sticks), and an image settles from a zoom as its card comes up. Transforms
 * only, written straight to the elements on scroll; with reduced motion the
 * cards just stack and videos do not start by themselves. A text card leaves
 * out what does not fit (MOST_LEFT_OUT).
 *
 * The server's HTML has neither the shrink nor what a card leaves out, so on a
 * reload in the middle of the stack the cards jumped into place (owner,
 * 2026-12-02). The stack stays hidden until it has settled (the fonts loaded,
 * the texts fitted with them, the transforms written, the images on screen
 * loaded, at most REVEAL_WAIT) and then fades in.
 */
export default function ActionCards({
  cards,
  labels,
  className,
}: {
  cards: ActionCard[]
  labels: ActionCardsLabels
  /** The section's place on its page, e.g. its margin. */
  className?: string
}) {
  const headingId = useId()
  const stackRef = useRef<HTMLUListElement>(null)
  // From 1024px each pair stacks: its slot, and the pair it shrinks.
  const pairSlotRefs = useRef<(HTMLLIElement | null)[]>([])
  const pairRefs = useRef<(HTMLElement | null)[]>([])
  // On phones each card stacks on its own: its slot, and the card it shrinks.
  const textCardRefs = useRef<(HTMLDivElement | null)[]>([])
  const mediaSlotRefs = useRef<(HTMLDivElement | null)[]>([])
  const mediaCardRefs = useRef<(HTMLDivElement | null)[]>([])
  const textRefs = useRef<(HTMLDivElement | null)[]>([])
  const zoomRefs = useRef<(HTMLDivElement | null)[]>([])
  const [leftOut, setLeftOut] = useState<number[]>(() => cards.map(() => 0))
  const [fontsLoaded, setFontsLoaded] = useState(false)
  // The texts fit with the loaded fonts.
  const [fitted, setFitted] = useState(false)
  const [shown, setShown] = useState(false)

  // A text card that runs over leaves out one step more, until it fits;
  // before the screen shows it, as a layout effect.
  useLayoutEffect(() => {
    const next = leftOut.map((steps, index) => {
      const text = textRefs.current[index]
      return text &&
        steps < MOST_LEFT_OUT &&
        text.scrollHeight > text.clientHeight + 1
        ? steps + 1
        : steps
    })
    if (next.some((steps, index) => steps !== leftOut[index])) setLeftOut(next)
    else if (fontsLoaded) setFitted(true)
  }, [leftOut, fontsLoaded])

  // Text measured in a fallback font fits differently: once the fonts have
  // loaded, and whenever another one does, the cards start again from everything.
  useEffect(() => {
    const fonts = document.fonts
    let cancelled = false
    const refit = () => {
      if (cancelled) return
      setLeftOut(cards.map(() => 0))
      setFontsLoaded(true)
    }
    fonts.ready.then(refit)
    fonts.addEventListener("loadingdone", refit)
    return () => {
      cancelled = true
      fonts.removeEventListener("loadingdone", refit)
    }
  }, [cards])

  // Once the texts fit (the scroll effect has written the transforms by then),
  // the stack shows when its images on screen have loaded.
  useEffect(() => {
    if (!fitted || shown) return
    let cancelled = false
    const onScreen = Array.from(
      stackRef.current?.querySelectorAll<HTMLImageElement | HTMLVideoElement>(
        "img, video"
      ) ?? []
    ).filter((element) => {
      const box = element.getBoundingClientRect()
      return box.bottom > 0 && box.top < window.innerHeight
    })
    Promise.all(onScreen.map(mediaLoaded)).then(() => {
      if (!cancelled) setShown(true)
    })
    return () => {
      cancelled = true
    }
  }, [fitted, shown])

  // Whatever is still loading, the stack shows after REVEAL_WAIT.
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), REVEAL_WAIT)
    return () => window.clearTimeout(timer)
  }, [])

  // A new card size starts again from everything (cards keep their size while
  // a phone's toolbar comes and goes: their height is in svh).
  useEffect(() => {
    const card = textCardRefs.current[0]
    if (!card) return
    // The size the cards were fitted at, so that the first observation does
    // not start them again.
    let size = `${card.offsetWidth}x${card.offsetHeight}`
    const observer = new ResizeObserver(() => {
      const next = `${card.offsetWidth}x${card.offsetHeight}`
      if (next === size) return
      size = next
      setLeftOut(cards.map(() => 0))
    })
    observer.observe(card)
    return () => observer.disconnect()
  }, [cards])

  useEffect(() => {
    const stack = stackRef.current
    if (!stack || window.matchMedia(REDUCED).matches) return
    const desktopQuery = window.matchMedia(DESKTOP)
    let frame = 0
    const update = () => {
      frame = 0
      const desktop = desktopQuery.matches
      const screen = window.innerHeight
      const pairs = pairRefs.current.slice(0, cards.length).filter(present)
      const phoneCards = cards
        .flatMap((card, index) => [
          card.media ? mediaCardRefs.current[index] : null,
          textCardRefs.current[index],
        ])
        .filter(present)
      const units = desktop ? pairs : phoneCards
      // How far down to its size in the finished stack each unit is, read
      // before anything is written.
      let shrunk: number[]
      if (desktop) {
        const box = stack.getBoundingClientRect()
        // The whole stack: 0 as its top reaches the top of the screen, 1 as its bottom reaches the bottom.
        const progress = clamp01(-box.top / Math.max(box.height - screen, 1))
        // From its turn on to the end.
        shrunk = pairs.map((_, at) => {
          const start = at / pairs.length
          return clamp01((progress - start) / (1 - start))
        })
      } else {
        // As the next card covers it beyond PHONE_OVERLAP, until that one
        // sticks a step lower. Scaled from the top, a card keeps its top.
        const tops = phoneCards.map(
          (element) => element.getBoundingClientRect().top
        )
        shrunk = phoneCards.map((element, at) => {
          if (at === phoneCards.length - 1) return 0
          const height = element.offsetHeight
          const covered = tops[at] + height - tops[at + 1]
          return clamp01(
            (covered - PHONE_OVERLAP) /
              Math.max(height - PHONE_STEP - PHONE_OVERLAP, 1)
          )
        })
      }
      // The other layout's cards (after a resize across 1024px) lose their shrink.
      for (const element of desktop ? phoneCards : pairs)
        element.style.transform = ""
      units.forEach((element, at) => {
        const depth = Math.min((units.length - at) * SHRINK, MAX_SHRINK)
        element.style.transform = `scale(${1 - depth * shrunk[at]})`
      })
      cards.forEach((_, index) => {
        const zoom = zoomRefs.current[index]
        // What sticks: the pair's slot from 1024px, the media card's own on phones.
        const slot = desktop
          ? pairSlotRefs.current[index]
          : mediaSlotRefs.current[index]
        if (!zoom || !slot) return
        // 0 while it is a screen below where it sticks, 1 once it is there.
        const stuckAt = parseFloat(getComputedStyle(slot).top) || 0
        const arrived = clamp01(
          1 - (slot.getBoundingClientRect().top - stuckAt) / screen
        )
        zoom.style.transform = `scale(${
          IMAGE_ZOOM - (IMAGE_ZOOM - 1) * arrived
        })`
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [cards])

  if (!cards.length) return null

  // Each action's first card's place in the phones' stack: after the cards
  // of the actions before it, two for an action with media, one without.
  const firstUnit = cards.map((_, index) =>
    cards
      .slice(0, index)
      .reduce((units, card) => units + (card.media ? 2 : 1), 0)
  )
  const lastCard = cards[cards.length - 1]
  const lastUnit = firstUnit[cards.length - 1] + (lastCard.media ? 1 : 0)
  const lastPair = cards.length - 1
  /**
   * The stack leaves as one piece the moment its last card is in place
   * (owner, 2026-12-02): a sticky card lets go once the stack's end reaches
   * its box's bottom, so each box reaches down by what the cards stuck after
   * it lie lower ("tail"), and all bottoms meet where the last card's does.
   * The gap and the overlap below each box give the tail back, so nothing
   * moves on the page; after the last card nothing follows.
   */
  const phoneTail = (unit: number) => `${(lastUnit - unit) * PHONE_STEP}px`
  const pairTail = (pair: number) => `${(lastPair - pair) * PAIR_STEP}px`

  return (
    <section aria-labelledby={headingId} className={className} data-testid="action-cards">
      <h2 id={headingId} className="sr-only">
        {labels.section}
      </h2>
      {/* Without scripts nothing settles: the stack shows as it is. */}
      <noscript
        dangerouslySetInnerHTML={{
          __html: "<style>[data-action-stack]{opacity:1!important}</style>",
        }}
      />
      <ul
        ref={stackRef}
        data-action-stack=""
        data-shown={shown}
        className={clx(
          "transition-opacity duration-500 ease-out motion-reduce:transition-none",
          !shown && "opacity-0"
        )}
      >
        {cards.map((card, index) => {
          const steps = leftOut[index] ?? 0
          const media = card.media
          // On phones the media card first, then the text card.
          const mediaUnit = firstUnit[index]
          const textUnit = mediaUnit + (media ? 1 : 0)
          const last = index === cards.length - 1
          return (
            <Fragment key={card.key}>
              <li
                ref={(element) => {
                  pairSlotRefs.current[index] = element
                }}
                style={
                  {
                    "--pair-top": `${index * PAIR_STEP}px`,
                    "--pair-tail": pairTail(index),
                  } as Variables
                }
                // On phones no box of its own, so its two cards stack with all
                // the others; from 1024px the pair's slot under the sticky
                // menu, each a little lower than the one before.
                className="contents small:sticky small:top-[var(--pair-top)] small:flex small:justify-center small:px-6 small:pb-[var(--pair-tail)] small:pt-28"
              >
                <article
                  ref={(element) => {
                    pairRefs.current[index] = element
                  }}
                  className="contents small:relative small:flex small:h-[min(760px,calc(100svh-12rem))] small:w-full small:max-w-[1200px] small:origin-top small:will-change-transform"
                  data-testid="action-card"
                  data-left-out={steps}
                >
                  {media && (
                    // The media's own card, the same corners: from 1024px on the
                    // right over the text card by 5em (first in the page, last
                    // in the row); on phones first, the text card's size.
                    <div
                      ref={(element) => {
                        mediaSlotRefs.current[index] = element
                      }}
                      style={
                        {
                          "--top": `${mediaUnit * PHONE_STEP}px`,
                          "--tail": phoneTail(mediaUnit),
                        } as Variables
                      }
                      className="sticky top-[var(--top)] px-4 pb-[var(--tail)] pt-24 small:relative small:top-0 small:z-10 small:order-last small:-ml-[5em] small:w-[38%] small:shrink-0 small:p-0"
                    >
                      <div
                        ref={(element) => {
                          mediaCardRefs.current[index] = element
                        }}
                        className="relative h-[calc(100svh-12.5rem)] origin-top overflow-hidden rounded-card bg-white shadow-[0_28px_60px_-16px_rgb(24_24_27/0.35),0_10px_24px_-10px_rgb(24_24_27/0.25)] will-change-transform small:h-full"
                        data-testid="action-card-media"
                      >
                        {media.kind === "image" ? (
                          <div
                            ref={(element) => {
                              zoomRefs.current[index] = element
                            }}
                            className="absolute inset-0 will-change-transform"
                          >
                            <Image
                              src={media.src}
                              alt={media.alt}
                              fill
                              sizes="(min-width: 1024px) 460px, 100vw"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <ActionVideo media={media} labels={labels} />
                        )}
                      </div>
                    </div>
                  )}
                  <div
                    style={
                      {
                        "--top": `${textUnit * PHONE_STEP}px`,
                        "--tail": phoneTail(textUnit),
                        "--media-tail": phoneTail(mediaUnit),
                        "--overlap": `${PHONE_OVERLAP}px`,
                      } as Variables
                    }
                    className={clx(
                      "sticky top-[var(--top)] px-4 pb-[var(--tail)] pt-24 small:static small:flex small:min-w-0 small:flex-1 small:p-0",
                      // On phones over the media card's bottom by the overlap,
                      // whatever its tail.
                      media &&
                        "-mt-[calc(6rem+var(--overlap)+var(--media-tail))] small:mt-0"
                    )}
                  >
                    <div
                      ref={(element) => {
                        textCardRefs.current[index] = element
                      }}
                      className={clx(
                        // Twice the padding from 1024px, half of it above and below
                        // under 800px of height; more where the media card overlaps.
                        "relative flex h-[calc(100svh-12.5rem)] origin-top flex-col rounded-card p-8 text-ink shadow-[0_28px_60px_-16px_rgb(24_24_27/0.35),0_10px_24px_-10px_rgb(24_24_27/0.25)] will-change-transform small:h-full small:w-full small:p-24 small:[@media(max-height:799px)]:py-12",
                        media && "small:pr-[calc(6rem+5em)]",
                        // Room under the badge where the padding is less than
                        // its corner (2em) plus its height and a gap.
                        card.badge &&
                          "pt-20 small:[@media(max-height:799px)]:pt-20",
                        TONES[index % TONES.length]
                      )}
                    >
                      {/* In the card's corner, above the padding (owner, 2026-12-02): 2em from the top; from the left as far as the text, 2em on phones. */}
                      {card.badge && (
                        <div className="absolute left-[2em] top-[2em] small:left-24">
                          <Badge
                            icon={
                              card.badge.icon === "gift" ? (
                                <GiftIcon size={14} />
                              ) : undefined
                            }
                          >
                            {card.badge.label}
                          </Badge>
                        </div>
                      )}
                      <div
                        ref={(element) => {
                          textRefs.current[index] = element
                        }}
                        className="flex min-h-0 flex-1 flex-col"
                        data-testid="action-card-text"
                      >
                        {card.brand && (
                          <p className="text-xs uppercase tracking-[0.2em]">
                            {card.brand}
                          </p>
                        )}
                        <Heading
                          level={3}
                          size="xl"
                          className="mt-3 text-balance text-2xl small:text-5xl"
                        >
                          {card.title}
                        </Heading>
                        {card.lead.length > 0 && steps < 4 && (
                          <div className="mt-5 flex flex-col gap-3 text-sm small:text-base">
                            {(steps >= 2
                              ? card.lead.slice(0, 1)
                              : card.lead
                            ).map((paragraph, at) => (
                              <p key={at}>{paragraph}</p>
                            ))}
                          </div>
                        )}
                        {card.offersTitle && steps < 3 && (
                          <p className="mt-5 text-xs uppercase tracking-[0.15em]">
                            {card.offersTitle}
                          </p>
                        )}
                        {card.offers.length > 0 && (
                          <ul className="mt-4 flex flex-col gap-4">
                            {card.offers.map((offer, at) => {
                              const priced = Boolean(offer.now)
                              return (
                                <li key={at}>
                                  <p className="text-sm small:text-base">
                                    <span className="small:text-lg">
                                      {offer.name}
                                    </span>
                                    {offer.tag && (
                                      <span className="ml-2 inline-block rounded-full bg-ink px-2.5 py-0.5 align-middle text-xs text-white">
                                        {offer.tag}
                                      </span>
                                    )}
                                    {!priced && offer.text && (
                                      <>: {offer.text}</>
                                    )}
                                  </p>
                                  {priced && offer.text && steps < 1 && (
                                    <p className="mt-1 text-sm">{offer.text}</p>
                                  )}
                                  {priced && (
                                    <p className="mt-1 text-sm">
                                      {offer.detail && (
                                        <span>{offer.detail} · </span>
                                      )}
                                      {offer.was && (
                                        <s className="mr-2">{offer.was}</s>
                                      )}
                                      <span className="text-base">
                                        {offer.now}
                                      </span>
                                    </p>
                                  )}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                        {card.note && steps < 3 && (
                          <p className="mt-4 text-sm">{card.note}</p>
                        )}
                        <div className="mt-auto pt-6">
                          <ButtonLink href={card.href}>{card.cta}</ButtonLink>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </li>
              {/*
                16em to the next action, less the tail its last box already
                reaches down; none after the last action. Not for screen readers.
              */}
              {!last && (
                <li
                  aria-hidden="true"
                  style={
                    {
                      "--phone-tail": phoneTail(textUnit),
                      "--pair-tail": pairTail(index),
                    } as Variables
                  }
                  className="h-[calc(16em-var(--phone-tail))] small:h-[calc(16em-var(--pair-tail))]"
                />
              )}
            </Fragment>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Resolves once an image has loaded, or a video's poster (what shows until it
 * plays); also when either fails, so that the stack shows anyway.
 */
function mediaLoaded(element: HTMLImageElement | HTMLVideoElement) {
  if (element instanceof HTMLImageElement)
    return element.decode().catch(() => undefined)
  if (!element.poster) return Promise.resolve()
  const poster = new window.Image()
  poster.src = element.poster
  return poster.decode().catch(() => undefined)
}

/**
 * A short muted video that loops while it is on screen, with a button to
 * stop it (WCAG 2.2.2: motion longer than five seconds). With reduced motion
 * it waits for the button; until it plays, its poster shows.
 */
function ActionVideo({
  media,
  labels,
}: {
  media: Extract<ActionMedia, { kind: "video" }>
  labels: ActionCardsLabels
}) {
  const ref = useRef<HTMLVideoElement>(null)
  // The visitor's choice by the button; until then reduced motion decides.
  const [held, setHeld] = useState<boolean | null>(null)
  const [visible, setVisible] = useState(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting)
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const hold = held ?? window.matchMedia(REDUCED).matches
    if (visible && !hold) video.play().catch(() => setPlaying(false))
    else video.pause()
  }, [visible, held])

  return (
    <>
      <video
        ref={ref}
        src={media.src}
        poster={media.poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={media.label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={() => setHeld(playing)}
        aria-label={playing ? labels.pauseVideo : labels.playVideo}
        title={playing ? labels.pauseVideo : labels.playVideo}
        // On phones the text card lies over the media card's bottom, so the
        // button sits in its top corner.
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink small:bottom-6 small:right-6 small:top-auto"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {playing ? (
            <path d="M5.5 3v10M10.5 3v10" />
          ) : (
            <path d="M5 3v10l8-5z" />
          )}
        </svg>
      </button>
    </>
  )
}
