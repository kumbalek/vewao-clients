import { getTranslations } from "next-intl/server"

import { imagePositionClass, listHomeMagazine } from "@lib/data/magazin"
import { tagLabel } from "@lib/util/magazin"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { ArrowLink, Badge, Container, Heading, Text } from "@modules/design-system"
import Thumbnail from "@modules/products/components/thumbnail"

/** Pins 2rem under the pinned header (65px, 81px from 1280px). */
const pinned = "small:sticky small:top-[calc(65px+2rem)] medium:top-[calc(81px+2rem)]"

const titleLink =
  "rounded-sm hover:text-ink-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"

/**
 * The home page's Magazín (owner, 2026-12-03, #122), its last section, with
 * no visible headline (2026-12-04): the editors' articles (Úvodní stránka →
 * Magazín), each its photo with its headline and then its topics under it
 * (owner, 2026-12-04), beside the paragraphs picked from it, in quotation
 * marks (same day): they are the interviewee's words. The headline is the
 * article's title or the editors' own. On desktop the paragraphs pin while the photo and headline
 * scroll past (2026-12-04, in place of a pinned photo): plain CSS sticky
 * within the article's row, so as the row ends they leave with it and the
 * next article's paragraphs come up and pin. On phones: photo, headline,
 * paragraphs, one under another. Without articles (or the CMS), no section.
 */
export default async function HomeMagazine() {
  const [items, t] = await Promise.all([listHomeMagazine(), getTranslations("homeMagazine")])
  if (!items.length) return null

  return (
    <section aria-labelledby="home-magazine-heading" className="py-16 small:py-24" data-testid="home-magazine">
      <Container>
        {/* No visible headline (owner, 2026-12-04); its name for screen readers. */}
        <h2 id="home-magazine-heading" className="sr-only">
          {t("heading")}
        </h2>
        <div className="flex flex-col gap-y-16 small:gap-y-24">
          {items.map(({ article, title, paragraphs, quoted }) => {
            const href = `/magazin/${article.slug}`
            const headingId = `home-magazine-${article.id}`
            return (
              <article
                key={article.id}
                aria-labelledby={headingId}
                className="grid gap-y-6 small:grid-cols-12 small:items-start small:gap-x-8"
                data-testid="home-magazine-article"
              >
                <div className="flex flex-col gap-5 small:col-span-5">
                  {/* The headline names the link; the photo repeats it for the pointer only. */}
                  <LocalizedClientLink
                    href={href}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="group mx-auto block w-[90%] small:w-full"
                  >
                    <Thumbnail
                      thumbnail={article.image?.url}
                      size="full"
                      ratio="product"
                      imagePositionClass={imagePositionClass[article.imagePosition]}
                    />
                  </LocalizedClientLink>
                  <div className="flex flex-col gap-3 px-4 small:px-0">
                    <Heading id={headingId} level={3} size="lg">
                      <LocalizedClientLink href={href} className={titleLink}>
                        {title}
                      </LocalizedClientLink>
                    </Heading>
                    {(article.topics.length > 0 || article.publishedAt) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {article.topics.length > 0 && (
                          <ul aria-label={t("topics")} className="flex flex-wrap gap-2">
                            {article.topics.map((topic) => (
                              <li key={topic}>
                                {/* Sage, the shop's link colour (owner, 2026-12-04); white text 4.8:1. */}
                                <Badge tone="dark" className="bg-sage-strong">
                                  {tagLabel(topic)}
                                </Badge>
                              </li>
                            ))}
                          </ul>
                        )}
                        {article.publishedAt && (
                          <Text as="span" size="xs" tone="subtle">
                            {new Date(article.publishedAt).toLocaleDateString("cs-CZ")}
                          </Text>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className={`flex flex-col gap-4 px-4 small:col-span-6 small:col-start-7 small:px-0 ${pinned}`}>
                  {paragraphs.map((paragraph, index) => (
                    // 16px on phones, 18px from 1024px (owner, 2026-12-04).
                    <Text key={index} size="lead" tone="subtle" className="max-w-xl text-base leading-relaxed tracking-normal small:text-lg">
                      {/* Czech quotation marks around the whole pick, however many paragraphs. */}
                      {quoted && index === 0 && "„"}
                      {paragraph}
                      {quoted && index === paragraphs.length - 1 && "“"}
                    </Text>
                  ))}
                  <ArrowLink href={href} className="mt-2 self-start text-xl [&>svg]:h-5 [&>svg]:w-5">
                    {t("read")}
                  </ArrowLink>
                </div>
              </article>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
