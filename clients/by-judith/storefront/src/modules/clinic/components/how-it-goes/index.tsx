import { clx } from "@medusajs/ui"

import type { CardPoint } from "@lib/util/procedures"
import { Badge, ButtonLink } from "@modules/design-system"

/**
 * How a procedure goes, a box of its own in its category's colour, flat
 * (owner, 2026-12-05): a small heading, then each point as a badge with its
 * number in place of the icon and its short name, its description on the
 * next line; the editor's button at the bottom. The list's own numbers are
 * for screen readers; the badges' are decorative.
 */
export default function HowItGoes({
  id,
  heading,
  points,
  cta,
  tone,
  className,
}: {
  /** The heading's id: the box's name. */
  id: string
  heading: string
  points: CardPoint[]
  cta: { label: string; href: string } | null
  /** The box's background, e.g. bg-sand. */
  tone: string
  className?: string
}) {
  return (
    <article
      className={clx("flex flex-col rounded-card p-8 text-ink small:p-12", tone, className)}
      aria-labelledby={id}
      data-testid="procedure-how"
    >
      <h2 id={id} className="text-xs uppercase tracking-[0.2em]">
        {heading}
      </h2>
      <ol className="mt-6 flex flex-col gap-6" data-testid="how-it-goes">
        {points.map((point, index) => (
          <li key={index}>
            <Badge icon={<span className="tracking-normal">{index + 1}</span>}>{point.label}</Badge>
            <p className="mt-2 text-sm small:text-base">{point.text}</p>
          </li>
        ))}
      </ol>
      {cta && (
        <div className="mt-auto pt-8">
          <ButtonLink href={cta.href} data-testid="procedure-cta">
            {cta.label}
          </ButtonLink>
        </div>
      )}
    </article>
  )
}
