import * as THREE from "three"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"

import {
  glassMaterial,
  loadForest,
  studioEnvironment,
  studioLights,
} from "@modules/common/glass/glass"
import { paintPaper } from "@modules/common/glass/paper"

/**
 * A headline with three pieces of the diamond around it, like the hero's
 * intro claims (owner, 2026-12-02): random facets of the logo, the hero's
 * glass, floating just in front of the text and catching its edges, drifting
 * and turning slowly. The text is drawn behind them, so they bend it where
 * they overlap. One scene unit is one CSS pixel at the text's depth.
 */

const FOV = 14
const LOGO_SVG = "/logo_new.svg"
const PIECES = 3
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

export type DiamondHeadlineScene = { dispose: () => void }

const between = ([low, high]: [number, number]) =>
  low + Math.random() * (high - low)

/**
 * Where a piece may sit, around the text's box (in the host's pixels, y
 * down) for a piece of half-size r: beside it, or over a corner, reaching
 * into the letters a little.
 */
type Box = { left: number; right: number; top: number; bottom: number }
const SPOTS: ((box: Box, r: number) => [number, number])[] = [
  (box, r) => [box.left - 0.55 * r, (box.top + box.bottom) / 2],
  (box, r) => [box.right + 0.55 * r, (box.top + box.bottom) / 2],
  (box, r) => [box.left + 0.2 * (box.right - box.left), box.top - 0.4 * r],
  (box, r) => [box.right - 0.2 * (box.right - box.left), box.top - 0.4 * r],
  (box, r) => [box.left + 0.3 * (box.right - box.left), box.bottom + 0.4 * r],
  (box, r) => [box.right - 0.3 * (box.right - box.left), box.bottom + 0.4 * r],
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
  return {
    geometry,
    longest: Math.max(box.max.x - box.min.x, box.max.y - box.min.y),
  }
}

export async function createDiamondHeadlineScene(
  host: HTMLElement,
  heading: HTMLElement,
  options: { reducedMotion: boolean }
): Promise<DiamondHeadlineScene> {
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
  // The hero's glass, as it is: the intro's facets.
  const glass = glassMaterial()

  // The paper behind: the page's colour with the heading on it, opaque.
  const paper = document.createElement("canvas")
  const paperTexture = new THREE.CanvasTexture(paper)
  paperTexture.colorSpace = THREE.SRGBColorSpace
  paperTexture.minFilter = THREE.LinearFilter
  paperTexture.generateMipmaps = false
  const paperMaterial = new THREE.MeshBasicMaterial({ map: paperTexture })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMaterial)
  scene.add(plane)

  // Three random facets, each in a spot of its own, with its own size, depth,
  // turn and drift.
  const spots = shuffled(SPOTS.length).slice(0, PIECES)
  const pieces = shuffled(shapes.length)
    .slice(0, PIECES)
    .map((at, index) => {
      const { geometry, longest } = facetGeometry(shapes[at])
      const mesh = new THREE.Mesh(geometry, glass)
      scene.add(mesh)
      return {
        mesh,
        longest,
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
    for (const piece of pieces) {
      const pixels = piece.em * size.font
      const [x, y] = piece.spot(box, pixels / 2)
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
  glass.side = THREE.BackSide
  await renderer.compileAsync(scene, camera)
  glass.side = THREE.DoubleSide
  glass.needsUpdate = true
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
      glass.dispose()
      environment.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
