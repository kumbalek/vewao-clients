import * as THREE from "three"
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"

import { regionOf, type Region } from "./regions"

/**
 * The logo's diamond in WebGL (owner, 2026-11-25): its 30 facets, read from
 * the logo SVG, are thick pieces of glass.
 *
 * The intro (owner, 2026-12-01): the facets fly in from behind the camera and
 * scatter across the hero, drifting, some behind and some in front of three
 * big claims that rise in one after another; when the last has gone they lock
 * into the diamond, which rests where the anchor element is (the left column
 * on desktop, the top on phones), and the carousel appears. Each carousel
 * slide raises one group of facets out of the diamond towards the camera;
 * they keep their size and shape, and nothing fades.
 *
 * The glass is clear, without the logo's colours (owner, 2026-12-01, after
 * the 3D glass effect tutorial's MeshTransmissionMaterial, which is three's
 * physical transmission). Transmission bends only what WebGL itself draws, so
 * the hero's background and the claims are drawn in the scene, exactly where
 * the page has them. Nothing stands behind the finished diamond (owner,
 * 2026-12-01).
 *
 * Its shapes show by what it bends and by what it reflects (owner,
 * 2026-12-01): a polished coat reflects a forest with studio light strips,
 * which glint along the facets' rounded edges as it all slowly circles.
 */

/** The logo's viewBox. */
const LOGO_W = 156.96
const LOGO_H = 198.43
/**
 * A long lens: from far away a raised facet stays over its place instead of
 * spreading out from the diamond's middle, and keeps its size.
 */
const FOV = 14
/** Room around the diamond inside its anchor. */
const MARGIN = 1.12

// The look the owner settled on with the tuning panel (2026-12-01), now
// fixed; lengths in logo units (the diamond is 198 tall).
/** The resting pose, turned right and tipped up, in degrees; its size in the anchor, 1 = as fitted. */
const TILT_RIGHT = 20
const TILT_UP = 10
const SIZE = 1.1
/** Each facet's thickness and its rounded edges, the glass's lenses (they bend the text). */
const THICKNESS = 17
const EDGE_ROUNDNESS = 1.7
/** How far a raised facet rises towards the camera. */
const RAISED_HEIGHT = 57
/** The studio circles this many degrees round, once a minute, so the glints glide along the edges. */
const REFLECTION_SWAY = 15
const REFLECTION_PERIOD_S = 60
/** The reflections' grey walls if the forest fails to load (0 black, 1 white): dark edges. */
const WALLS = 0.15
/** How far the scattered facets drift. */
const DRIFT = 8

// Performance (owner, 2026-12-01: dropped frames on a fast machine, and the
// page must not wait for the diamond).
/**
 * The see-through glass draws what lies behind it into a texture of its own
 * every frame, most of the hero's GPU time (5.5 ms of 6 on an M4 Pro at 2x).
 * At half the resolution it looks the same and costs half (owner,
 * 2026-12-01: a quarter showed).
 */
const TRANSMISSION_SCALE = 0.5
/**
 * Frames a second: at most 60 while anything moves (a 120 Hz screen would
 * draw 120, and the whole page dropped to 60 with it); at rest only the
 * reflections circle, slowly, so 30 are plenty. With reduced motion nothing
 * moves at rest: it draws only on a change.
 */
const MOVING_FPS = 60
const RESTING_FPS = 30
/** The widest claim's share of the hero's width, and how long the last claim stays to be read. */
const CLAIM_WIDTH = 0.8
const CLAIM_HOLD_S = 1.08

/**
 * The backdrop's distance behind the diamond, in logo units, beyond the
 * farthest facet scattered behind the claims. It is sized to fill the view
 * whatever the distance, which changes nothing in the picture.
 */
const BACKDROP_DEPTH = 400
/** The scattered facets' depths behind the claims and in front of them (the claims stand at 0). */
const BEHIND: [number, number] = [-230, -60]
const IN_FRONT: [number, number] = [40, 160]

// The intro's timing, in seconds (owner, 2026-12-01): the facets fly in and
// go home twice as fast as at first, the claims rise in and out 25% faster.
const FLY_IN_S = 0.9
const FLY_IN_STAGGER_S = 0.015
const WORD_IN_S = 0.72
const WORD_OUT_S = 0.48
const WORD_STAGGER_S = 0.072
/** The claims before the last are read in this share of its time (owner, 2026-12-01: 15% shorter). */
const EARLIER_HOLD = 0.85
/**
 * The overlaps, snappy (owner, 2026-12-01): the first claim starts rising
 * this long before the last facet has flown in, and the facets head home this
 * long before the last claim has gone...
 */
