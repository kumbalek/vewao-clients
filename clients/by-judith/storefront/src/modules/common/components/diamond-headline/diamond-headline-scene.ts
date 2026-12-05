import * as THREE from "three"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"

import {
  glassColour,
  glassMaterial,
  loadForest,
  studioEnvironment,
  studioLights,
} from "@modules/common/glass/glass"
import { paintPaper } from "@modules/common/glass/paper"
import { TINTS, type Tint } from "@modules/common/glass/tints"

/**
 * A headline with pieces of the diamond around it, like the hero's intro
 * claims (owner, 2026-12-02): random facets of the logo (three, or as many as
 * asked for, up to one in each of the six spots), the hero's glass, floating
 * just in front of the text and catching its edges, drifting and turning
 * slowly. The text is drawn behind them, so they bend it where
 * they overlap. One scene unit is one CSS pixel at the text's depth.
 *
 * With a tint (owner, 2026-12-05, the procedure pages) each piece takes its
 * facet's colour from the hero's palette of that name instead of clear glass;
 * only facets with a colour of some depth are picked, not the white one or
 * the palest, which would look clear.
 */

const FOV = 14
const LOGO_SVG = "/logo_new.svg"
/** How many pieces float around the text unless asked for more or fewer (at most one a spot). */
export const DEFAULT_PIECES = 3
/** A piece's longest side, in em of the heading, picked between these. */
const PIECE_EM: [number, number] = [0.7, 1.1]
/** How far in front of the text the pieces float, in pixels, picked between these. */
const FRONT_PX: [number, number] = [18, 50]
/** The hero's facets, in the logo's units: their thickness and rounded edges. */
const THICKNESS = 17
const EDGE = 1.7
/**
 * The drift, as the intro's: how far, in em of the heading, how much they
 * turn, in radians, and how long a sway takes, in seconds, picked between
 * these; a quarter of the intro's pace.
 */
const DRIFT_EM = 0.08
const SWAY = 0.18
const PERIOD_S: [number, number] = [36, 56]
/** At most this many frames a second: the drift is slow. */
const FPS = 30
/** The pieces fade in over this long once their first picture is ready. */
const FADE_IN_MS = 700
/** The paper behind reaches past the canvas by this much. */
const OVERSCAN_PX = 4
/** A tinted piece's colour is at most this light (HSL, 0 to 1). */
const MAX_LIGHTNESS = 0.72

export type DiamondHeadlineScene = { dispose: () => void }

const between = ([low, high]: [number, number]) =>
  low + Math.random() * (high - low)

/**
 * Where a piece may sit, around the text's box (in the host's pixels, y
 * down), for a piece that reaches `reach` from its middle however it turns
 * and drifts: beside the text, or above or below it, always clear of the
 * letters (owner, 2026-12-05: the coloured pieces over the letters hurt
 * reading). Above and below, they spread over `wide`, the box made at least
 * MIN_SPREAD_EM wide, so a short title's pieces do not crowd. A piece is made
 * smaller where the host's padding on its side has too little room for it;
 * beside the text, where that would leave it smaller than MIN_PIECE_EM (a
 * phone, with little padding at the sides), it goes above or below instead.
 */
type Box = { left: number; right: number; top: number; bottom: number }
type Spot = {
  side: "left" | "right" | "top" | "bottom"
  at: (box: Box, reach: number, wide: Box) => [number, number]
  /** Where it goes when its side has no room for it. */
  instead?: Spot
}
const MIN_SPREAD_EM = 5
const MIN_PIECE_EM = 0.55
/** The space kept between a piece and the letters, in em. */
const GAP_EM = 0.12
const across = (wide: Box, share: number) => wide.left + share * (wide.right - wide.left)
const SPOTS: Spot[] = [
  {
    side: "left",
    at: (box, reach) => [box.left - reach, (box.top + box.bottom) / 2],
    instead: { side: "top", at: (box, reach, wide) => [across(wide, 0.5), box.top - reach] },
  },
  {
    side: "right",
    at: (box, reach) => [box.right + reach, (box.top + box.bottom) / 2],
    instead: { side: "bottom", at: (box, reach, wide) => [across(wide, 0.5), box.bottom + reach] },
  },
  { side: "top", at: (box, reach, wide) => [across(wide, 0.2), box.top - reach] },
  { side: "top", at: (box, reach, wide) => [across(wide, 0.8), box.top - reach] },
  { side: "bottom", at: (box, reach, wide) => [across(wide, 0.3), box.bottom + reach] },
  { side: "bottom", at: (box, reach, wide) => [across(wide, 0.7), box.bottom + reach] },
]

/** Indexes 0..count-1 in random order. */
const shuffled = (count: number) =>
  Array.from({ length: count }, (_, index) => index).sort(
    () => Math.random() - 0.5
  )

