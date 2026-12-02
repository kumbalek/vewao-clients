import { pageColour } from "@modules/common/glass/glass"

/**
 * The paper behind a headline's glass (owner, 2026-12-02): the page's colour
 * with the heading painted on it where the page lays it out, for WebGL to
 * show behind the glass, which bends only what WebGL draws.
 */

/** The heading's lines as the page lays them out: their text, left edge and top, in the host's pixels. */
export function headingLines(heading: HTMLElement, host: HTMLElement) {
  const origin = host.getBoundingClientRect()
  const lines: { text: string; left: number; top: number }[] = []
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const content = node.textContent ?? ""
    const words = /\S+/g
    for (let match = words.exec(content); match; match = words.exec(content)) {
      const range = document.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const rect = range.getBoundingClientRect()
      const top = Math.round(rect.top - origin.top)
      const line = lines.find((candidate) => Math.abs(candidate.top - top) < 2)
      if (line) line.text += ` ${match[0]}`
      else lines.push({ text: match[0], left: rect.left - origin.left, top })
    }
  }
  return lines
}

/**
 * Paints the host's area, `overscan` pixels larger on every side, in the
 * page's colour with the heading on it, at the screen's resolution.
 */
export function paintPaper(
  canvas: HTMLCanvasElement,
  heading: HTMLElement,
  host: HTMLElement,
  {
    width,
    height,
    overscan,
    pixelRatio,
  }: { width: number; height: number; overscan: number; pixelRatio: number }
) {
  const context = canvas.getContext("2d")
  if (!context) return
  const style = getComputedStyle(heading)
  canvas.width = Math.ceil((width + 2 * overscan) * pixelRatio)
  canvas.height = Math.ceil((height + 2 * overscan) * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = pageColour(host)
  context.fillRect(0, 0, width + 2 * overscan, height + 2 * overscan)
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  context.fillStyle = style.color
  context.textBaseline = "alphabetic"
  const ascent =
    context.measureText("ÁÝgj").fontBoundingBoxAscent ||
    (parseFloat(style.fontSize) || 16) * 0.8
  for (const line of headingLines(heading, host)) {
    context.fillText(
      line.text,
      overscan + line.left,
      overscan + line.top + ascent
    )
  }
}
