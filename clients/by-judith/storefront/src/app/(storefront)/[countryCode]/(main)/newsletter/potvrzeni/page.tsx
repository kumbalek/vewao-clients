import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { Section } from "@modules/design-system"
import NewsletterConfirm from "@modules/newsletter/components/newsletter-confirm"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("newsletter")
  // A personal link: keep it out of search results.
  return { title: t("confirmTitle"), robots: { index: false, follow: false } }
}

type Props = { searchParams: Promise<{ token?: string | string[] }> }

/** Target of the newsletter confirmation e-mail (`/newsletter/potvrzeni?token=…`, #98). */
export default async function NewsletterConfirmPage({ searchParams }: Props) {
  const { token } = await searchParams
  return (
    <Section spacing="lg" width="text">
      <NewsletterConfirm token={(Array.isArray(token) ? token[0] : token) ?? ""} />
    </Section>
  )
}
