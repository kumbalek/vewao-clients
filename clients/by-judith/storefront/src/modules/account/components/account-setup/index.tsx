"use client"

import { useActionState } from "react"
import { useTranslations } from "next-intl"

import { completeAccountSetup, type AccountSetupState } from "@lib/data/customer"
import { MIN_PASSWORD_LENGTH } from "@lib/util/password"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Heading, Text } from "@modules/design-system"

/**
 * The account ordered at checkout (#99): the e-mailed link opens this page,
 * the customer chooses a password and is signed in to the new account.
 */
const AccountSetup = ({ token, countryCode }: { token: string; countryCode: string }) => {
  const t = useTranslations("account")
  const [state, formAction] = useActionState<AccountSetupState, FormData>(completeAccountSetup, null)
  const closed = state === "exists" || state === "invalid" || !token
  const message =
    state === "exists" ? t("setupExists")
    : state === "invalid" || !token ? t("setupInvalid")
    : state === "short" ? t("newPasswordHint")
    : state === "error" ? t("error")
    : null

  return (
    <div className="flex w-full max-w-sm flex-col items-center" data-testid="account-setup-page">
      <Heading level={1} size="lg" className="mb-4 text-center">
        {t("setupTitle")}
      </Heading>
      {closed ? (
        <Text role="status" className="text-center" data-testid="account-setup-message">
          {message}
        </Text>
      ) : (
        <>
          <Text tone="subtle" className="mb-6 text-center">
            {t("setupText")}
          </Text>
          <form className="w-full" action={formAction}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="countryCode" value={countryCode} />
            <Input
              label={t("newPassword")}
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
              data-testid="password-input"
            />
            <Text size="xs" tone="muted" className="mt-2">
              {t("newPasswordHint")}
            </Text>
            <ErrorMessage error={message} data-testid="account-setup-error" />
            <SubmitButton className="mt-6 w-full" data-testid="account-setup-button">
              {t("setupSave")}
            </SubmitButton>
          </form>
        </>
      )}
      <LocalizedClientLink href="/account" className="mt-6 text-sm underline">
        {state === "exists" ? t("setupSignIn") : t("backToLogin")}
      </LocalizedClientLink>
    </div>
  )
}

export default AccountSetup
