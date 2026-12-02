import { getTranslations } from "next-intl/server"

import { googleReviews } from "content/google-reviews"
import { GoogleIcon } from "@modules/design-system/components/icons"

import ReviewTicker from "./review-ticker"

const STAR =
  "M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"

/**
 * Five stars in ink, like the G, as far as the rating reaches (4.6 fills
 * 92%), the rest faint. Decorative: the rating is in text beside them.
 */
function Stars({ rating }: { rating: number }) {
  const row = (className: string) => (
    <span className={`flex ${className}`}>
      {Array.from({ length: 5 }, (_, at) => (
        <svg key={at} width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  )
  const filled = `${(Math.min(Math.max(rating, 0), 5) / 5) * 100}%`
  return (
    <span className="relative inline-flex" aria-hidden="true">
      {row("text-ink/20")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: filled }}>
        {row("text-ink")}
      </span>
    </span>
  )
}

/**
 * The clinic's Google rating on the home page, between the actions and the
 * shop (owner, 2026-12-02), on a greige band: two rows on every screen. The
 * first, centred, is one link to the reviews on Google: Google's G, the
 * stars with the rating and the number of reviews. Under it the selected
 * short reviews switch like the hero's claims. The figures and reviews are
 * copied from Google by hand (content/google-reviews.ts).
 */
export default async function GoogleReviews() {
  const t = await getTranslations("googleReviews")
  const { url, rating, count, reviews } = googleReviews

  return (
    <section aria-label={t("label")} className="bg-greige py-16" data-testid="google-reviews">
      <div className="content-container flex max-w-7xl flex-col items-center gap-8">
        {/* Its name reads "Google: 4,6 z 5 hvězdiček, 125 recenzí (otevře se v novém okně)", the visible text included. */}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="group -m-3 flex items-center gap-4 rounded-full p-3 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink small:gap-6"
          data-testid="google-reviews-link"
        >
          <GoogleIcon size={28} className="shrink-0" />
          <span className="sr-only">Google: </span>
          <span className="flex items-center gap-2">
            <Stars rating={rating} />
            <span className="text-lg leading-none small:text-xl">
              {t("rating", { rating })}
              <span className="sr-only"> {t("outOf")}</span>
            </span>
          </span>
          <span className="whitespace-nowrap text-sm text-ink-subtle underline-offset-4 transition-colors group-hover:text-ink group-hover:underline small:text-base">
            {t("count", { count })}
          </span>
          <span className="sr-only"> {t("newWindow")}</span>
        </a>
        {reviews.length > 0 && (
          <>
            <ReviewTicker reviews={reviews} />
            <ul aria-label={t("reviews")} className="sr-only">
              {reviews.map((review, at) => (
                <li key={at}>
                  <figure>
                    <blockquote>{review.text}</blockquote>
                    <figcaption>{review.author}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
