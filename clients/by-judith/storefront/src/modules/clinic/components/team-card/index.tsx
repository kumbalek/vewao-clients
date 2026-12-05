import Image from "next/image"

import type { TeamMember } from "@lib/data/clinic"
import { contentImage } from "@lib/data/content"
import { monogram } from "@lib/util/clinic"
import { Heading, MediaFrame, Text } from "@modules/design-system"

/** A team member without a medailonek (wireframe 10): photo or monogram, name and role. */
export default function TeamCard({ member }: { member: TeamMember }) {
  const photo = contentImage(member)
  const role = [member.metadata?.role, member.metadata?.kvalifikace].filter(Boolean).join(" · ")

  return (
    <article className="flex flex-col gap-4" data-testid="team-member">
      <MediaFrame ratio="portrait">
        {photo ? (
          <Image
            src={photo.url}
            alt={photo.alt ?? member.title}
            fill
            sizes="(min-width: 1280px) 300px, (min-width: 512px) 50vw, 100vw"
            className="object-cover object-top"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-cream text-8xl text-gold"
          >
            {monogram(member.title, member.metadata?.pismeno)}
          </span>
        )}
      </MediaFrame>
      <div className="flex flex-col gap-2 px-2">
        <Heading level={3} size="md">
          {member.title}
        </Heading>
        {role && (
          <Text size="xs" tone="subtle" className="uppercase tracking-widest">
            {role}
          </Text>
        )}
      </div>
    </article>
  )
}
