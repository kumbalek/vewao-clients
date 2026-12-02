import { clx } from "@medusajs/ui"

import { listProcedureOverview } from "@lib/data/procedures"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Heading } from "@modules/design-system"

import MedicineClip from "./medicine-clip"

/**
 * The doctor's clip for each category, in menu order: Východní medicína first,
 * its clip on the left, where she turns to screen right; then Západní, its
 * clip on the right, where she turns to screen left. Either way she ends
 * looking at the procedures. Matched by place rather than by slug, which
 * still waits for the owner's approval (#43).
 */
const CLIPS = [
  { name: "vychod", side: "left" },
  { name: "zapad", side: "right" },
] as const

const linkClass =
  "rounded-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"

/**
 * Východní and Západní medicína at the foot of the home page (owner,
 * 2026-12-02, #106), in place of the doctor's scroll story. One dark band in
 * the colour of the clips' backdrop. Each category's title and procedures
 * stand in a column beside her clip, which fades in and plays as it reaches
 * the middle of the screen. The text keeps to its own column, off her face.
 * Desktop first: on phones the clip stands above the text. With no
 * categories (the CMS cannot be reached), no section.
 */
export default async function HomeMedicine() {
  const categories = (await listProcedureOverview()).slice(0, CLIPS.length)
  if (!categories.length) return null

  return (
    <div className="bg-studio text-white" data-testid="home-medicine">
      {categories.map((category, index) => {
        const clip = CLIPS[index]
        const headingId = `home-medicine-${index}`
        const clipFirst = clip.side === "left"
        return (
          <section
            key={category.href}
            aria-labelledby={headingId}
            className="content-container grid items-center gap-y-8 py-16 small:min-h-[calc(100svh-80px)] small:grid-cols-12 small:gap-x-8 small:py-12"
            data-testid="home-medicine-category"
          >
            <MedicineClip
              name={clip.name}
              className={clx(
                "mx-auto w-full max-w-[36rem] small:col-span-7 small:row-start-1 small:max-w-[min(100%,calc(100svh-80px-4rem))]",
                clipFirst ? "small:col-start-1" : "small:col-start-6"
              )}
            />
            <div
              className={clx(
                "small:col-span-5 small:row-start-1",
                clipFirst ? "small:col-start-8" : "small:col-start-1"
              )}
            >
              <Heading id={headingId} level={2} size="xl" tone="inverse">
                <LocalizedClientLink href={category.href} className={clx(linkClass, "hover:text-white/75")}>
                  {category.title}
                </LocalizedClientLink>
              </Heading>
              <ul className="mt-10 border-t border-white/15">
                {category.procedures.map((procedure) => (
                  <li key={procedure.href} className="border-b border-white/15 py-5">
                    <LocalizedClientLink
                      href={procedure.href}
                      className={clx(linkClass, "text-xl text-white hover:text-white/70 small:text-2xl")}
                    >
                      {procedure.title}
                    </LocalizedClientLink>
                    {procedure.children.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                        {procedure.children.map((child) => (
                          <li key={child.href}>
                            <LocalizedClientLink
                              href={child.href}
                              className={clx(linkClass, "text-base text-white/60 hover:text-white")}
                            >
                              {child.title}
                            </LocalizedClientLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )
      })}
    </div>
  )
}
