import Image from "next/image"

import { sameOriginPath } from "@lib/cms/media-url"
import { logoGradient } from "@lib/util/logo-gradient"

export type IconListItem = {
  id?: string | null
  title: string
  subtitle?: string | null
  text?: string | null
  icon?: { url?: string | null; alt?: string | null } | number | null
}

export type IconListBlock = { blockType: "iconList"; heading?: string | null; items?: IconListItem[] | null }

/**
 * Up to four items share one row, also in a procedure's text column; more
 * fall into three even columns (six: 3 + 3). Tailwind needs literal classes.
 */
const columns: Record<number, string> = {
  1: "small:grid-cols-1",
  2: "small:grid-cols-2",
  3: "small:grid-cols-3",
  4: "small:grid-cols-4",
}

const iconUrl = (icon: IconListItem["icon"]) =>
  icon && typeof icon === "object" && typeof icon.url === "string" && /^(\/(?![/\\])|https?:\/\/)/i.test(icon.url)
    ? sameOriginPath(icon.url)
    : null

/**
 * The CMS "list with icons" (vewao-clients#101). Computer: the items in a row,
 * icon above the text, both on the left (owner, 2026-12-05; centred before).
 * Phone: one under another, icon on the left.
 * An item without an icon gets a circle with a gradient in the logo's colours.
 *
 * It renders inside rich-text wrappers whose descendant rules style lists,
 * paragraphs and images, so the texts are spans and the list and image reset
 * those rules.
 */
export default function IconList({ block }: { block: IconListBlock }) {
  const items = (block.items ?? []).filter((item) => item.title?.trim())
  if (!items.length) return null

  return (
    <section className="my-8 first:mt-0 last:mb-0" data-testid="icon-list">
      {block.heading && <h3 className="mb-6 text-xl leading-snug text-ink">{block.heading}</h3>}
      <ul
        role="list"
        className={`!mt-0 grid !list-none gap-6 !pl-0 small:gap-8 ${columns[items.length] ?? "small:grid-cols-3"}`}
      >
        {items.map((item, index) => {
          const src = iconUrl(item.icon)
          return (
            <li
              key={item.id ?? index}
              className="!mt-0 flex items-start gap-4 small:flex-col small:gap-5"
              data-testid="icon-list-item"
            >
              <span
                aria-hidden="true"
                className="relative block size-14 shrink-0 overflow-hidden rounded-full small:size-20"
                style={src ? undefined : { backgroundImage: logoGradient(item.title) }}
              >
                {src && (
                  <Image src={src} alt="" fill sizes="80px" className="!mt-0 !rounded-none object-contain" />
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-medium leading-snug text-ink">{item.title}</span>
                {item.subtitle && <span className="text-sm leading-snug text-ink-subtle">{item.subtitle}</span>}
                {item.text && (
                  <span className="mt-1 whitespace-pre-line text-base leading-relaxed text-ink-subtle">{item.text}</span>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
