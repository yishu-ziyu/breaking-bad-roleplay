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
export const parked: { x: number; z: number; angle: number; paint: string; kind?: 'truck' | 'van' | 'patrol' }[] =
  [
    { x: -7.4, z: -11.4, angle: 0.15, paint: '#b54e35', kind: 'truck' },
    { x: -24, z: 6.1, angle: 1.55, paint: '#f0d7a7' },
    { x: -13, z: 7.05, angle: 1.72, paint: '#72a4a1' },
    { x: 5.85, z: 11.7, angle: -0.03, paint: '#a84630' },
    { x: 16.0, z: 10.85, angle: -0.15, paint: '#ead6af', kind: 'van' },
    { x: 23.3, z: -6.35, angle: -1.75, paint: '#abb5a8', kind: 'truck' },
    { x: 10, z: -11.95, angle: 1.67, paint: '#e4dcc2', kind: 'van' },
  ]
const all: Footprint[] = [
  ...buildings,
  ...(parked.map((p) =>
    Math.abs(Math.sin(p.angle)) > 0.6
      ? [p.x, p.z, p.kind === 'van' ? 6.6 : 4.1, p.kind === 'van' ? 2.4 : 1.8]
      : ([p.x, p.z, p.kind === 'van' ? 2.4 : 1.8, p.kind === 'van' ? 6.6 : 4.1] as Footprint),
  ) as Footprint[]),
]
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function obstacle(p: Point) {
  for (const r of all)
    if (Math.abs(p.x - r[0]) < r[2] / 2 + 0.26 && Math.abs(p.z - r[1]) < r[3] / 2 + 0.26) return r
}
export function walkable(p: Point) {
  return Math.abs(p.x) < 27.3 && Math.abs(p.z) < 21.6 && Math.abs(p.x) * 0.7 + Math.abs(p.z) < 37.5 && !obstacle(p)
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
export function canWalk(a: Point, b: Point) {
  const count = Math.ceil(dist(a, b) * 5) || 1
  for (let i = 0; i <= count; i++)
    if (!walkable({ x: a.x + ((b.x - a.x) * i) / count, z: a.z + ((b.z - a.z) * i) / count })) return false
  return true
}
function closest(to: Point) {
  const p = { x: Math.max(-27, Math.min(27, to.x)), z: Math.max(-21, Math.min(21, to.z)) }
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
