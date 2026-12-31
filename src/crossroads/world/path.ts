import { places } from '../setting.ts'
import type { Point, Site } from '../setting.ts'
export type Footprint = [x: number, z: number, width: number, depth: number, site?: Site]
export const buildings: Footprint[] = [
  [-13.7, -17.3, 19.8, 5.7, 'motel'],
  [-24.3, -12, 4, 14, 'motel'],
  [-17.6, -9.8, 6.9, 5.1, 'motel'],
  [-10.5, -11.2, 1.1, 1.1, 'motel'],
  [-6.5, -5.4, 0.7, 0.7, 'motel'],
  [20, -16.4, 11.2, 6.9, 'yard'],
  [8.4, -17.6, 6.8, 5.6, 'yard'],
  [17.7, -9.4, 6.2, 1.6, 'yard'],
  [-21, 13.6, 8.6, 8, 'radio'],
  [-18, 19.6, 5, 3.5, 'radio'],
  [-9.7, 13.6, 9.5, 6.1, 'diner'],
  [-8, 19.2, 7, 3.3, 'diner'],
  [-5.5, 8.9, 0.5, 0.55, 'diner'],
  [11.1, 18.3, 12.4, 5.4, 'station'],
  [8.35, 11.2, 1.35, 2.4, 'station'],
  [13.8, 11.2, 1.35, 2.4, 'station'],
  [22.1, 15, 7.9, 10.8, 'wash'],
]
export const parked: {
  x: number
  z: number
  angle: number
  paint: string
  kind?: 'truck' | 'van' | 'patrol'
}[] = [
  { x: -7.4, z: -11.4, angle: 0.15, paint: '#b54e35', kind: 'truck' },
  { x: -24, z: 6.1, angle: 1.55, paint: '#f0d7a7' },
  { x: -13, z: 7.05, angle: 1.72, paint: '#72a4a1' },
  { x: 5.85, z: 11.7, angle: -0.03, paint: '#a84630' },
  { x: 16.0, z: 10.85, angle: -0.15, paint: '#ead6af', kind: 'van' },
  { x: 23.3, z: -6.35, angle: -1.75, paint: '#abb5a8', kind: 'truck' },
  { x: 10, z: -11.95, angle: 1.67, paint: '#e4dcc2', kind: 'van' },
]
export const billboards = [
  [9.3, -22.02],
  [-13.24, 21.78],
  [28.6, -15.9],
  [-28.5, 13.3],
] as const
export const posts = [-27.2, -15.3, -4.21, 4.24, 15.5, 26.85]
export const outskirtsCars = [
  [-38.7, -13.91, 0],
  [-23.5, 32.17, 1.58],
  [38.51, 17.7, 0],
] as const
const all: Footprint[] = [
  [-11.75, -38.2, 9.6, 10.1, 'home'],
  [-22.78, -38.2, 9.6, 10.1, 'home'],
  [11.75, -38.2, 10.1, 10.1, 'school'],
  [22.78, -40.9, 9.6, 4.8, 'school'],
  [-11.75, 38.2, 10.1, 10.1, 'civic'],
  [-22.78, 37, 5.6, 5.6, 'civic'],
  [11.75, 38.2, 10.1, 10.1, 'clinic'],
  [22.78, 38.2, 9.6, 10.1, 'clinic'],
  [43.5, -10, 10.9, 5.9, 'mesa'],
  [43.5, -18.5, 12.5, 7.8, 'mesa'],
  [20.35, -31.82, 7.66, 2.31, 'school'],
  [14.56, 31.63, 5.58, 2.36, 'clinic'],
  [6.6, -31.76, 0.48, 0.48, 'school'],
  [-8.5, -31.4, 0.46, 0.46, 'home'],
  ...[-1, 1].flatMap((sz) =>
    [0, 1].flatMap((i): Footprint[] => [
      [-43.5, sz * (10 + 9.1 * i), 12.4, 7.6],
      ...(sz === 1 ? [[43.5, 10 + i * 9.1, 12.4, 7.6] as Footprint] : []),
    ]),
  ),
  ...billboards.flatMap(([x, z]) => [-1, 1].map((d): Footprint => [x + d * 2.1, z, 0.18, 0.18])),
  ...posts.map((x): Footprint => [x, -4.23, 0.21, 0.21]),
  ...outskirtsCars.map(([x, z, a]): Footprint => [x, z, a === 0 ? 1.9 : 4.25, a === 0 ? 4.15 : 2.05]),
  [-16.45, 9.83, 1.05, 0.8],
  [-11.1, -13.92, 1.05, 0.8],
  [-13.5, -12.5, 0.47, 0.47],
  [-12.8, -7.3, 0.28, 0.28],
  [20, 8.3, 0.38, 0.38],
  [5.3, -20.6, 0.4, 0.4],
  [4.3, 18.6, 0.5, 0.5],
  [-15.4, 15.9, 0.34, 0.34],
  [-4.14, 4.44, 0.21, 0.21],
  [4.02, -4.5, 0.21, 0.21],
  [13.7, 4.36, 0.21, 0.21],
  [-20.2, 4.29, 0.21, 0.21],
  [-24, 18.9, 2, 1.15],
  [26.2, -16, 2, 1.15],
  [-11.5, -21.4, 2, 1.15],
  [13.5, -15.9, 2, 1.15],
  [-23.7, -19.91, 2, 1.15],
  [15.6, -7.7, 2, 1.15],
  ...buildings,
  ...(parked.map((p) =>
    Math.abs(Math.sin(p.angle)) > 0.6
      ? [p.x, p.z, p.kind === 'van' ? 6.6 : 4.1, p.kind === 'van' ? 2.4 : 1.8]
      : ([p.x, p.z, p.kind === 'van' ? 2.4 : 1.8, p.kind === 'van' ? 6.6 : 4.1] as Footprint),
  ) as Footprint[]),
]
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const bounds = all.map((box) => ({
  box,
  cx: box[0],
  cz: box[1],
  hx: box[2] / 2 + 0.26,
  hz: box[3] / 2 + 0.26,
}))
export function obstacle(p: Point) {
  for (const r of bounds) if (Math.abs(p.x - r.cx) < r.hx && Math.abs(p.z - r.cz) < r.hz) return r.box
}
function inBounds(p: Point) {
  return Math.abs(p.x) < 45 && Math.abs(p.z) < 35 && Math.abs(p.x) * 0.7 + Math.abs(p.z) < 58
}
export function walkable(p: Point) {
  return inBounds(p) && !obstacle(p)
}
export function nearest(point: Point, reach = 2.45) {
  let found
  for (const p of places) {
    const d = dist(point, p)
    if (d < reach) {
      found = p
      reach = d
    }
  }
  return found
}
// Separating axis test for a swept pedestrian against each expanded block.
// Sampling misses narrow corners; the route and each frame must agree.
export function canWalk(a: Point, b: Point) {
  if (!inBounds(a) || !inBounds(b)) return false
  const dx = (b.x - a.x) / 2,
    dz = (b.z - a.z) / 2
  if (!dx && !dz) return !obstacle(a)
  const mx = a.x + dx,
    mz = a.z + dz,
    sx = Math.abs(dx),
    sz = Math.abs(dz)
  for (const r of bounds) {
    const x = mx - r.cx,
      z = mz - r.cz
    if (Math.abs(x) >= r.hx + sx || Math.abs(z) >= r.hz + sz) continue
    if (Math.abs(z * dx - x * dz) < r.hx * sz + r.hz * sx + 1e-10) return false
  }
  return true
}
function closest(to: Point) {
  const p = { x: Math.max(-44, Math.min(44, to.x)), z: Math.max(-34, Math.min(34, to.z)) }
  if (walkable(p)) return p
  for (let r = 0.4; r < 10; r += 0.4) {
    for (let i = 0; i < 28; i++) {
      const q = { x: p.x + Math.cos(i * 0.2244) * r, z: p.z + Math.sin(i * 0.2244) * r }
      if (walkable(q)) return q
    }
  }
  return { x: 0, z: 0 }
}
export function route(from: Point, to: Point): Point[] {
  const dest = closest(to)
  if (canWalk(from, dest)) return [dest]
  type Node = Point & { cost: number; score: number; prev?: Node }
  const open: Node[] = [{ ...from, cost: 0, score: 0 }]
  const seen = new Map<number, number>()
  const offsets = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ]
  while (open.length) {
    let best = 0
    for (let i = 1; i < open.length; i++) if (open[i].score < open[best].score) best = i
    const node = open[best]
    open[best] = open[open.length - 1]
    open.pop()
    if (dist(node, dest) < 5 && canWalk(node, dest)) {
      const back: Point[] = [dest]
      for (let n: Node | undefined = node; n?.prev; n = n.prev) {
        if (!canWalk(n.prev, back[0])) back.unshift({ x: n.x, z: n.z })
      }
      return back
    }
    for (const [dx, dz] of offsets) {
      const x = Math.round(node.x * 2 + dx) / 2,
        z = Math.round(node.z * 2 + dz) / 2
      const key = x * 512 + z,
        cost = node.cost + Math.hypot(dx, dz) * 0.5
      if ((seen.get(key) ?? Infinity) <= cost || !canWalk(node, { x, z })) continue
      seen.set(key, cost)
      open.push({ x, z, cost, prev: node, score: cost + Math.hypot(x - dest.x, z - dest.z) })
    }
  }
  return []
}
