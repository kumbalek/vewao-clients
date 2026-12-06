import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCmsPage, previewGrantFor } from "@lib/cms/client"
import { clip } from "@lib/data/content"
import { getProcedurePage } from "@lib/data/procedures"
import PreviewBar from "@modules/cms/components/preview-bar"
import ProcedureTemplate from "@modules/clinic/templates/procedure"
import ProcedureCategoryTemplate from "@modules/clinic/templates/procedure-category"
import CmsPageView, { cmsPageMetadata } from "@modules/cms/templates/cms-page"
import { isShopOnly } from "@lib/site-mode"
import { openGraph } from "@lib/util/open-graph"

type Props = { params: Promise<{ countryCode: string; slug: string }> }

/**
 * Procedure categories, procedures and sub-procedures (#43) and the CMS pages
 * such as microsites (#103), all at /<slug>; the CMS keeps their slugs apart.
 * The shop's own pages (cenik, magazin, …) are folders beside this one and
 * take precedence; the CMS refuses those names as slugs. The shop-only site
 * has no procedures, but it has the pages.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const page = isShopOnly() ? null : await getProcedurePage(slug).catch(() => null)
  if (!page) {
    const cmsPage = await getCmsPage(slug, false).catch(() => null)
    return cmsPage ? cmsPageMetadata(cmsPage) : {}
  }

  const entry = page.kind === "category" ? page.branch.category : page.procedure
  // Without a meta title, the page's heading and its subtitle.
  const heading = entry.subtitle ? `${entry.title} – ${entry.subtitle}` : entry.title
  // A meta title names the brand itself ("… | Clinic by JuditH"); the heading gets the site's.
  const title = entry.seo.title || heading
  const description = entry.seo.description || (entry.perex ? clip(entry.perex, 160) : undefined)
  return {
    title: entry.seo.title ? { absolute: entry.seo.title } : heading,
    description,
    openGraph: openGraph({
      title,
      description,
      images: entry.image ? [{ url: entry.image.url, alt: entry.image.alt ?? undefined }] : undefined,
    }),
  }
}

export default async function FlatPage(props: Props) {
  const { countryCode, slug } = await props.params
  const path = `/${countryCode}/${slug}`
  // A signed CMS preview of this page shows its latest draft.
  const grant = await previewGrantFor(path)
  const page = isShopOnly() ? null : await getProcedurePage(slug, Boolean(grant), countryCode)
  if (!page) {
    const cmsPage = await getCmsPage(slug, Boolean(grant)).catch(() => null)
    if (!cmsPage) notFound()
    return <CmsPageView page={cmsPage} countryCode={countryCode} path={path} grant={grant} />
  }
  const edit = grant?.mode === "edit"
  const editHref =
    page.kind === "category"
      ? `/admin/collections/procedure-categories/${page.branch.category.id}`
      : `/admin/collections/procedures/${page.procedure.id}`

  return (
    <>
      {page.kind === "category" ? (
        <ProcedureCategoryTemplate branch={page.branch} edit={edit} />
      ) : (
        <ProcedureTemplate page={page} countryCode={countryCode} edit={edit} />
      )}
      {grant && <PreviewBar path={path} editHref={editHref} edit={edit} />}
    </>
  )
}
