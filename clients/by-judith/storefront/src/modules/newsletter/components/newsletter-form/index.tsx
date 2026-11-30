"use client"

import { useActionState, useId } from "react"
import { useTranslations } from "next-intl"

import { subscribeNewsletter, type NewsletterSource } from "@lib/data/newsletter"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Text } from "@modules/design-system"

type State = Awaited<ReturnType<typeof subscribeNewsletter>> | null

/**
 * The newsletter sign-up (#98): an e-mail field and a button. Sending it only
 * asks for the confirmation e-mail (double opt-in); the text under the form
 * says what the address is used for.
 */
export default function NewsletterForm({ source, className }: { source: NewsletterSource; className?: string }) {
  const t = useTranslations("newsletter")
  const [state, formAction] = useActionState<State, FormData>(subscribeNewsletter, null)
  const id = useId()
  const hintId = `${id}-hint`

  if (state === "sent") {
    return (
      <Text role="status" size="sm" className={className} data-testid="newsletter-sent">
        {t("sent")}
      </Text>
    )
  }

  return (
    <form action={formAction} className={className} data-testid={`newsletter-form-${source}`}>
      <input type="hidden" name="source" value={source} />
      {/* Not "E-mail": the sign-in and withdrawal fields on the same page carry that name. */}
      <label htmlFor={`${id}-email`} className="sr-only">
        {t("fieldLabel")}
      </label>
      <div className="flex flex-col gap-2 xsmall:flex-row">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={t("emailLabel")}
          aria-describedby={hintId}
          aria-invalid={state === "invalid" || undefined}
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-base text-ink placeholder:text-ink-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          data-testid="newsletter-email"
        />
        <SubmitButton className="h-11 shrink-0" data-testid="newsletter-submit">
          {t("submit")}
        </SubmitButton>
      </div>
      {(state === "invalid" || state === "error") && (
        <Text role="alert" size="sm" className="mt-2 text-rose-700">
          {state === "invalid" ? t("invalid") : t("error")}
        </Text>
      )}
      <Text id={hintId} size="xs" tone="subtle" className="mt-2">
        {t("consent")}{" "}
        <LocalizedClientLink href="/content/privacy-policy" className="underline">
          {t("privacy")}
        </LocalizedClientLink>
        .
      </Text>
    </form>
  )
}
