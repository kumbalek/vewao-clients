import { permanentRedirect } from "next/navigation"

type Props = { params: Promise<{ countryCode: string; slug: string }> }

/** CMS pages moved to /<slug> with the microsites (vewao-clients#103); old links follow. */
export default async function CmsPageRedirect({ params }: Props) {
  const { countryCode, slug } = await params
  permanentRedirect(`/${countryCode}/${slug}`)
}
