"use client"

import { useState } from "react"

import type { DiamondTuning } from "./tuning"

type Knob = { key: keyof DiamondTuning; label: string; min: number; max: number; step: number; unit?: string }

/** The owner's knobs (2026-11-30), grouped as they think about the diamond. */
const GROUPS: { title: string; knobs: Knob[] }[] = [
  {
    title: "Poloha a velikost",
    knobs: [
      { key: "tiltRight", label: "Natočení doprava", min: -45, max: 45, step: 1, unit: "°" },
      { key: "tiltUp", label: "Naklonění nahoru", min: -30, max: 30, step: 1, unit: "°" },
      { key: "size", label: "Celková velikost", min: 0.4, max: 1.6, step: 0.01, unit: "×" },
    ],
  },
  {
    title: "Plošky",
    knobs: [
      { key: "thickness", label: "Tloušťka plošek", min: 1, max: 40, step: 0.5 },
      { key: "edgeRoundness", label: "Zaoblení hran", min: 0, max: 6, step: 0.1 },
      { key: "raisedHeight", label: "Výška zvednutých plošek", min: 0, max: 120, step: 1 },
    ],
  },
  {
    title: "Sklo",
    knobs: [
      { key: "base", label: "Barva ze světla", min: 0, max: 1.2, step: 0.01 },
      { key: "glow", label: "Vlastní záře", min: 0, max: 1, step: 0.01 },
      { key: "roughness", label: "Drsnost (lesk)", min: 0, max: 1, step: 0.01 },
      { key: "clearcoatRoughness", label: "Drsnost laku", min: 0, max: 1, step: 0.01 },
      { key: "metalness", label: "Kovovost", min: 0, max: 1, step: 0.01 },
      { key: "reflections", label: "Odlesky okolí", min: 0, max: 4, step: 0.05 },
    ],
  },
  {
    title: "Hlavní světlo (vpravo nahoře)",
    knobs: [
      { key: "keyIntensity", label: "Síla", min: 0, max: 12, step: 0.1 },
      { key: "keyX", label: "Vodorovně (X)", min: -250, max: 250, step: 1 },
      { key: "keyY", label: "Svisle (Y)", min: -250, max: 250, step: 1 },
      { key: "keyZ", label: "Před diamantem (Z)", min: 20, max: 500, step: 1 },
    ],
  },
]

/**
 * Tuning knobs for the diamond, in development only (owner, 2026-11-30): live
 * changes, kept in this browser, and the values to copy into the code.
 */
export default function TuningPanel({
  value,
  onChange,
  onReset,
}: {
  value: DiamondTuning
  onChange: (next: DiamondTuning) => void
  onReset: () => void
}) {
  const [open, setOpen] = useState(true)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(value, null, 2))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <aside
      aria-label="Ladění diamantu"
      className="fixed bottom-4 right-4 z-[70] w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-white/95 text-xs text-ink shadow-lg backdrop-blur"
      data-testid="diamond-tuning"
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-3 font-medium"
      >
        Ladění diamantu
        <span aria-hidden="true">{open ? "–" : "+"}</span>
      </button>
      {open && (
        <div className="max-h-[70vh] overflow-y-auto px-4 pb-4">
          {GROUPS.map((group) => (
            <fieldset key={group.title} className="mt-2 border-t border-line pt-2">
              <legend className="mb-1 pt-1 font-medium text-ink-subtle">{group.title}</legend>
              {group.knobs.map((knob) => {
                const id = `diamond-${knob.key}`
                return (
                  <div key={knob.key} className="py-1">
                    <div className="flex justify-between gap-2">
                      <label htmlFor={id}>{knob.label}</label>
                      <output htmlFor={id} className="tabular-nums text-ink-subtle">
                        {value[knob.key]}
                        {knob.unit ?? ""}
                      </output>
                    </div>
                    <input
                      id={id}
                      type="range"
                      min={knob.min}
                      max={knob.max}
                      step={knob.step}
                      value={value[knob.key]}
                      onChange={(event) => onChange({ ...value, [knob.key]: Number(event.target.value) })}
                      className="w-full accent-ink"
                    />
                  </div>
                )
              })}
            </fieldset>
          ))}
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={copy} className="flex-1 rounded-full bg-ink px-3 py-2 text-white">
              {copied ? "Zkopírováno" : "Kopírovat hodnoty"}
            </button>
            <button type="button" onClick={onReset} className="rounded-full border border-line px-3 py-2">
              Výchozí
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}
