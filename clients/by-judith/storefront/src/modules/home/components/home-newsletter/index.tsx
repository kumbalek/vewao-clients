import { CheckMini } from "@medusajs/icons"
import { getTranslations } from "next-intl/server"

import { ArrowLink, Container, Heading } from "@modules/design-system"
import NewsletterForm from "@modules/newsletter/components/newsletter-form"

/**
 * The newsletter band under the home page's Magazín (owner, 2026-12-04,
 * #123): a short terracotta section. Its title runs the full width; under it,
 * what the e-mails bring in one half and the sign-up form (#98), its consent
 * behind an "i", with the way to all interviews in the other, both from the
 * top. One under another on phones. Sign-ups count as the magazine's.
 */
export default async function HomeNewsletter() {
  const t = await getTranslations("homeNewsletter")
  const points = [t("interviews"), t("noAds")]

  return (
    <section aria-labelledby="home-newsletter-heading" className="bg-terracotta text-white" data-testid="home-newsletter">
      <Container className="py-12 small:py-16">
        <Heading id="home-newsletter-heading" level={2} size="lg" tone="inverse">
          {t("title")}
        </Heading>
        <div className="mt-6 grid items-start gap-8 small:grid-cols-2 small:gap-16">
          <ul className="flex flex-col gap-3 text-lg">
            {points.map((point) => (
              <li key={point} className="flex gap-3">
                <CheckMini aria-hidden="true" className="mt-1.5 shrink-0" />
                {point}
              </li>
            ))}
          </ul>
          <div>
            <NewsletterForm source="magazin" tone="inverse" consent="tip" />
            <ArrowLink
              href="/magazin"
              className="mt-6 text-white hover:text-white/80 focus-visible:outline-white"
              data-testid="home-newsletter-magazin"
            >
              {t("allInterviews")}
            </ArrowLink>
          </div>
        </div>
      </Container>
    </section>
  )
}
