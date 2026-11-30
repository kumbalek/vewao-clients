import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import AccountSetup from "@modules/account/components/account-setup"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account")
  return { title: t("setupTitle") }
}

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

/** Target of the account set-up e-mail sent after an order (`/account/set-password?token=…`, #99). */
export default async function SetPasswordPage({ params, searchParams }: Props) {
  const [{ countryCode }, { token }] = await Promise.all([params, searchParams])
  return <AccountSetup token={(Array.isArray(token) ? token[0] : token) ?? ""} countryCode={countryCode} />
}