const OVERLAP_S = 0.6
/**
 * ...and each next claim this long before the one before has gone (0.6 s
 * crowded them); in two lines (phones) only once it has gone (owner,
 * 2026-12-01), as the second line leaving upwards crossed the next claim's
 * first line rising into its place.
 */
const CLAIM_OVERLAP_S = 0.4
/** The scattered facets drift and turn a quarter as fast as at first (owner, 2026-12-01: halved twice). */
const DRIFT_SLOWNESS = 4
/**
 * The claims' safe zone (owner, 2026-12-01: a facet straight over the text
 * makes it unreadable): a facet in front of them may reach into their block
 * by this share of its radius at most, its drift included; else it lies behind.
 */
const SAFE_OVERLAP = 0.3
const ASSEMBLE_S = 1.1
const ASSEMBLE_STAGGER_S = 0.0125

/** Below this hero width (a phone held upright) each claim takes two lines (owner, 2026-12-01). */
const TWO_LINES_BELOW = 640
const LINE_HEIGHT = 1.1

/**
 * Layers: the backdrop and the facets behind the claims on one, the claims
 * and the facets in front of them on the other. While the claims run, the
 * first is drawn into a picture the second stands on: in one picture the
 * facets behind would bend the claims in front of them.
 */
const BACK_LAYER = 1
const FRONT_LAYER = 2

const VIEW_AXIS = new THREE.Vector3(0, 0, 1)

type Piece = {
  mesh: THREE.Mesh
  region: Region
  home: THREE.Vector3
  /** Where it flies in from, behind the camera, in the view's space. */
  from: THREE.Vector3
  fromRotation: THREE.Quaternion
  /**
   * Its place while the claims run: across the hero (x from its left, y from
   * its top, both 0..1) and its depth, behind the claims or in front of them.
   */
  spot: THREE.Vector3
  /** Whether it would lie in front (random; the safe zone may say no), and how deep within its range (0..1). */
  front: boolean
  depth: number
  behind: boolean
  /** Its turn there, and its drift's six random numbers (phases and periods). */
  turn: THREE.Euler
  drift: number[]
  /** Its turns, in the shuffled orders of flying in and of going home. */
  flyInRank: number
  assembleRank: number
  /** 0..1, how far towards its raised place. */
  rise: number
}

/** A word of a claim: a plane cut out of its own canvas, which rises into its box and out of it. */
type Word = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  /** Its claim, and its place in it. */
  claim: number
  index: number
}

/** The intro, in seconds on its clock. */
type Timeline = {
  claimIn: number[]
  claimOut: number[]
  /** When the last claim has gone: from then on one picture. */
  claimsEnd: number
  assemble: number
  assembled: number
  /** Everything at rest (reduced motion starts here). */
  end: number
}

export type DiamondScene = {
  /** The section to raise, or none. */
  setHighlight: (highlight: Region | null) => void
  /** Plays the intro again from the start; not with reduced motion. */
  replay: () => void
  dispose: () => void
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeInCubic = (t: number) => t * t * t
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)

/**
 * Where a word stands in its box: 1 below it (hidden), 0 in place, -1 above
 * it (gone). It rises in from `rise` and on out from `leave`.
 */
const wordShift = (t: number, rise: number, leave: number) =>
  t < leave ? 1 - easeOutCubic(clamp01((t - rise) / WORD_IN_S)) : -easeInCubic(clamp01((t - leave) / WORD_OUT_S))

/** Indexes 0..count-1 in random order. */
const shuffled = (count: number) => Array.from({ length: count }, (_, index) => index).sort(() => Math.random() - 0.5)

/** A pause between the scene's heavy steps, so the page handles clicks, scrolling and its own work in between. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/**
 * What the glass reflects: a forest all around (owner, 2026-12-01: plants
 * off screen; Poly Haven's "Mossy Forest", CC0, shrunk to 256 x 128: it only
 * marks the reflections), or if it fails to load, walls of one grey; and
 * bright studio strips around the diamond, brighter than white
 * (the environment is HDR). The front faces mostly see through; the rounded
 * edges, turned every way, catch a strip somewhere, and at a glancing angle
 * reflect the forest or the walls, which outlines the facets.
 */
function studio(forest: THREE.Texture | null) {
  const room = new THREE.Scene()
  if (forest) {
    // Mirrored so its inside shows the photo the right way round.
    const sphere = new THREE.SphereGeometry(20, 64, 32).scale(-1, 1, 1)
    room.add(new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ map: forest })))
  } else {
    const wall = new THREE.MeshBasicMaterial({ side: THREE.BackSide })
    wall.color.setScalar(WALLS)
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), wall))
  }
  const strip = (width: number, height: number, intensity: number, x: number, y: number, z: number) => {
    const light = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    light.color.setScalar(intensity)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), light)
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  // A wide softbox above, a tall strip at the front right, a thinner one at
  // the left, and a low bar in front for the lower edges.
  strip(14, 3, 4, 0, 9, 2)
  strip(1.2, 14, 6, 9, 1, 4)
  strip(0.8, 14, 3, -9, 0, 3)
  strip(10, 0.8, 3, 0, -6, 8)
  return room
}

