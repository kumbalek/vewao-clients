"use client"

import { clx } from "@medusajs/ui"
import { useActionState, useId } from "react"
import { useTranslations } from "next-intl"

import { subscribeNewsletter, type NewsletterSource } from "@lib/data/newsletter"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { InfoTip, Text } from "@modules/design-system"

type State = Awaited<ReturnType<typeof subscribeNewsletter>> | null

/**
 * The newsletter sign-up (#98): an e-mail field and a button. Sending it only
 * asks for the confirmation e-mail (double opt-in); the text under the form
 * says what the address is used for. `tone="inverse"` sets the texts around
 * the field in white, for a coloured band (#123); `consent="tip"` puts that
 * text behind an "i" beside the button instead (#123). Either way it
 * describes the field for screen readers.
 */
export default function NewsletterForm({
  source,
  className,
  tone = "default",
  consent: consentAs = "text",
}: {
  source: NewsletterSource
  className?: string
  tone?: "default" | "inverse"
  consent?: "text" | "tip"
}) {
  const inverse = tone === "inverse"
  const t = useTranslations("newsletter")
  const [state, formAction] = useActionState<State, FormData>(subscribeNewsletter, null)
  const id = useId()
  const hintId = `${id}-hint`
  const consent = (
    <>
      {t("consent")}{" "}
      <LocalizedClientLink
        href="/content/privacy-policy"
        className={clx(
          "underline",
          // In the tip the text is white on ink; in a band, white on its colour.
          (inverse || consentAs === "tip") &&
            "rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        )}
      >
        {t("privacy")}
      </LocalizedClientLink>
      .
    </>
  )
  const submit = (
    <SubmitButton className="h-11 shrink-0" data-testid="newsletter-submit">
      {t("submit")}
    </SubmitButton>
  )

  if (state === "sent") {
    return (
      <Text role="status" size="sm" tone={inverse ? "inverse" : "default"} className={className} data-testid="newsletter-sent">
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
      {/* Stacked on phones; in the row the field takes the room the button leaves. */}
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
          className={clx(
            "h-11 w-full min-w-0 rounded-full border border-line bg-white px-4 text-base text-ink placeholder:text-ink-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 xsmall:w-auto xsmall:flex-1",
            inverse ? "focus-visible:outline-white" : "focus-visible:outline-ink"
          )}
          data-testid="newsletter-email"
        />
        {consentAs === "tip" ? (
          <div className="flex shrink-0 items-center gap-3">
            {submit}
            {/* From 512px the "i" ends the row: the panel opens leftwards, not off the screen. */}
            <InfoTip
              id={hintId}
              label={t("consentInfo")}
              tone={inverse ? "inverse" : "default"}
              panelClassName="xsmall:left-auto xsmall:right-0 xsmall:translate-x-0"
            >
              {consent}
            </InfoTip>
          </div>
        ) : (
          submit
        )}
      </div>
      {(state === "invalid" || state === "error") && (
        <Text role="alert" size="sm" className={clx("mt-2", inverse ? "text-white" : "text-rose-700")}>
          {state === "invalid" ? t("invalid") : t("error")}
        </Text>
      )}
      {consentAs === "text" && (
        <Text id={hintId} size="xs" tone={inverse ? "inverse" : "subtle"} className="mt-2">
          {consent}
        </Text>
      )}
    </form>
  )
}
