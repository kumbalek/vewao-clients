import type { Metadata } from "next"

import type { CmsPage } from "@lib/cms/client"
import type { PreviewGrant } from "@lib/cms/preview-token"
import { clip } from "@lib/data/content"
import { openGraph } from "@lib/util/open-graph"
import CmsBlocks from "@modules/cms/components/blocks"
import EditLink from "@modules/cms/components/edit-link"
import PreviewBar from "@modules/cms/components/preview-bar"
import { Container, Heading, Section } from "@modules/design-system"

const openingHero = (page: CmsPage) => {
  const first = page.layout?.[0]
  return first?.blockType === "hero" ? first : null
}

/** Search texts: the SEO fields, else the opening hero, else the title. */
export function cmsPageMetadata(page: CmsPage): Metadata {
  const hero = openingHero(page)
  const title = page.seo?.title || hero?.heading || page.title
  const description = page.seo?.description || (hero?.text ? clip(hero.text, 160) : undefined)
  // A meta title names the brand itself; a heading gets the site's.
  return {
    title: page.seo?.title ? { absolute: page.seo.title } : title,
    description,
    openGraph: openGraph({ title, description }),
  }
}

/**
 * A Payload page at /<slug>, e.g. a microsite (vewao-clients#103). A hero
 * opening the page is its H1; without one the page's title is.
 */
export default function CmsPageView({
  page,
  countryCode,
  path,
  grant,
}: {
  page: CmsPage
  countryCode: string
  path: string
  grant: PreviewGrant | null
}) {
  const edit = grant?.mode === "edit"
  const editLink = edit && <EditLink collection="pages" id={page.id} label={`Upravit stránku ${page.title}`} />

  return (
    <>
      {openingHero(page) ? (
        editLink && <Container width="content" className="pt-6">{editLink}</Container>
      ) : (
        <Section spacing="md" className="pb-0">
          <Container width="content" className="flex flex-wrap items-center gap-4">
            <Heading level={1} size="lg">
              {page.title}
            </Heading>
            {editLink}
          </Container>
        </Section>
      )}
      <CmsBlocks blocks={page.layout ?? []} context={{ countryCode, draft: Boolean(grant), edit }} />
      {grant && <PreviewBar path={path} editHref={`/admin/collections/pages/${page.id}`} edit={edit} />}
    </>
  )
}
