"use client"

import { useActionState } from "react"
import { useTranslations } from "next-intl"

import { confirmNewsletter } from "@lib/data/newsletter"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Heading, Text } from "@modules/design-system"
import NewsletterForm from "../newsletter-form"

type State = Awaited<ReturnType<typeof confirmNewsletter>> | null

/**
 * The e-mailed confirmation link opens this page (#98). Confirming is a
 * button, not the link itself: mail scanners that open links must not
 * subscribe anyone.
 */
export default function NewsletterConfirm({ token }: { token: string }) {
  const t = useTranslations("newsletter")
  const [state, formAction] = useActionState<State, FormData>(confirmNewsletter, null)
  const invalid = state === "invalid" || !token

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 text-center" data-testid="newsletter-confirm-page">
      <Heading level={1} size="lg">
        {t("confirmTitle")}
      </Heading>
      {state === "confirmed" ? (
        <>
          <Text role="status" data-testid="newsletter-confirmed">
            {t("confirmed")}
          </Text>
          <LocalizedClientLink href="/" className="text-sm underline">
            {t("toHome")}
          </LocalizedClientLink>
        </>
      ) : invalid ? (
        <>
          <Text role="status" data-testid="newsletter-confirm-invalid">
            {t("confirmInvalid")}
          </Text>
          <NewsletterForm source="footer" className="mt-2 w-full text-left" />
        </>
      ) : (
        <form action={formAction} className="flex flex-col items-center gap-4">
          <input type="hidden" name="token" value={token} />
          <Text tone="subtle">{t("confirmText")}</Text>
          {state === "error" && (
            <Text role="alert" size="sm" className="text-rose-700">
              {t("error")}
            </Text>
          )}
          <SubmitButton data-testid="newsletter-confirm-button">{t("confirmButton")}</SubmitButton>
        </form>
      )}
    </div>
  )
}
