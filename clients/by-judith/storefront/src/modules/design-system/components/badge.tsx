import { clx } from "@medusajs/ui"
import React from "react"

export type BadgeTone = "light" | "dark"

const tones: Record<BadgeTone, { pill: string; circle: string }> = {
  // On colour and on photos: a white pill, the icon white in an ink circle.
  light: { pill: "bg-white text-ink", circle: "bg-ink text-white" },
  // On white: an ink pill, the icon ink in a white circle.
  dark: { pill: "bg-ink text-white", circle: "bg-white text-ink" },
}

export type BadgeProps = {
  /** A small icon (16px or less), shown in a circle before the text; decorative. */
  icon?: React.ReactNode
  tone?: BadgeTone
  className?: string
  children: React.ReactNode
}

/**
 * A short label in a pill (owner, 2026-12-02): an icon in a circle on the
 * left, then the text, e.g. "Vánoční akce" with a gift. Text only without
 * an icon.
 */
export default function Badge({
  icon,
  tone = "light",
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={clx(
        "inline-flex items-center gap-2 rounded-full py-1 pr-3.5 text-xs uppercase tracking-[0.12em] shadow-sm",
        icon ? "pl-1" : "pl-3.5",
        tones[tone].pill,
        className
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={clx(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
            tones[tone].circle
          )}
        >
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  )
}
