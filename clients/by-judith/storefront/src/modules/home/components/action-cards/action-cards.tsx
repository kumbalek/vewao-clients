"use client"

import { clx } from "@medusajs/ui"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { ButtonLink, Heading } from "@modules/design-system"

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

export type ActionCard = {
  key: string
  /** The line above the title, e.g. "Clinic by JuditH". */
  brand: string
  title: string
  lead: string[]
  offersTitle?: string
  offers: ActionOffer[]
  note?: string
  /** A shop path without the country code. */
  href: string
  cta: string
  image: string | null
}

const REDUCED = "(prefers-reduced-motion: reduce)"
/** The cards' colours in turn, all from the brand's palette, all carrying ink text. */
const TONES = ["bg-sand", "bg-greige", "bg-cream", "bg-sage"]
/** Each card ends this much smaller per card above it in the stack: the first one the most. */
const SHRINK = 0.05
/** The image starts this much larger as its card comes up and settles to its size as the card reaches the top. */
const IMAGE_ZOOM = 2
/**
 * How much a card leaves out to fit its height, in steps: 1 the priced
 * offers' descriptions, 2 also the lead after its first paragraph, 3 also the
 * offers' heading and the note, 4 also the rest of the lead (title, offers
 * and the button always stay). On a tall screen it shows everything.
 */
const MOST_LEFT_OUT = 4

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

/**
 * The actions as cards that stack as the page scrolls (owner, 2026-12-01,
 * after Olivier Larose's "cards parallax"): each card sticks near the top of
 * the screen, a little lower than the one before; the ones underneath shrink
 * as the next slides over them, and each card's image settles from a zoom as
 * it comes up. Transforms only, written straight to the elements on scroll;
 * with reduced motion the cards just stack. A card leaves out what does not
 * fit its height (MOST_LEFT_OUT); on phones it also leaves out the image.
 */
