import DiamondHeadline from "@modules/common/components/diamond-headline"
import type { Tint } from "@modules/common/glass/tints"
import { Text } from "@modules/design-system"

/**
 * The top of a clinic page, a procedure or a category (owner, 2026-12-05):
 * its short title centred as a diamond headline with six pieces in the
 * colour of what it is, the rest of the long sentence it used to be in the
 * subtitle under it, then a category's perex at the content's width, a size larger
 * than lead text from 1024px. Phones keep the lead size: a long perex would
 * fill the screen. The subtitle sits below the headline's box: its canvas
 * covers the box.
 */
export default function ClinicHeading({
  title,
  subtitle,
  perex = null,
  tint,
}: {
  title: string
  subtitle: string | null
  /** A category's; a procedure's is in its own box under the heading (owner, 2026-12-05). */
  perex?: string | null
  tint: Tint | null
}) {
  return (
    <>
      <DiamondHeadline
        as="h1"
        tint={tint}
        pieces={6}
        className="mt-6 max-w-[min(100%,18em)] font-sans font-normal text-ink text-[2.25rem] leading-tight [text-wrap:balance] small:text-6xl small:leading-tight"
      >
        {title}
      </DiamondHeadline>
      {subtitle && (
        <p
          className="mx-auto max-w-2xl text-center text-xl text-ink-subtle [text-wrap:balance] small:text-2xl small:leading-snug"
          data-testid="procedure-subtitle"
        >
          {subtitle}
        </p>
      )}
      {perex && (
        <Text
          size="lead"
          className="mx-auto mt-10 max-w-3xl whitespace-pre-line leading-relaxed small:mt-12 small:text-xl"
          data-testid="procedure-perex"
        >
          {perex}
        </Text>
      )}
    </>
  )
}
