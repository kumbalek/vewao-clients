import { Heading } from "@medusajs/ui"
import UnderlineLink from "@modules/common/components/interactive-link"
import React, { useId } from "react"
import { useTranslations } from "next-intl"

type HelpProps = {
  hide?: "service" | "contact"
  /** Link to O nás too; the page exists only on the full site (#47). */
  about?: boolean
}

const Help = ({ hide, about }: HelpProps) => {
  const t = useTranslations("confirm")
  const headingId = useId()

  return (
    <section className="mt-6" aria-labelledby={headingId}>
      <Heading
        id={headingId}
        level="h2"
        className="flex flex-col gap-y-3 text-ui-fg-base text-3xl mb-4"
      >
        {t("needHelp")}
      </Heading>
      <div className="text-base-regular my-2">
        <ul className="gap-y-2 flex flex-col">
          {hide !== "service" && (
            <li>
              <UnderlineLink href="/customer-service">
                {t("customerService")}
              </UnderlineLink>
            </li>
          )}
          {about && (
            <li>
              <UnderlineLink href="/o-nas">{t("about")}</UnderlineLink>
            </li>
          )}
          {hide !== "contact" && (
            <li>
              <UnderlineLink href="/contact">
                {t("contact")}
              </UnderlineLink>
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}

export default Help