export default function ActionCardsClient({ cards }: { cards: ActionCard[] }) {
  const t = useTranslations("actionCards")
  const stackRef = useRef<HTMLUListElement>(null)
  const slotRefs = useRef<(HTMLLIElement | null)[]>([])
  const cardRefs = useRef<(HTMLElement | null)[]>([])
  const textRefs = useRef<(HTMLDivElement | null)[]>([])
  const imageRefs = useRef<(HTMLDivElement | null)[]>([])
  const [leftOut, setLeftOut] = useState<number[]>(() => cards.map(() => 0))

  // A card whose text runs over leaves out one step more, until it fits;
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
  }, [leftOut])

  // A new card size starts again from everything (the cards keep their size
  // while a phone's toolbar comes and goes: their height is in svh).
  useEffect(() => {
    const card = cardRefs.current[0]
    if (!card) return
    let size = ""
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
    let frame = 0
    const update = () => {
      frame = 0
      const screen = window.innerHeight
      const box = stack.getBoundingClientRect()
      // The whole stack: 0 as its top reaches the top of the screen, 1 as its bottom reaches the bottom.
      const progress = clamp01(-box.top / Math.max(box.height - screen, 1))
      const count = cards.length
      for (let index = 0; index < count; index++) {
        const card = cardRefs.current[index]
        if (card) {
          // From its turn on to the end, down to its size in the finished stack.
          const start = index / count
          const shrunk = clamp01((progress - start) / (1 - start))
          card.style.transform = `scale(${
            1 - (count - index) * SHRINK * shrunk
          })`
        }
        const slot = slotRefs.current[index]
        const image = imageRefs.current[index]
        if (slot && image) {
          // 0 while its slot's top is at the bottom of the screen, 1 once it is at the top.
          const arrived = clamp01(1 - slot.getBoundingClientRect().top / screen)
          image.style.transform = `scale(${
            IMAGE_ZOOM - (IMAGE_ZOOM - 1) * arrived
          })`
        }
      }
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
  }, [cards.length])

  return (
    <section aria-labelledby="action-cards-heading" data-testid="action-cards">
      {/* No visible heading (owner, 2026-12-01); screen readers still get the section's name. */}
      <h2 id="action-cards-heading" className="sr-only">
        {t("heading")}
      </h2>
      <ul ref={stackRef}>
        {cards.map((card, index) => {
          const steps = leftOut[index] ?? 0
          return (
            <li
              key={card.key}
              ref={(element) => {
                slotRefs.current[index] = element
              }}
              // Under the sticky menu; the next card follows 16em after this one (owner, 2026-12-01).
              className="sticky top-0 flex justify-center px-4 pb-[16em] pt-24 small:px-6 small:pt-28"
            >
              <article
                ref={(element) => {
                  cardRefs.current[index] = element
                }}
                // Each a little lower than the one before, so the stack shows their tops.
                style={{ top: `${index * 25}px` }}
                className={clx(
                  // Twice the padding on screens from 1024px (owner, 2026-12-01);
                  // below 800px of height half of it above and below, and a
                  // phone keeps room for its text.
                  "relative flex h-[calc(100svh-12rem)] w-full max-w-[1200px] origin-top gap-12 overflow-hidden rounded-card p-8 text-ink will-change-transform small:h-[min(760px,calc(100svh-12rem))] small:p-24 small:[@media(max-height:799px)]:py-12",
                  TONES[index % TONES.length]
                )}
                data-testid="action-card"
                data-left-out={steps}
              >
                <div
                  ref={(element) => {
                    textRefs.current[index] = element
                  }}
                  className="flex min-w-0 flex-1 flex-col"
                  data-testid="action-card-text"
                >
                  <p className="text-xs uppercase tracking-[0.2em]">
                    {card.brand}
                  </p>
                  <Heading
                    level={3}
                    size="xl"
                    className="mt-3 text-balance text-2xl small:text-5xl"
                  >
                    {card.title}
                  </Heading>
                  {card.lead.length > 0 && steps < 4 && (
                    <div className="mt-5 flex flex-col gap-3 text-sm small:text-base">
                      {(steps >= 2 ? card.lead.slice(0, 1) : card.lead).map(
                        (paragraph, at) => (
                          <p key={at}>{paragraph}</p>
                        )
                      )}
                    </div>
                  )}
                  {card.offersTitle && steps < 3 && (
                    <p className="mt-5 text-xs uppercase tracking-[0.15em]">
                      {card.offersTitle}
                    </p>
                  )}
                  <ul className="mt-4 flex flex-col gap-4">
                    {card.offers.map((offer) => {
                      const priced = Boolean(offer.now)
                      return (
                        <li key={offer.name}>
                          <p className="text-sm small:text-base">
                            <span className="small:text-lg">{offer.name}</span>
                            {offer.tag && (
                              <span className="ml-2 inline-block rounded-full bg-ink px-2.5 py-0.5 align-middle text-xs text-white">
                                {offer.tag}
                              </span>
                            )}
                            {!priced && offer.text && <>: {offer.text}</>}
                          </p>
                          {priced && offer.text && steps < 1 && (
                            <p className="mt-1 text-sm">{offer.text}</p>
                          )}
                          {priced && (
                            <p className="mt-1 text-sm">
                              {offer.detail && <span>{offer.detail} · </span>}
                              {offer.was && <s className="mr-2">{offer.was}</s>}
                              <span className="text-base">{offer.now}</span>
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {card.note && steps < 3 && (
                    <p className="mt-4 text-sm">{card.note}</p>
                  )}
                  <div className="mt-auto pt-6">
                    <ButtonLink href={card.href}>{card.cta}</ButtonLink>
                  </div>
                </div>
                {card.image && (
                  <div className="relative hidden w-[34%] shrink-0 overflow-hidden rounded-[2rem] small:block">
                    <div
                      ref={(element) => {
                        imageRefs.current[index] = element
                      }}
                      className="absolute inset-0 will-change-transform"
                    >
                      <Image
                        src={card.image}
                        alt=""
                        fill
                        sizes="460px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                )}
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
