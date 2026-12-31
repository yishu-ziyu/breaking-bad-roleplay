import * as T from 'three'
import type { Site } from '../setting.ts'
import { billboardLight } from './air.ts'
import { Kit, PI } from './kit.ts'
import type { XYZ } from './kit.ts'

export type Tick = (seconds: number) => void
export type SetPiece = {
  site: Site
  night: number
  occupied: boolean
  lensAspect: () => number
  group: T.Group
  animate: Tick[]
}
export type Placement = [x: number, z: number, heading: number, scale?: number]
type Lot = {
  bay: Placement
  walk: Placement
  alternate?: Placement
  entrance: Placement
  lintel: [width: number, height: number, frontY: number]
  vent: XYZ
  notice?: [x: number, y: number, z: number, support: number]
}
const left = -PI / 2,
  right = PI / 2
// Surveyed positions. The kerb, door, sidewalk and roof are separate anchors
// so that a vigil can stay in place while the storefront or vehicle changes.
export const lots: Record<Site, Lot> = {
  motel: {
    bay: [-7.36, -10.62, 0.075, 0.84],
    walk: [-11.85, -8.61, 0.2, 0.98],
    entrance: [-14.37, -13.93, 0],
    lintel: [1.34, 2.27, 0.25],
    vent: [-11.6, 6.36, -16.34],
  },
  diner: {
    bay: [-4.14, 7.41, 0.06, 0.85],
    walk: [-6.84, 9.74, PI, 0.73],
    entrance: [-9.7, 10.015, PI],
    lintel: [1.54, 2.34, 0.24],
    vent: [-6.68, 0.062, 9.99],
    notice: [-2.58, 1.82, 0.046, 2.69],
  },
  radio: {
    bay: [-16.37, 6.78, PI, 0.81],
    walk: [-16.65, 8.41, PI - 0.12, 0.8],
    alternate: [-22.67, 8.13, PI, 0.78],
    entrance: [-21, 9.07, PI],
    lintel: [1.76, 2.66, 0],
    vent: [-18.05, 0.071, 9.11],
    notice: [-3.26, 1.82, 0.046, 2.86],
  },
  yard: {
    bay: [10.16, -11.94, 1.67, 0.95],
    walk: [7.87, -9.57, -0.43, 0.77],
    entrance: [16.93, -9.27, 0],
    lintel: [4.08, 2.22, 0],
    vent: [10.38, 0.091, -10.19],
    notice: [-5.69, 4.42, -4.51, 0.025],
  },
  station: {
    bay: [11.54, 9.07, PI - 0.11, 0.98],
    walk: [11.82, 8.46, PI, 0.82],
    alternate: [12.46, 5.59, PI, 0.72],
    entrance: [11.99, 15.23, PI],
    lintel: [3.66, 2.98, 0.01],
    vent: [10.48, 0.1, 12.24],
    notice: [-1.85, 3.71, 6.67, 4.68],
  },
  wash: {
    bay: [24.62, 7.51, 1.53, 0.83],
    walk: [23.55, 7.66, PI + 0.38, 0.8],
    alternate: [18.35, 8.48, PI, 0.71],
    entrance: [22.1, 8.53, PI],
    lintel: [5.9, 3.38, 0.02],
    vent: [23.53, 4.59, 10.44],
  },
  home: {
    bay: [-14.16, -28.27, left, 0.86],
    walk: [-14.42, -31.23, 0.12, 0.77],
    entrance: [-11.75, -34.28, 0],
    lintel: [1.54, 2.49, 0.11],
    vent: [-13.21, 4.55, -39.38],
  },
  school: {
    bay: [12.49, -27.83, left, 0.88],
    walk: [8.44, -32.1, 0.1, 0.81],
    entrance: [11.75, -33.26, 0],
    lintel: [2.34, 2.73, 0.02],
    vent: [9.12, 0.122, -33.25],
  },
  clinic: {
    bay: [9.16, 28.05, right, 0.87],
    walk: [11.88, 29.4, PI + 0.14, 0.75],
    entrance: [9.8, 32.81, PI],
    lintel: [2.32, 2.67, 0.01],
    vent: [11.51, 0.047, 32.47],
  },
  civic: {
    bay: [-7.34, 29.32, right, 0.86],
    walk: [-7.52, 31.31, PI + 0.12, 0.86],
    entrance: [-11.75, 33.53, PI],
    lintel: [2.41, 2.1, 0.56],
    vent: [-9.37, 6.46, 36.11],
    notice: [-3.48, 1.63, 1.62, 3.53],
  },
  mesa: {
    bay: [48.21, -4.87, -1.56, 0.805],
    walk: [44.59, -3.77, -1.44, 0.78],
    entrance: [45.49, -4.57, -0.29],
    lintel: [3.34, 2.08, -0.08],
    vent: [45.28, 0.05, -5.17],
  },
}

export const gold = '#f7bb45',
  white = '#fff0cd',
  iron = '#383333',
  chrome = '#beb7a7',
  red = '#c4422a',
  teal = '#246164'
export const ground = (x: number, z: number) => (Math.abs(z) > 22.2 || Math.abs(x) > 29.45 ? -0.086 : 0.011)
export function seat(s: SetPiece, p: Placement, y = ground(p[0], p[1])) {
  s.group.position.set(p[0], y, p[1])
  s.group.rotation.y = p[2]
  s.group.scale.setScalar(p[3] ?? 1)
}

// Emissive lenses and very soft ground reflections. No extra point lights or
// shader variants for each additional car visible from the city camera.
export function flare(s: SetPiece, point: XYZ, ink: number, size: number, shine: number, reflection = 0) {
  const glow = billboardLight(ink, size)
  glow.geometry = glow.geometry.clone()
  glow.position.set(...point)
  glow.material.opacity = shine
  s.group.add(glow)
  if (!reflection) return glow
  const spill = new T.Mesh(
    new T.PlaneGeometry(reflection, reflection),
    new T.MeshBasicMaterial({
      color: ink,
      map: glow.material.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.32 * s.night * shine,
    }),
  )
  spill.rotation.x = -PI / 2
  spill.position.set(point[0], 0.056, point[2])
  s.group.add(spill)
  return glow
}
export function cone(k: Kit, x: number, z: number, h = 0.62) {
  k.box(iron, x, 0.033, z, h * 0.68, 0.066, h * 0.68)
  k.cyl('#e55a1e', x, h * 0.5, z, h * 0.27, h, h * 0.064, 12)
  k.cyl(white, x, h * 0.59, z, h * 0.174, h * 0.16, h * 0.15, 12)
}
export function mast(k: Kit, x: number, z: number, h: number) {
  k.box(iron, x, 0.04, z, 0.43, 0.08, 0.44)
  k.cyl(chrome, x, h / 2, z, 0.046, h, 0.038)
  k.ball(iron, x, h, z, 0.072)
}
