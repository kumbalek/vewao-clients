"use client"

import { clx } from "@medusajs/ui"
import Image from "next/image"

import { ActionVideo, type ActionCardsLabels, type ActionMedia } from "./index"

/** The cards' shadow, as on the home page's actions. */
const SHADOW =
  "shadow-[0_28px_60px_-16px_rgb(24_24_27/0.35),0_10px_24px_-10px_rgb(24_24_27/0.25)]"

/**
 * The home page's action media on its own, for a procedure's page (owner,
 * 2026-12-05): a video, or an image, in its own shape when its size is known
 * (a video's from its poster), else 4:5.
 */
export default function ActionMediaBox({
  media,
  labels,
  className,
}: {
  media: ActionMedia
  labels: Pick<ActionCardsLabels, "pauseVideo" | "playVideo">
  className?: string
}) {
  const ratio = media.width && media.height ? `${media.width} / ${media.height}` : null
  return (
    <div
      className={clx("relative overflow-hidden rounded-card bg-white", !ratio && "aspect-[4/5]", SHADOW, className)}
      style={ratio ? { aspectRatio: ratio } : undefined}
      data-testid="action-card-media"
    >
      {media.kind === "image" ? (
        <Image src={media.src} alt={media.alt} fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
      ) : (
        <ActionVideo media={media} labels={labels} />
      )}
    </div>
  )
}
