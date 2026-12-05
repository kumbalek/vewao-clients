import Image from "next/image"

import type { TeamMember } from "@lib/data/clinic"
import { contentImage } from "@lib/data/content"
import { PlainText } from "@modules/common/components/rich-text"
import { Card, Heading, MediaFrame, Text } from "@modules/design-system"

/**
 * A team member's whole medailonek, as wide as the page: name, role and photo
 * beside the text (owner, 2026-12-05). These members are not in the row below.
 */
export default function TeamBio({ member, bio }: { member: TeamMember; bio: string }) {
  const photo = contentImage(member)
  const role = [member.metadata?.role, member.metadata?.kvalifikace].filter(Boolean).join(" · ")

  return (
    <Card
      as="article"
      className="grid gap-6 small:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] small:gap-10"
      data-testid="team-bio"
    >
      <div className="flex flex-col gap-2">
        <Heading level={3} size="md">
          {member.title}
        </Heading>
        {role && (
          <Text size="xs" tone="subtle" className="uppercase tracking-widest">
            {role}
          </Text>
        )}
        {photo && (
          <MediaFrame ratio="portrait" className="mt-4 w-full max-w-sm">
            <Image
              src={photo.url}
              alt={photo.alt ?? member.title}
              fill
              sizes="(min-width: 1024px) 400px, (min-width: 512px) 384px, 100vw"
              className="object-cover object-top"
            />
          </MediaFrame>
        )}
      </div>
      <PlainText text={bio} className="text-base leading-7 text-ink-subtle [&_p]:mt-4" />
    </Card>
  )
}
