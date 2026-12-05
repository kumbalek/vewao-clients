import { getTranslations } from "next-intl/server"

import { categoryTint, type CategoryBranch } from "@lib/util/procedures"
import EditLink from "@modules/cms/components/edit-link"
import ClinicHeading from "@modules/clinic/components/clinic-heading"
import ProcedureCard from "@modules/clinic/components/procedure-card"
import ProcedureSections from "@modules/clinic/components/procedure-sections"
import { Heading, Section, Text } from "@modules/design-system"

/**
 * A procedure category, Východní or Západní medicína (wireframe 02): its
 * title, subtitle and perex as a procedure's (owner, 2026-12-05), its
 * sections, then its procedures with their annotations. Its image is for
 * sharing only.
 */
export default async function ProcedureCategoryTemplate({
  branch,
  edit = false,
}: {
  branch: CategoryBranch
  /** A CMS preview with edit links. */
  edit?: boolean
}) {
  const t = await getTranslations("procedures")
  const { category, procedures } = branch

  return (
    <>
      <Section spacing="md">
        <ClinicHeading title={category.title} subtitle={category.subtitle} perex={category.perex} tint={categoryTint(category)} />
        {edit && (
          <div className="mt-6 flex justify-center">
            <EditLink collection="procedure-categories" id={category.id} label={`Upravit kategorii ${category.name}`} />
          </div>
        )}
      </Section>

      {/* The perex's column, as on a procedure. */}
      {category.sections.length > 0 && (
        <Section spacing="md" className="pt-0 small:pt-0">
          <div className="mx-auto max-w-3xl">
            <ProcedureSections sections={category.sections} />
          </div>
        </Section>
      )}

      <Section spacing="md" aria-labelledby="procedures-offer">
        <Heading id="procedures-offer" level={2} size="lg">
          {t("offer")}
        </Heading>
        {procedures.length > 0 ? (
          <ul className="mt-8 grid gap-x-6 gap-y-12 xsmall:grid-cols-2 small:grid-cols-3">
            {procedures.map(({ procedure }) => (
              <li key={procedure.id}>
                <ProcedureCard procedure={procedure} />
              </li>
            ))}
          </ul>
        ) : (
          <Text tone="subtle" className="mt-6">
            {t("empty")}
          </Text>
        )}
      </Section>
    </>
  )
}
