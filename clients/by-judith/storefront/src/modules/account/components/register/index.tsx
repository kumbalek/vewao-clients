"use client"

import { useActionState, useState } from "react"
import { useTranslations } from "next-intl"

import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"
import { MIN_PASSWORD_LENGTH } from "@lib/util/password"
import { Heading, Text } from "@modules/design-system"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const t = useTranslations("signIn")
  const tAccount = useTranslations("account")
  const tNewsletter = useTranslations("newsletter")
  const [message, formAction] = useActionState(signup, null)
  // Unticked by default: newsletter consent is opt-in (#98).
  const [newsletter, setNewsletter] = useState(false)

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="register-page"
    >
      <Heading level={1} size="lg" className="mb-4 text-center">
        {t("title")}
      </Heading>
      <Text tone="subtle" className="mb-6 text-center">
        {t("text")}
      </Text>
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label={t("firstNameLabel")}
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label={t("lastNameLabel")}
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label={t("emailLabel")}
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label={t("phoneLabel")}
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <Input
            label={t("passwordLabel")}
            name="password"
            required
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            data-testid="password-input"
          />
          <div className="mt-2">
            <Checkbox
              id="register-newsletter"
              label={tNewsletter("registerCheckbox")}
              name="newsletter"
              checked={newsletter}
              onChange={() => setNewsletter((value) => !value)}
              data-testid="register-newsletter-checkbox"
            />
          </div>
        </div>
        <ErrorMessage
          error={typeof message === "string" ? tAccount(message === "registerFailed" ? "registerFailed" : "error") : null}
          data-testid="register-error"
        />
        <span className="text-center text-ui-fg-base text-small-regular mt-6">
          {t("policyText")}{" "}
          <LocalizedClientLink
            href="/content/privacy-policy"
            className="underline"
          >
            {t("privacyPolicy")}
          </LocalizedClientLink>{" "}
          {t("and")}{" "}
          <LocalizedClientLink
            href="/content/terms-of-use"
            className="underline"
          >
            {t("termsOfUse")}
          </LocalizedClientLink>
          .
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          {t("signInButton")}
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t("alreadyMember")}{" "}
        <button
          type="button"
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="underline"
        >
          {t("login")}
        </button>
        .
      </span>
    </div>
  )
}

export default Register
