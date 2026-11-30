import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"

import { highlights, regionOf, toneOf, type Highlight, type Region, type Tone } from "./regions"
import { DEFAULT_TUNING, type DiamondTuning } from "./tuning"

/**
 * The logo's diamond in WebGL (owner, 2026-11-25): its 30 facets, read from
 * the logo SVG, are thick pieces of polished coloured glass that swirl in from
 * behind the camera across the whole hero and lock into the diamond, which
 * rests where the anchor element is (the left column on desktop, the top on
 * phones). Each carousel slide raises one group of facets out of the diamond
 * towards the camera; they keep their size and shape, and nothing fades.
 *
 * The diamond is one rigid, opaque object, at rest tilted towards the light;
 * the depth
 * buffer, not per-object sorting, decides what is in front. Glass here is
 * polished, not see-through: transmission in WebGL shows only what is behind
 * the diamond (the cream backdrop), which would wash out the logo's colours
 * and make raised facets look like holes. The gloss is a clear coat, a studio
 * environment's reflections and bevelled edges that catch the top-right light.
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

const INTRO_S = 2.1
const STAGGER_S = 0.04
const VIEW_AXIS = new THREE.Vector3(0, 0, 1)

type Piece = {
  mesh: THREE.Mesh
  material: THREE.MeshPhysicalMaterial
  /** The outline and colour it is built from, to rebuild it when thickness or edges change. */
  shape: THREE.Shape
  color: THREE.Color
  region: Region
  tone: Tone
  home: THREE.Vector3
  from: THREE.Vector3
  fromRotation: THREE.Quaternion
  delay: number
  /** 0..1, how far towards its raised place. */
  rise: number
}