/** The colour the hero sits on: the first ancestor's own background colour, else white. */
function pageColour(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor
    if (colour && colour !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(colour)) return colour
  }
  return "#ffffff"
}

export async function createDiamondScene(
  container: HTMLElement,
  anchor: HTMLElement,
  options: {
    svgUrl: string
    /** The forest the glass reflects, an equirectangular HDR. */
    forestUrl: string
    /** The intro's claims, in order. */
    claims: string[]
    /** The element whose font and colour the claims take. */
    text: HTMLElement
    /** Plays the intro; without it (played on an earlier visit) the diamond rests from the start. */
    intro: boolean
    /** No intro and no circling reflections: the diamond at rest, still. */
    reducedMotion: boolean
    /** The first picture is on the canvas (shaders compiled, reflections ready). */
    onReady: () => void
    onAssembled: () => void
  }
): Promise<DiamondScene> {
  // The forest starts loading with the rest; if it fails, the walls instead.
  const forestLoad = new HDRLoader().loadAsync(options.forestUrl).catch(() => null)
  // The facets' outlines, and the page's font, which the claims are painted in.
  const [svg] = await Promise.all([fetch(options.svgUrl).then((response) => response.text()), document.fonts.ready])

  // Multisampled on every screen: without it the facets' edges flicker like a
  // saw as the reflections circle, even at 2x (owner, 2026-12-01).
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.transmissionResolutionScale = TRANSMISSION_SCALE
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // No tone mapping: through clear glass the backdrop must keep the page's
  // own colours (neutral tone mapping whitened the cream inside the diamond).
  renderer.domElement.setAttribute("aria-hidden", "true")
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none"
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  // The reflections, built once with the forest in them (it is small, so the
  // glass waits for it rather than changing from the walls as it shows).
  const forest = await forestLoad
  await breathe()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = studio(forest)
  // Sharp (no blur): polished glass shows the strips' edges.
  const environment = pmrem.fromScene(room, 0)
  scene.environment = environment.texture
  // All of it is in the environment now.
  room.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose()
      object.material.dispose()
    }
  })
  forest?.dispose()
  pmrem.dispose()
  await breathe()
  // The studio circles on its own (owner, 2026-12-01: not with the pointer,
  // which phones lack), from a random moment so every visit starts elsewhere;
  // in seconds, counted only while it draws. Still with reduced motion.
  let swayTime = Math.random() * 100
  // A faint cool fill from the lower left keeps the shadow side's colour; a
  // warm rim from behind lights the bevels.
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.22)
  fill.position.set(-2, -1, 1.5)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.6)
  rim.position.set(1.6, 2.2, -2.4)
  scene.add(rim)
  // Lights shine in both layers.
  for (const lamp of [fill, rim]) lamp.layers.enableAll()

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10)
  const diamond = new THREE.Group()
  diamond.rotation.set(-THREE.MathUtils.degToRad(TILT_UP), THREE.MathUtils.degToRad(TILT_RIGHT), 0)
  scene.add(diamond)

  // The hero's colour behind everything, opaque, so the glass has something to bend.
  const backdropMaterial = new THREE.MeshBasicMaterial()
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backdropMaterial)
  backdrop.layers.set(BACK_LAYER)
  scene.add(backdrop)
  // The picture of the back layer while the claims run; sRGB keeps 8 bits enough.
  const behind = new THREE.WebGLRenderTarget(1, 1, { samples: 4, colorSpace: THREE.SRGBColorSpace })
  let layered = false
  // A frame is due whatever the pace: a new size, a new font.
  let due = true
  const bufferSize = new THREE.Vector2()

  const pixelRatio = () => Math.min(window.devicePixelRatio, 2)

  // Clear glass, one material for every facet: polished, bending the light
  // by the facets' rounded edges and their tilt, with a coat that reflects
  // the studio on top.
  const glass = new THREE.MeshPhysicalMaterial({
    // A breath of the logo's gold (#cdac6d at 5%) in everything it lets through; white is clear.
    color: new THREE.Color(0xffffff).lerp(new THREE.Color(0xcdac6d), 0.05),
    metalness: 0,
    roughness: 0,
    transmission: 1,
    // How far the light travels inside: the bend.
    thickness: 40,
    ior: 1.2,
    // Colour fringes.
    dispersion: 3.1,
    envMapIntensity: 0.9,
    specularIntensity: 1,
    // At index 1.2 glass reflects almost nothing; the coat reflects as glass of 1.5 does.
    clearcoat: 1,
    clearcoatRoughness: 0,
    // Both sides: the back faces are drawn into what the front faces bend.
    side: THREE.DoubleSide,
  })

  // A facet's solid, centred on itself so it turns about its own middle. The
  // bevel stays inside the outline, so the seams stay closed.
  const facet = (shape: THREE.Shape) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: THICKNESS - 2 * EDGE_ROUNDNESS,
      bevelEnabled: true,
      bevelThickness: EDGE_ROUNDNESS,
      bevelSize: EDGE_ROUNDNESS,
      bevelOffset: -EDGE_ROUNDNESS,
      bevelSegments: 3,
      curveSegments: 16,
    })
    // SVG y runs down. Flipping y and z together is a turn, not a mirror, so
    // faces keep their winding and only the sides facing the camera draw:
    // two neighbours' shared edge no longer fights itself.
    geometry.scale(1, -1, -1)
    geometry.translate(-LOGO_W / 2, LOGO_H / 2, THICKNESS / 2)
    geometry.computeBoundingBox()
    const home = geometry.boundingBox!.getCenter(new THREE.Vector3())
    geometry.translate(-home.x, -home.y, -home.z)
    geometry.computeVertexNormals()
    return { geometry, home }
  }

  const pieces: Piece[] = []
  for (const path of new SVGLoader().parse(svg).paths) {
    for (const shape of SVGLoader.createShapes(path)) {
      const { geometry, home } = facet(shape)
      const mesh = new THREE.Mesh(geometry, glass)
      diamond.add(mesh)
      pieces.push({
        mesh,
        // In SVG coordinates (y down), as the regions are defined.
        region: regionOf(home.x + LOGO_W / 2, LOGO_H / 2 - home.y),
        home,
        from: new THREE.Vector3(),
        fromRotation: new THREE.Quaternion(),
        spot: new THREE.Vector3(),
        front: false,
        depth: 0,
        behind: true,
        turn: new THREE.Euler(),
        drift: [],
        flyInRank: 0,
        assembleRank: 0,
        rise: 0,
      })
    }
  }
  await breathe()

  // The camera's axis runs through the diamond's middle, wherever the anchor
  // puts it in the hero: the canvas is a window into a larger view centred on
  // the diamond. So raised facets rise straight up from it, and its tilt turns
  // it about its own middle.
  const frame = { left: 1, right: 1, top: 1, bottom: 1, distance: 1, pixelsPerUnit: 1 }
  /** How much larger a thing at depth z must be to look as large as at depth 0. */
  const grow = (z: number) => (frame.distance - z) / frame.distance

  // The words: planes cut out of their own canvases, opaque, so the glass in
  // front of them bends them as it bends the backdrop.
  const wordQuad = new THREE.PlaneGeometry(1, 1)
  const measurer = document.createElement("canvas").getContext("2d")
  let words: Word[] = []
  /** The block the widest and tallest claim takes, in the hero's pixels: the safe zone. */
  let claimZone: { left: number; right: number; top: number; bottom: number } | null = null

  /**
   * A word, `left` and `baseline` in the hero's pixels, at depth z: its box
   * holds the glyphs with the háčky and čárky, drawn at the screen's
   * resolution, so a pixel of it lands on a pixel of the page.
   */
  const addWord = (text: string, font: string, colour: string, left: number, baseline: number, z: number, claim: number, index: number) => {
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!context) return
    context.font = font
    const metrics = context.measureText(text)
    const pad = 2
    const x0 = Math.min(0, -metrics.actualBoundingBoxLeft) - pad
    const x1 = Math.max(metrics.width, metrics.actualBoundingBoxRight) + pad
    const ascent = Math.max(metrics.fontBoundingBoxAscent || 0, metrics.actualBoundingBoxAscent) + pad
    const descent = Math.max(metrics.fontBoundingBoxDescent || 0, metrics.actualBoundingBoxDescent) + pad
    const ratio = pixelRatio()
    canvas.width = Math.ceil((x1 - x0) * ratio)
    canvas.height = Math.ceil((ascent + descent) * ratio)
    // Sizing the canvas reset the context.
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.font = font
    context.fillStyle = colour
    context.textBaseline = "alphabetic"
    context.fillText(text, -x0, ascent)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter
    texture.generateMipmaps = false
    // Cut out rather than blended: it stays in the opaque pass, which is what
    // the glass bends; with multisampling the cut edges stay smooth.
    const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, alphaToCoverage: true })
    const mesh = new THREE.Mesh(wordQuad, material)
    // Its box in the hero's pixels, then in logo units at its depth.
    const width = canvas.width / ratio
    const height = canvas.height / ratio
    const centreX = left + x0 + width / 2
    const centreY = baseline - ascent + height / 2
    const unit = grow(z) / frame.pixelsPerUnit
    mesh.scale.set(width * unit, height * unit, 1)
    mesh.position.set(frame.left * grow(z) + centreX * unit, frame.top * grow(z) - centreY * unit, z)
    mesh.layers.set(FRONT_LAYER)
    mesh.visible = false
    scene.add(mesh)
    words.push({ mesh, claim, index })
  }

  /**
   * The claims, centred in the hero, all in one size: the widest line spans
   * the owner's share of its width (80%); on phones each in two lines, broken
   * where the halves come out most even.
   */
  const layoutClaims = (width: number, height: number) => {
    claimZone = null
    if (!measurer || !options.claims.length) return
    const style = getComputedStyle(options.text)
    const fontAt = (size: number) => `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`
    const measure = (text: string) => measurer.measureText(text).width
    measurer.font = fontAt(100)
    const split = (claim: string) => {
      const parts = claim.split(" ")
      let best = [claim]
      let widest = Infinity
      for (let at = 1; at < parts.length; at++) {
        const pair = [parts.slice(0, at).join(" "), parts.slice(at).join(" ")]
        const wider = Math.max(...pair.map(measure))
        if (wider < widest) {
          widest = wider
          best = pair
        }
      }
      return best
    }
    const claims = options.claims.map((claim) => (width < TWO_LINES_BELOW ? split(claim) : [claim]))
    const widest = Math.max(...claims.flat().map(measure), 1)
    const rows = Math.max(...claims.map((lines) => lines.length))
    const size = Math.min(CLAIM_WIDTH * width * (100 / widest), (height * 0.7) / (rows * LINE_HEIGHT))
    const font = fontAt(size)
    measurer.font = font
    const metrics = measurer.measureText("ÁÝgj")
    const ascent = metrics.fontBoundingBoxAscent || size * 0.8
    const descent = metrics.fontBoundingBoxDescent || size * 0.2
    const lineHeight = size * LINE_HEIGHT
    const blockWidth = (widest * size) / 100
    const blockHeight = rows * lineHeight
    claimZone = {
      left: (width - blockWidth) / 2,
      right: (width + blockWidth) / 2,
      top: (height - blockHeight) / 2,
      bottom: (height + blockHeight) / 2,
    }
    claims.forEach((lines, claim) => {
      const top = height / 2 - (lines.length * lineHeight) / 2
      let index = 0
      lines.forEach((line, row) => {
        const baseline = top + row * lineHeight + (lineHeight - ascent - descent) / 2 + ascent
        const left = width / 2 - measure(line) / 2
        const parts = line.split(" ")
        parts.forEach((word, at) => {
          const before = at ? measure(parts.slice(0, at).join(" ") + " ") : 0
          addWord(word, font, style.color, left + before, baseline, 0, claim, index++)
        })
      })
    })
  }

  const layoutWords = (width: number, height: number) => {
    for (const word of words) {
      scene.remove(word.mesh)
      word.mesh.material.map?.dispose()
      word.mesh.material.dispose()
    }
    words = []
    layoutClaims(width, height)
  }

  /**
   * In front of the claims or behind them: a facet that would lie in front
   * goes behind when it reaches into the safe zone more than slightly. Its
   * reach is its bounding circle at its size on screen (turned any way, it
   * stays inside), grown by how far it drifts.
   */
  const separate = () => {
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    for (const piece of pieces) {
      const z = THREE.MathUtils.lerp(IN_FRONT[0], IN_FRONT[1], piece.depth)
      let front = piece.front
      if (front && claimZone) {
        const geometry = piece.mesh.geometry
        if (!geometry.boundingSphere) geometry.computeBoundingSphere()
        const pixels = frame.pixelsPerUnit / grow(z)
        const radius = (geometry.boundingSphere?.radius ?? 0) * pixels
        const x = piece.spot.x * width
        const y = piece.spot.y * height
        const clear = Math.hypot(
          Math.max(claimZone.left - x, 0, x - claimZone.right),
          Math.max(claimZone.top - y, 0, y - claimZone.bottom)
        )
        front = clear >= radius * (1 - SAFE_OVERLAP) + Math.SQRT2 * DRIFT * pixels
      }
      piece.behind = !front
      piece.spot.z = front ? z : THREE.MathUtils.lerp(BEHIND[0], BEHIND[1], piece.depth)
      piece.mesh.layers.set(front ? FRONT_LAYER : BACK_LAYER)
    }
  }

  const fit = () => {
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    renderer.setSize(width, height, false)
    renderer.getDrawingBufferSize(bufferSize)
    behind.setSize(bufferSize.x, bufferSize.y)
    const box = container.getBoundingClientRect()
    const target = anchor.getBoundingClientRect()
    const centreX = target.left - box.left + target.width / 2
    const centreY = target.top - box.top + target.height / 2
    const pixelsPerUnit = Math.max(Math.min(target.height / (LOGO_H * MARGIN), target.width / (LOGO_W * MARGIN)) * SIZE, 0.01)
    const fullWidth = 2 * Math.max(centreX, width - centreX)
    const fullHeight = 2 * Math.max(centreY, height - centreY)
    camera.aspect = fullWidth / fullHeight
    camera.setViewOffset(fullWidth, fullHeight, fullWidth / 2 - centreX, fullHeight / 2 - centreY, width, height)
    frame.distance = fullHeight / pixelsPerUnit / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    frame.pixelsPerUnit = pixelsPerUnit
    camera.position.set(0, 0, frame.distance)
    // A depth range just around the scene: with the long lens the camera is
    // far away, and a loose range cannot tell close surfaces apart.
    camera.near = frame.distance * 0.05
    camera.far = frame.distance + BACKDROP_DEPTH + 100
    camera.updateProjectionMatrix()
    // The hero's edges around the diamond, in its units at depth 0.
    frame.left = -centreX / pixelsPerUnit
    frame.right = (width - centreX) / pixelsPerUnit
    frame.top = centreY / pixelsPerUnit
    frame.bottom = -(height - centreY) / pixelsPerUnit

    // The backdrop fills the view at its depth: the hero's rectangle, grown
    // by perspective, so a pixel of it lands on the same pixel of the page.
    const backdropGrow = grow(-BACKDROP_DEPTH)
    backdrop.position.set(((frame.left + frame.right) / 2) * backdropGrow, ((frame.top + frame.bottom) / 2) * backdropGrow, -BACKDROP_DEPTH)
    backdrop.scale.set((frame.right - frame.left) * backdropGrow, (frame.top - frame.bottom) * backdropGrow, 1)
    backdropMaterial.color.set(pageColour(container))
    layoutWords(width, height)
    // The safe zone moved with the claims.
    separate()
    due = true
  }
  fit()
  await breathe()
  // A font that arrives later is painted again.
  const repaint = () => {
    layoutWords(container.clientWidth || 1, container.clientHeight || 1)
    due = true
  }
  document.fonts.addEventListener("loadingdone", repaint)

  /**
   * The intro's places: shuffled cells of a grid over the hero, one facet
   * each, so they spread evenly; about half would lie in front of the claims,
   * which the safe zone thins out around the text. They fly in from behind
   * the camera, turned every which way, and go home in another random order.
   */
  const scatter = () => {
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    const columns = Math.max(Math.round(Math.sqrt((pieces.length * width) / height)), 1)
    const rows = Math.ceil(pieces.length / columns)
    const cells = shuffled(columns * rows)
    pieces.forEach((piece, index) => {
      const cell = cells[index]
      const x = ((cell % columns) + 0.15 + Math.random() * 0.7) / columns
      const y = (Math.floor(cell / columns) + 0.15 + Math.random() * 0.7) / rows
      piece.spot.set(0.03 + x * 0.94, 0.04 + y * 0.92, 0)
      piece.front = Math.random() < 0.55
      piece.depth = Math.random()
      piece.turn.set((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * Math.PI * 2)
      piece.drift = Array.from({ length: 6 }, () => Math.random())
      piece.from.set(
        THREE.MathUtils.lerp(frame.left, frame.right, Math.random()),
        THREE.MathUtils.lerp(frame.bottom, frame.top, Math.random()),
        frame.distance * (1.1 + Math.random() * 0.6)
      )
      piece.fromRotation.setFromEuler(
        new THREE.Euler((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7)
      )
    })
    shuffled(pieces.length).forEach((pieceIndex, rank) => (pieces[pieceIndex].flyInRank = rank))
    shuffled(pieces.length).forEach((pieceIndex, rank) => (pieces[pieceIndex].assembleRank = rank))
    separate()
  }
  scatter()

  // The claims one after another, each word rising in a little after the one
  // before, held to be read, and rising on out; the facets go home as the
  // last one leaves.
  const wordCounts = options.claims.map((claim) => claim.split(" ").length)
  const plan = (): Timeline => {
    const claimIn: number[] = []
    const claimOut: number[] = []
    const flownIn = (pieces.length - 1) * FLY_IN_STAGGER_S + FLY_IN_S
    const claimOverlap = (container.clientWidth || 1) < TWO_LINES_BELOW ? 0 : CLAIM_OVERLAP_S
    let at = Math.max(flownIn - OVERLAP_S, 0)
    let claimsEnd = 0
    wordCounts.forEach((count, index) => {
      const spread = (count - 1) * WORD_STAGGER_S
      const hold = index < wordCounts.length - 1 ? CLAIM_HOLD_S * EARLIER_HOLD : CLAIM_HOLD_S
      claimIn.push(at)
      const out = at + WORD_IN_S + spread + hold
      claimOut.push(out)
      claimsEnd = out + spread + WORD_OUT_S
      at = claimsEnd - claimOverlap
    })
    const assemble = Math.max(claimsEnd - OVERLAP_S, flownIn)
    const assembled = assemble + (pieces.length - 1) * ASSEMBLE_STAGGER_S + ASSEMBLE_S
    return { claimIn, claimOut, claimsEnd, assemble, assembled, end: assembled + 1 }
  }
  // Planned for the hero's width as it starts; a replay plans again.
  let timeline = plan()

  let highlight: Region | null = null
  let assembled = false
  let drawn = false
  let animation = 0
  let onScreen = true
  let last = performance.now()
  // The intro's clock runs only while the hero is drawn, so it waits for the
  // visitor. Without the intro (played before, or reduced motion) and once it
  // is over, the diamond rests at its end.
  let playing = options.intro && !options.reducedMotion
  let clock = 0
  const place = new THREE.Vector3()
  const offset = new THREE.Vector3()
  const turn = new THREE.Quaternion()
  const start = new THREE.Quaternion()
  const inverse = new THREE.Quaternion()
  const identity = new THREE.Quaternion()
  const euler = new THREE.Euler()

  /** A scattered facet at time t, drifting slowly about its spot, in the view's space. */
  const floating = (piece: Piece, t: number) => {
    const [a, b, c, d, e, f] = piece.drift
    const wave = (period: number, phase: number) => Math.sin((t / (period * DRIFT_SLOWNESS) + phase) * Math.PI * 2)
    const z = piece.spot.z + DRIFT * 0.6 * wave(10 + 4 * f, c)
    const scale = grow(z)
    place.set(
      THREE.MathUtils.lerp(frame.left, frame.right, piece.spot.x) * scale + DRIFT * wave(9 + 4 * d, a),
      THREE.MathUtils.lerp(frame.top, frame.bottom, piece.spot.y) * scale + DRIFT * wave(8 + 4 * e, b),
      z
    )
    euler.set(piece.turn.x + 0.2 * wave(11 + 3 * e, c), piece.turn.y + 0.2 * wave(12 + 3 * f, a), piece.turn.z + 0.15 * wave(13 + 3 * d, b))
    turn.setFromEuler(euler)
  }

  const render = (now: number) => {
    animation = requestAnimationFrame(render)
    if (!onScreen) {
      last = now
      return
    }
    // A frame only when one is due at the pace, give or take half a frame of
    // a fast screen (60 on 60 and 120 Hz screens, 72 on 144 Hz).
    const settling = pieces.some((piece) => piece.rise !== (piece.region === highlight ? 1 : 0))
    const fps = playing || settling || due ? MOVING_FPS : options.reducedMotion ? 0 : RESTING_FPS
    if (!fps || now - last < 1000 / fps - 4) return
    due = false
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    if (playing) clock += dt
    if (playing && clock >= timeline.end) playing = false
    const t = playing ? clock : timeline.end
    // Damped approach to the targets; immediate with reduced motion.
    const follow = options.reducedMotion ? 1 : 1 - Math.exp(-dt * 5)
    // Round a circle at an even pace, never back and forth (owner,
    // 2026-12-01), so the glints keep gliding one way along the edges.
    if (!options.reducedMotion) swayTime += dt
    const sway = (swayTime / REFLECTION_PERIOD_S) * Math.PI * 2
    scene.environmentRotation.set(
      THREE.MathUtils.degToRad(Math.sin(sway) * REFLECTION_SWAY),
      THREE.MathUtils.degToRad(Math.cos(sway) * REFLECTION_SWAY),
      0
    )

    inverse.copy(diamond.quaternion).invert()
    for (const piece of pieces) {
      const target = piece.region === highlight ? 1 : 0
      piece.rise += (target - piece.rise) * follow
      // Close enough is there, so it comes to rest.
      if (Math.abs(target - piece.rise) < 0.001) piece.rise = target

      const flyIn = piece.flyInRank * FLY_IN_STAGGER_S
      const home = clamp01((t - timeline.assemble - piece.assembleRank * ASSEMBLE_STAGGER_S) / ASSEMBLE_S)
      piece.mesh.visible = t >= flyIn
      if (home >= 1) {
        piece.mesh.position.copy(piece.home)
        piece.mesh.quaternion.identity()
      } else {
        floating(piece, t)
        // Flying in: the offset from behind the camera shrinks and unwinds about the view axis.
        const arrived = easeOutCubic(clamp01((t - flyIn) / FLY_IN_S))
        if (arrived < 1) {
          offset.copy(piece.from).sub(place).multiplyScalar(1 - arrived).applyAxisAngle(VIEW_AXIS, (1 - arrived) * 2.4)
          place.add(offset)
          turn.copy(start.copy(piece.fromRotation).slerp(turn, arrived))
        }
        // Into the diamond's own space, which is turned to its pose.
        place.applyQuaternion(inverse)
        turn.premultiply(inverse)
        // Going home: the offset shrinks, swinging round the diamond's axis on the way.
        const e = easeInOutCubic(home)
        offset.copy(place).sub(piece.home).multiplyScalar(1 - e).applyAxisAngle(VIEW_AXIS, Math.sin(Math.PI * e) * 0.8)
        piece.mesh.position.copy(piece.home).add(offset)
        piece.mesh.quaternion.copy(turn).slerp(identity, e)
      }

      // Raised along the diamond's own axis, so it turns with it; shrunk by
      // exactly what coming closer adds, so it keeps its size.
      const rise = RAISED_HEIGHT * piece.rise
      piece.mesh.position.z += rise
      piece.mesh.scale.setScalar((frame.distance - rise) / frame.distance)
    }

    for (const word of words) {
      const stagger = word.index * WORD_STAGGER_S
      const rise = timeline.claimIn[word.claim] + stagger
      const leave = timeline.claimOut[word.claim] + stagger
      const shift = wordShift(t, rise, leave)
      word.mesh.visible = t >= rise && shift > -1
      // The box stays; the word slides through it (the texture's edges are clear).
      word.mesh.material.map!.offset.y = shift
    }

    if (t < timeline.claimsEnd) {
      // The backdrop and the facets behind the claims, into a picture...
      camera.layers.set(BACK_LAYER)
      renderer.setRenderTarget(behind)
      renderer.render(scene, camera)
      // ...which the claims and the facets in front stand on, so this glass bends all of it.
      camera.layers.set(FRONT_LAYER)
      scene.background = behind.texture
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      scene.background = null
      layered = true
    } else {
      if (layered) {
        // The picture's memory goes with the claims; a replay makes it again.
        behind.dispose()
        layered = false
      }
      camera.layers.set(BACK_LAYER)
      camera.layers.enable(FRONT_LAYER)
      renderer.render(scene, camera)
    }

    // The page's loader gives way only now, with the glass on the canvas.
    if (!drawn) {
      drawn = true
      options.onReady()
    }
    if (!assembled && t >= timeline.assembled) {
      assembled = true
      options.onAssembled()
    }
  }

  // The shaders compile in the background (KHR_parallel_shader_compile)
  // instead of stalling the first frame (0.3 s): for the canvas, for render
  // targets (the transmission's texture, the claims' back layer), and the
  // glass's back faces, which the transmission draws into its texture.
  camera.layers.enableAll()
  await renderer.compileAsync(scene, camera)
  const probe = new THREE.WebGLRenderTarget(1, 1)
  renderer.setRenderTarget(probe)
  await renderer.compileAsync(scene, camera)
  glass.side = THREE.BackSide
  await renderer.compileAsync(scene, camera)
  glass.side = THREE.DoubleSide
  // three keeps the program it prepared last until the material says it changed.
  glass.needsUpdate = true
  renderer.setRenderTarget(null)
  probe.dispose()

  const resize = new ResizeObserver(fit)
  resize.observe(container)
  resize.observe(anchor)
  // No drawing while the hero is off screen.
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    due = true
  })
  intersection.observe(container)

  // For tests: how many facets each section holds.
  container.dataset.regions = JSON.stringify(
    pieces.reduce<Record<string, number>>((counts, piece) => ({ ...counts, [piece.region]: (counts[piece.region] ?? 0) + 1 }), {})
  )

  animation = requestAnimationFrame(render)

  return {
    setHighlight: (next) => {
      highlight = next
    },
    replay: () => {
      if (options.reducedMotion) return
      timeline = plan()
      playing = true
      clock = 0
      assembled = false
      highlight = null
      for (const piece of pieces) piece.rise = 0
      scatter()
    },
    dispose: () => {
      cancelAnimationFrame(animation)
      resize.disconnect()
      intersection.disconnect()
      document.fonts.removeEventListener("loadingdone", repaint)
      for (const piece of pieces) piece.mesh.geometry.dispose()
      for (const word of words) {
        word.mesh.material.map?.dispose()
        word.mesh.material.dispose()
      }
      wordQuad.dispose()
      glass.dispose()
      backdrop.geometry.dispose()
      backdropMaterial.dispose()
      behind.dispose()
      environment.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
