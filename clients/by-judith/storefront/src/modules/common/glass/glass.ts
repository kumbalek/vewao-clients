import * as THREE from "three"
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js"

/**
 * The site's glass (owner, 2026-12-01, the diamond hero; 2026-12-02 shared
 * with the diamond headlines): one clear material, the studio it reflects and
 * the lights on it, so every glass piece on the site is the same glass.
 */

/** The forest the glass reflects: an equirectangular HDR (Poly Haven's "Mossy Forest", CC0, 256 x 128). */
export const FOREST_URL = "/mossy_forest_256.hdr"
/** The reflections' grey walls if the forest fails to load (0 black, 1 white): dark edges. */
const WALLS = 0.15

/** The forest's texture, or null when it cannot be loaded (the walls stand in). */
export function loadForest(
  url: string = FOREST_URL
): Promise<THREE.Texture | null> {
  return new HDRLoader().loadAsync(url).catch(() => null)
}

/**
 * What the glass reflects: a forest all around (owner, 2026-12-01: plants
 * off screen; it only marks the reflections), or if it fails to load, walls
 * of one grey; and bright studio strips around, brighter than white (the
 * environment is HDR). The front faces mostly see through; the edges, turned
 * every way, catch a strip somewhere, and at a glancing angle reflect the
 * forest or the walls, which outlines the facets.
 */
function studio(forest: THREE.Texture | null) {
  const room = new THREE.Scene()
  if (forest) {
    // Mirrored so its inside shows the photo the right way round.
    const sphere = new THREE.SphereGeometry(20, 64, 32).scale(-1, 1, 1)
    room.add(
      new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ map: forest }))
    )
  } else {
    const wall = new THREE.MeshBasicMaterial({ side: THREE.BackSide })
    wall.color.setScalar(WALLS)
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), wall))
  }
  const strip = (
    width: number,
    height: number,
    intensity: number,
    x: number,
    y: number,
    z: number
  ) => {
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

/**
 * The studio as the scene's environment, built once; the forest's texture
 * and the build's helpers are let go of, all of it being in the result.
 * Sharp (no blur): polished glass shows the strips' edges.
 */
export function studioEnvironment(
  renderer: THREE.WebGLRenderer,
  forest: THREE.Texture | null
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = studio(forest)
  const environment = pmrem.fromScene(room, 0)
  room.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose()
      object.material.dispose()
    }
  })
  forest?.dispose()
  pmrem.dispose()
  return environment
}

/**
 * Clear glass: polished, bending the light by its edges and tilt, with a coat
 * that reflects the studio on top.
 */
export function glassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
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
}

/**
 * The glass colour through which a piece shows `colour`: the light passes the
 * glass twice, its back faces and its front, and takes the colour each time,
 * so each gets the square root.
 */
export function glassColour(
  colour: string,
  target: THREE.Color = new THREE.Color()
): THREE.Color {
  const { r, g, b } = target.set(colour)
  return target.setRGB(
    Math.sqrt(r),
    Math.sqrt(g),
    Math.sqrt(b),
    THREE.LinearSRGBColorSpace
  )
}

/** A faint cool fill from the lower left keeps the shadow side's colour; a warm rim from behind lights the bevels. */
export function studioLights(): THREE.DirectionalLight[] {
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.22)
  fill.position.set(-2, -1, 1.5)
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.6)
  rim.position.set(1.6, 2.2, -2.4)
  return [fill, rim]
}

/** The colour an element sits on: the first ancestor's own background colour, else white. */
export function pageColour(element: HTMLElement): string {
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
    const colour = getComputedStyle(node).backgroundColor
    if (colour && colour !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(colour))
      return colour
  }
  return "#ffffff"
}