/** A facet's solid as the hero builds it, centred on itself, and its size in the logo's units. */
function facetGeometry(shape: THREE.Shape) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS - 2 * EDGE,
    bevelEnabled: true,
    bevelThickness: EDGE,
    bevelSize: EDGE,
    bevelOffset: -EDGE,
    bevelSegments: 3,
    curveSegments: 16,
  })
  // SVG y runs down: flipping y and z together is a turn, not a mirror.
  geometry.scale(1, -1, -1)
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  const centre = box.getCenter(new THREE.Vector3())
  geometry.translate(-centre.x, -centre.y, -centre.z)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const longest = Math.max(box.max.x - box.min.x, box.max.y - box.min.y)
  return {
    geometry,
    longest,
    // How far it reaches from its middle, turned any way, per unit of its longest side.
    radius: geometry.boundingSphere!.radius / longest,
  }
}

export async function createDiamondHeadlineScene(
  host: HTMLElement,
  heading: HTMLElement,
  options: { reducedMotion: boolean; tint?: Tint | null; pieces?: number }
): Promise<DiamondHeadlineScene> {
  const count = Math.max(
    1,
    Math.min(options.pieces ?? DEFAULT_PIECES, SPOTS.length)
  )
  const forestLoad = loadForest()
  const [svg] = await Promise.all([
    fetch(LOGO_SVG).then((response) => response.text()),
    document.fonts.ready,
  ])
  const shapes = new SVGLoader()
    .parse(svg)
    .paths.flatMap((path) => SVGLoader.createShapes(path))

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  const pixelRatio = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(pixelRatio)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.setAttribute("aria-hidden", "true")
  // Hidden until its first picture, then faded in (owner, 2026-12-02: the
  // pieces popped in once loaded). The paper under them repeats the page's
  // text exactly, so only the pieces seem to appear.
  renderer.domElement.style.cssText = `position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;${
    options.reducedMotion ? "" : `transition:opacity ${FADE_IN_MS}ms ease-out`
  }`
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const environment = studioEnvironment(renderer, await forestLoad)
  scene.environment = environment.texture
  for (const lamp of studioLights()) scene.add(lamp)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10)
  // The hero's glass, as it is: the intro's facets, clear or each in its
  // facet's colour (the palette lists the logo's facets in order).
  const glass = glassMaterial()
  const palette =
    options.tint && TINTS[options.tint].length === shapes.length
      ? TINTS[options.tint]
      : null
  const hsl = { h: 0, s: 0, l: 0 }
  const candidates = shapes
    .map((_, index) => index)
    .filter(
      (index) =>
        !palette ||
        new THREE.Color(palette[index]).getHSL(hsl).l <= MAX_LIGHTNESS
    )

  // The paper behind: the page's colour with the heading on it, opaque.
  const paper = document.createElement("canvas")
  const paperTexture = new THREE.CanvasTexture(paper)
  paperTexture.colorSpace = THREE.SRGBColorSpace
  paperTexture.minFilter = THREE.LinearFilter
  paperTexture.generateMipmaps = false
  const paperMaterial = new THREE.MeshBasicMaterial({ map: paperTexture })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMaterial)
  scene.add(plane)

  // Random facets, each in a spot of its own, with its own size, depth, turn
  // and drift.
  const spots = shuffled(SPOTS.length).slice(0, count)
  const pieces = shuffled(candidates.length)
    .slice(0, count)
    .map((pick, index) => {
      const at = candidates[pick]
      const { geometry, longest, radius } = facetGeometry(shapes[at])
      const material = palette ? glass.clone() : glass
      if (palette) glassColour(palette[at], material.color)
      const mesh = new THREE.Mesh(geometry, material)
      scene.add(mesh)
      return {
        mesh,
        longest,
        radius,
        spot: SPOTS[spots[index]],
        em: between(PIECE_EM),
        z: between(FRONT_PX),
        turn: new THREE.Euler(
          (Math.random() - 0.5) * 1.1,
          (Math.random() - 0.5) * 1.1,
          Math.random() * Math.PI * 2
        ),
        phases: Array.from({ length: 6 }, () => Math.random()),
        period: between(PERIOD_S),
        // Where it rests, in world units, set by fit().
        base: new THREE.Vector3(),
      }
    })

  // Every glass in the scene: the clear one, or the pieces' own colours.
  const materials = Array.from(
    new Set([glass, ...pieces.map((piece) => piece.mesh.material)])
  )

  const size = {
    width: 1,
    height: 1,
    distance: 1,
    font: 16,
    overscan: OVERSCAN_PX,
  }
  /** How much larger a thing at depth z (in front of the text at 0) must be to look as large as at 0. */
  const grow = (z: number) => (size.distance - z) / size.distance

  const fit = () => {
    const width = host.clientWidth || 1
    const height = host.clientHeight || 1
    size.width = width
    size.height = height
    size.font = parseFloat(getComputedStyle(heading).fontSize) || 16
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    size.distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    camera.position.set(0, 0, size.distance)
    camera.near = size.distance * 0.05
    camera.far = size.distance * 2
    camera.updateProjectionMatrix()

    plane.scale.set(width + 2 * size.overscan, height + 2 * size.overscan, 1)
    paintPaper(paper, heading, host, { ...size, pixelRatio })
    paperTexture.needsUpdate = true

    // The text's box in the host's pixels; each piece around it, sized in em.
    const origin = host.getBoundingClientRect()
    const text = heading.getBoundingClientRect()
    const box = {
      left: text.left - origin.left,
      right: text.right - origin.left,
      top: text.top - origin.top,
      bottom: text.bottom - origin.top,
    }
    const half = Math.max(box.right - box.left, MIN_SPREAD_EM * size.font) / 2
    const middle = (box.left + box.right) / 2
    const wide = { ...box, left: middle - half, right: middle + half }
    const room = {
      left: box.left,
      right: width - box.right,
      top: box.top,
      bottom: height - box.bottom,
    }
    // The drift moves a piece up to DRIFT_EM on each axis.
    const margin = (DRIFT_EM * Math.SQRT2 + GAP_EM) * size.font
    // The largest a piece can be on a side: its whole reach, twice over, in the room there.
    const fits = (spot: Spot, piece: { radius: number }) =>
      (room[spot.side] / 2 - margin) / piece.radius
    for (const piece of pieces) {
      const spot =
        piece.spot.instead && fits(piece.spot, piece) < MIN_PIECE_EM * size.font
          ? piece.spot.instead
          : piece.spot
      const pixels = Math.max(0, Math.min(piece.em * size.font, fits(spot, piece)))
      const [x, y] = spot.at(box, pixels * piece.radius + margin, wide)
      const scale = grow(piece.z)
      piece.mesh.scale.setScalar((pixels / piece.longest) * scale)
      piece.base.set((x - width / 2) * scale, (height / 2 - y) * scale, piece.z)
    }
  }

  /** The pieces at time t: drifting about their places and turning a little. */
  const place = (t: number) => {
    for (const piece of pieces) {
      const [a, b, c, d, e, f] = piece.phases
      const wave = (stretch: number, phase: number) =>
        Math.sin((t / (piece.period * stretch) + phase) * Math.PI * 2)
      const drift = DRIFT_EM * size.font
      piece.mesh.position.set(
        piece.base.x + drift * wave(1, a),
        piece.base.y + drift * wave(1.3, b),
        piece.base.z + drift * 0.5 * wave(0.9, c)
      )
      piece.mesh.rotation.set(
        piece.turn.x + SWAY * wave(1.1, d),
        piece.turn.y + SWAY * wave(1.2, e),
        piece.turn.z + SWAY * 0.7 * wave(1.4, f)
      )
    }
  }

  const draw = () => renderer.render(scene, camera)
  // A random moment, so the drift starts somewhere else on every visit.
  let time = Math.random() * 100

  fit()
  place(time)
  // The shaders compile in the background instead of stalling the first frame.
  await renderer.compileAsync(scene, camera)
  const probe = new THREE.WebGLRenderTarget(1, 1)
  renderer.setRenderTarget(probe)
  await renderer.compileAsync(scene, camera)
  for (const material of materials) material.side = THREE.BackSide
  await renderer.compileAsync(scene, camera)
  for (const material of materials) {
    material.side = THREE.DoubleSide
    material.needsUpdate = true
  }
  renderer.setRenderTarget(null)
  probe.dispose()
  draw()
  // On the next frame, so the hidden start is on screen before it fades.
  requestAnimationFrame(() => {
    renderer.domElement.style.opacity = "1"
  })

  // The drift draws while on screen, at most FPS a second; with reduced
  // motion only a change of size or font draws.
  let onScreen = false
  let animation = 0
  let last = performance.now()
  const loop = (now: number) => {
    animation = requestAnimationFrame(loop)
    if (!onScreen || now - last < 1000 / FPS - 4) return
    time += Math.min((now - last) / 1000, 0.1)
    last = now
    place(time)
    draw()
  }
  if (!options.reducedMotion) animation = requestAnimationFrame(loop)

  const resize = new ResizeObserver(() => {
    fit()
    place(time)
    draw()
  })
  resize.observe(host)
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    last = performance.now()
  })
  intersection.observe(host)
  const repaint = () => {
    fit()
    draw()
  }
  document.fonts.addEventListener("loadingdone", repaint)

  return {
    dispose: () => {
      cancelAnimationFrame(animation)
      resize.disconnect()
      intersection.disconnect()
      document.fonts.removeEventListener("loadingdone", repaint)
      for (const piece of pieces) piece.mesh.geometry.dispose()
      plane.geometry.dispose()
      paperTexture.dispose()
      paperMaterial.dispose()
      for (const material of materials) material.dispose()
      environment.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