export type DiamondScene = {
  setHighlight: (highlight: Highlight | null) => void
  /** Applies tuning at once; thickness and edges rebuild the facets. */
  setTuning: (tuning: DiamondTuning) => void
  dispose: () => void
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

export async function createDiamondScene(
  container: HTMLElement,
  anchor: HTMLElement,
  options: {
    svgUrl: string
    reducedMotion: boolean
    onReady: () => void
    onAssembled: () => void
    tuning?: DiamondTuning
  }
): Promise<DiamondScene> {
  const svg = await (await fetch(options.svgUrl)).text()
  let tuning: DiamondTuning = { ...DEFAULT_TUNING, ...options.tuning }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // Keeps hues true under bright reflections (made for product colours).
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.domElement.setAttribute("aria-hidden", "true")
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none"
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = environment
  // Dramatic light from the top right. The facets lie in one plane, which a
  // directional light would light evenly; a point light just in front of the
  // upper right instead falls off across the diamond (bright top right, darker
  // bottom left) and puts its highlight on the upper facets. In logo units,
  // the diamond's centre at the origin. A faint cool fill from the lower left
  // keeps the shadow side's colour; a warm rim from behind lights the bevels.
  const key = new THREE.PointLight(0xffffff, tuning.keyIntensity, 0, 0)
  key.position.set(tuning.keyX, tuning.keyY, tuning.keyZ)
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.22)
  fill.position.set(-2, -1, 1.5)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.6)
  rim.position.set(1.6, 2.2, -2.4)
  scene.add(rim)

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10)
  const diamond = new THREE.Group()
  const pose = () =>
    diamond.rotation.set(-THREE.MathUtils.degToRad(tuning.tiltUp), THREE.MathUtils.degToRad(tuning.tiltRight), 0)
  pose()
  scene.add(diamond)
  // The key light belongs to the diamond's space (its upper right), not the screen's.
  diamond.add(key)

  // A facet's solid, centred on itself so it turns about its own middle; the
  // centre does not depend on the thickness or the edges.
  const facet = (shape: THREE.Shape) => {
    const depth = Math.max(tuning.thickness, 0.5)
    // The bevel stays inside the outline (the seams stay closed) and leaves the
    // facet some flat side.
    const bevel = Math.min(Math.max(tuning.edgeRoundness, 0), depth / 2 - 0.1)
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 3,
      curveSegments: 16,
    })
    // SVG y runs down. Flipping y and z together is a turn, not a mirror, so
    // faces keep their winding and only the sides facing the camera draw:
    // two neighbours' shared edge no longer fights itself.
    geometry.scale(1, -1, -1)
    geometry.translate(-LOGO_W / 2, LOGO_H / 2, depth / 2)
    geometry.computeBoundingBox()
    const home = geometry.boundingBox!.getCenter(new THREE.Vector3())
    geometry.translate(-home.x, -home.y, -home.z)
    geometry.computeVertexNormals()
    return { geometry, home }
  }

  const pieces: Piece[] = []
  for (const path of new SVGLoader().parse(svg).paths) {
    const color = path.color.clone()
    const tone = toneOf(`#${color.getHexString()}`)
    for (const shape of SVGLoader.createShapes(path)) {
      const { geometry, home } = facet(shape)

      // The logo's colour comes from the glass's own glow, which lighting does
      // not shift; a dim lit base and the clear coat add the reflections on top.
      // Polished and reflective: a clear coat, a gem-like index and the
      // environment's reflections; a touch of metal tints them.
      const material = new THREE.MeshPhysicalMaterial({
        color: color.clone().multiplyScalar(tuning.base),
        emissive: color,
        emissiveIntensity: tuning.glow,
        metalness: tuning.metalness,
        roughness: tuning.roughness,
        clearcoat: 1,
        clearcoatRoughness: tuning.clearcoatRoughness,
        ior: 1.8,
        specularIntensity: 1,
        envMapIntensity: tuning.reflections,
      })
      const mesh = new THREE.Mesh(geometry, material)
      diamond.add(mesh)
      pieces.push({
        mesh,
        material,
        shape,
        color,
        // In SVG coordinates (y down), as the regions are defined.
        region: regionOf(home.x + LOGO_W / 2, LOGO_H / 2 - home.y),
        tone,
        home,
        from: new THREE.Vector3(),
        fromRotation: new THREE.Quaternion(),
        delay: 0,
        rise: 0,
      })
    }
  }

  // The camera's axis runs through the diamond's middle, wherever the anchor
  // puts it in the hero: the canvas is a window into a larger view centred on
  // the diamond. So raised facets rise straight up from it, and its tilt turns
  // it about its own middle.
  const frame = { left: 1, right: 1, top: 1, bottom: 1, distance: 1 }
  const fit = () => {
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    renderer.setSize(width, height, false)
    const box = container.getBoundingClientRect()
    const target = anchor.getBoundingClientRect()
    const centreX = target.left - box.left + target.width / 2
    const centreY = target.top - box.top + target.height / 2
    const pixelsPerUnit = Math.max(Math.min(target.height / (LOGO_H * MARGIN), target.width / (LOGO_W * MARGIN)) * tuning.size, 0.01)
    const fullWidth = 2 * Math.max(centreX, width - centreX)
    const fullHeight = 2 * Math.max(centreY, height - centreY)
    camera.aspect = fullWidth / fullHeight
    camera.setViewOffset(fullWidth, fullHeight, fullWidth / 2 - centreX, fullHeight / 2 - centreY, width, height)
    frame.distance = fullHeight / pixelsPerUnit / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    camera.position.set(0, 0, frame.distance)
    // A depth range just around the scene: with the long lens the camera is
    // far away, and a loose range cannot tell close surfaces apart.
    camera.near = frame.distance * 0.05
    camera.far = frame.distance + 400
    camera.updateProjectionMatrix()
    // The hero's edges around the diamond, in its units: where the swirl starts from.
    frame.left = -centreX / pixelsPerUnit
    frame.right = (width - centreX) / pixelsPerUnit
    frame.top = centreY / pixelsPerUnit
    frame.bottom = -(height - centreY) / pixelsPerUnit
  }
  fit()

  // Starts behind the camera, spread over the whole hero, turned every which
  // way; the order is shuffled so the diamond fills in from everywhere at once.
  const order = pieces.map((_, index) => index).sort(() => Math.random() - 0.5)
  order.forEach((pieceIndex, rank) => {
    const piece = pieces[pieceIndex]
    piece.from.set(
      THREE.MathUtils.lerp(frame.left, frame.right, Math.random()),
      THREE.MathUtils.lerp(frame.bottom, frame.top, Math.random()),
      frame.distance * (1.1 + Math.random() * 0.6)
    )
    piece.fromRotation.setFromEuler(
      new THREE.Euler((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7)
    )
    piece.delay = rank * STAGGER_S
  })
  const introEnd = (pieces.length - 1) * STAGGER_S + INTRO_S

  let highlight: Highlight | null = null
  let assembled = false
  let animation = 0
  let onScreen = true
  let last = performance.now()
  const start = last
  const offset = new THREE.Vector3()
  const identity = new THREE.Quaternion()

  const render = (now: number) => {
    animation = requestAnimationFrame(render)
    if (!onScreen) {
      last = now
      return
    }
    const elapsed = options.reducedMotion ? introEnd : (now - start) / 1000
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    // Damped approach to the targets; immediate with reduced motion.
    const follow = options.reducedMotion ? 1 : 1 - Math.exp(-dt * 5)


    for (const piece of pieces) {
      const raised = highlight !== null && highlights(highlight, piece)
      piece.rise += ((raised ? 1 : 0) - piece.rise) * follow

      const t = Math.min(Math.max((elapsed - piece.delay) / INTRO_S, 0), 1)
      const e = easeOutCubic(t)
      // The way in: the start's offset shrinks and unwinds about the view axis.
      offset.copy(piece.from).sub(piece.home).multiplyScalar(1 - e)
      offset.applyAxisAngle(VIEW_AXIS, (1 - e) * 2.4)
      piece.mesh.position.copy(piece.home).add(offset)
      piece.mesh.quaternion.copy(piece.fromRotation).slerp(identity, e)
      piece.mesh.visible = t > 0

      // Raised along the diamond's own axis, so it turns with it; shrunk by
      // exactly what coming closer adds, so it keeps its size.
      const rise = tuning.raisedHeight * piece.rise
      piece.mesh.position.z += rise
      piece.mesh.scale.setScalar((frame.distance - rise) / frame.distance)

    }

    renderer.render(scene, camera)
    if (!assembled && elapsed >= introEnd) {
      assembled = true
      options.onAssembled()
    }
  }

  const resize = new ResizeObserver(fit)
  resize.observe(container)
  resize.observe(anchor)
  // No drawing while the hero is off screen.
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
  })
  intersection.observe(container)

  // For tests and tuning: how many facets each tone and region holds.
  const count = (key: "tone" | "region") =>
    pieces.reduce<Record<string, number>>((counts, piece) => ({ ...counts, [piece[key]]: (counts[piece[key]] ?? 0) + 1 }), {})
  container.dataset.tones = JSON.stringify(count("tone"))
  container.dataset.regions = JSON.stringify(count("region"))

  animation = requestAnimationFrame(render)
  options.onReady()

  return {
    setHighlight: (next) => {
      highlight = next
    },
    setTuning: (next) => {
      const shapeChanged = next.thickness !== tuning.thickness || next.edgeRoundness !== tuning.edgeRoundness
      const sizeChanged = next.size !== tuning.size
      tuning = { ...next }
      pose()
      key.intensity = tuning.keyIntensity
      key.position.set(tuning.keyX, tuning.keyY, tuning.keyZ)
      for (const piece of pieces) {
        piece.material.color.copy(piece.color).multiplyScalar(tuning.base)
        piece.material.emissiveIntensity = tuning.glow
        piece.material.metalness = tuning.metalness
        piece.material.roughness = tuning.roughness
        piece.material.clearcoatRoughness = tuning.clearcoatRoughness
        piece.material.envMapIntensity = tuning.reflections
        if (shapeChanged) {
          piece.mesh.geometry.dispose()
          piece.mesh.geometry = facet(piece.shape).geometry
        }
      }
      if (sizeChanged) fit()
    },
    dispose: () => {
      cancelAnimationFrame(animation)
      resize.disconnect()
      intersection.disconnect()
      for (const piece of pieces) {
        piece.mesh.geometry.dispose()
        piece.material.dispose()
      }
      environment.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
