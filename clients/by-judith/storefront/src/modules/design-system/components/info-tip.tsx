"use client"

import { clx } from "@medusajs/ui"
import React from "react"

import { useDisclosure } from "../hooks/use-disclosure"

export type InfoTipProps = {
  /** Accessible name of the "i" button, e.g. "Informace o ceně". */
  label: string
  /** The panel's id, for a field it also describes (aria-describedby). */
  id?: string
  /** "inverse": a white "i" on a coloured band. */
  tone?: "default" | "inverse"
  className?: string
  /** Places the panel, e.g. its right edge under the "i" where it would leave the screen. */
  panelClassName?: string
  /** The explanation; also the button's accessible description. */
  children: React.ReactNode
}

const tones = {
  default: "border-line text-ink-subtle hover:bg-surface-hover focus-visible:outline-ink",
  inverse: "border-white/80 text-white hover:bg-white/15 focus-visible:outline-white",
}

/**
 * A small "i" that explains something next to it, e.g. the 30-day lowest
 * price behind a struck-through price (vewao-clients#70). Opens on mouse
 * hover, on tap and with Enter/Space; Escape, a press outside or moving focus
 * away closes it. Screen readers get the text as the button's description.
 * The panel may hold a link (#123): its 0.5rem gap belongs to the panel, so
 * the pointer can cross it without closing the panel.
 */
export default function InfoTip({ label, id, tone = "default", className, panelClassName, children }: InfoTipProps) {
  const { open, panelId: ownId, rootProps, triggerProps } = useDisclosure()
  const panelId = id ?? ownId

  return (
    <div {...rootProps} className={clx("relative inline-flex", className)}>
      <button
        {...triggerProps}
        aria-controls={panelId}
        aria-label={label}
        aria-describedby={panelId}
        className={clx(
          "flex h-5 w-5 items-center justify-center rounded-full border text-[0.7rem] italic leading-none transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
          tones[tone]
        )}
      >
        <span aria-hidden="true">i</span>
      </button>
      <div
        id={panelId}
        role="tooltip"
        className={clx(
          // Below the "i": above it, it would cover what it explains (the new price).
          "absolute top-full left-1/2 z-20 w-max max-w-[16rem] -translate-x-1/2 pt-2 text-left transition-[opacity,visibility] duration-200 motion-reduce:transition-none",
          open ? "visible opacity-100" : "invisible opacity-0",
          panelClassName
        )}
      >
        <div className="rounded-chip bg-ink px-3 py-2 text-xs leading-snug text-white shadow-lg">{children}</div>
      </div>
    </div>
  )
}
