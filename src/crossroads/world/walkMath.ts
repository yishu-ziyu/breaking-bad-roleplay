import { through } from '../life.ts'
import type { Life } from '../life.ts'
import { isLook } from '../ensemble.ts'
import { hourOf } from './direction.ts'
import type { Point, Place } from '../setting.ts'
import { canWalk, dist, route, walkable } from './path.ts'

export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const ease = (t: number) => t * t * (3 - 2 * t)
export const turn = (current: number, to: number, k: number) =>
  current + Math.atan2(Math.sin(to - current), Math.cos(to - current)) * k

// Project input along the camera's right and forward axes rather than north.
export function heading(x: number, z: number, angle: number): Point | null {
  const d = Math.hypot(x, z)
  return d > 0
    ? {
        x: (Math.cos(angle) * x + Math.sin(angle) * z) / d,
        z: (Math.cos(angle) * z - Math.sin(angle) * x) / d,
      }
    : null
}
export function standBy(p: Place, count: number) {
  const points: Point[] = []
  for (const radius of [1.26, 2.22, 3.26]) {
    const n = Math.round(radius * 5.1)
    for (let i = 0; i < n && points.length < count; i++) {
      const a = p.angle + 1.38 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI * 2) / n
      const q = { x: p.x + Math.sin(a) * radius, z: p.z + Math.cos(a) * radius }
      if (walkable(q) && canWalk(p, q) && points.every((v) => dist(q, v) > 0.7)) points.push(q)
    }
  }
  return points
}

export function steppedPath(p: Point, path: Point[], space: number, limit: number): Point[] {
  let next = space
  const dots: Point[] = []
  for (const q of path) {
    const d = dist(p, q)
    if (d < 0.00001) continue
    while (next <= d && dots.length < limit) {
      dots.push({ x: p.x + ((q.x - p.x) * next) / d, z: p.z + ((q.z - p.z) * next) / d })
      next += space
    }
    if (dots.length >= limit) break
    next -= d
    p = q
  }
  return dots
}

export function streetLight(minutes: number) {
  const hour = (((minutes % 1440) + 1440) % 1440) / 60
  const dusk = Math.min(12, Math.abs(hour - 12.5))
  const dark = hourOf(hour * 60).night
  const slant = ease(clamp((dusk - 1.8) / 4.33, 0, 1))
  return { dark, slant, morning: hour < 12.5 }
}

export function trafficSpeed(max: number, clearance: number) {
  return max * clamp((clearance - 3.2) / 4.4, 0, 1)
}

export function walker(start: Point, angle: number) {
  const point = { x: start.x, z: start.z }
  let path: Point[] = [],
    remaining = 0,
    rotation = angle,
    target = angle,
    stride = 0,
    run = 0,
    motion = 0,
    stepNumber = 0
  function stop() {
    path = []
    remaining = 0
    motion = 0
    run = 0
  }
  function visit(destination: Point) {
    stop()
    path = route(point, destination)
    let anchor = point
    for (const q of path) {
      remaining += dist(anchor, q)
      anchor = q
    }
    if (remaining < 0.001) stop()
  }
  function look(at: number) {
    target = at
  }
  function update(dt: number, input: Point | null, sprint: boolean) {
    if (input && path.length) stop()
    const next = path[0]
    const dx = input?.x ?? (next ? next.x - point.x : 0),
      dz = input?.z ?? (next ? next.z - point.z : 0)
    const length = Math.hypot(dx, dz)
    let traveled = 0
    if (length > 0.00001) {
      const faster = input ? sprint : remaining > 3.55
      run = clamp(run + (faster ? 1 : -1) * 4 * dt, 0, 1)
      const speed = 1.77 + 3.04 * ease(run)
      const step = Math.min(dt * speed, input ? Infinity : length)
      target = Math.atan2(dx, dz)
      const after = { x: point.x + (dx * step) / length, z: point.z + (dz * step) / length }
      if (!canWalk(point, after)) {
        if (!input) {
          // The path was prechecked. Float rounding near a wall may leave
          // the last sampled corner just inside it. Stop rather than tunnel.
          stop()
          return false
        }
        if (canWalk(point, { x: after.x, z: point.z })) after.z = point.z
        else if (canWalk(point, { x: point.x, z: after.z })) after.x = point.x
        else Object.assign(after, point)
      }
      traveled = dist(point, after)
      point.x = after.x
      point.z = after.z
      if (!input && next) {
        remaining = Math.max(0, remaining - traveled)
        if (length - step < 0.0001) {
          point.x = next.x
          point.z = next.z
          path.shift()
          if (!path.length) stop()
        }
      }
      if (traveled > 0) stride += (traveled * Math.PI) / (0.66 + 0.54 * run)
    } else run = clamp(run - dt * 4, 0, 1)
    rotation = turn(rotation, target, 1 - Math.exp(-dt * 19))
    motion += ((traveled > 0.00001 ? 1 : 0) - motion) * (1 - Math.exp(-dt * 21))
    const previous = stepNumber
    stepNumber = Math.floor(stride / Math.PI)
    return stepNumber !== previous
  }
  return {
    point,
    visit,
    update,
    stop,
    look,
    get path() {
      return path
    },
    get remaining() {
      return remaining
    },
    get rotation() {
      return rotation
    },
    get motion() {
      return motion
    },
    get running() {
      return run
    },
    get stride() {
      return stride
    },
  }
}

type Badge = { id: string; x: number; y: number }
const foldSlots = [
  [0, -1],
  [1, -0.85],
  [1, -0.41],
  [1, 0.025],
  [1, 0.46],
  [0.52, 0.91],
  [-0.52, 0.91],
  [-1, 0.46],
  [-1, 0.025],
  [-1, -0.41],
  [-1, -0.85],
]
// Arrange names around the paper rather than hiding destinations when the
// original map has to fit a tall phone. Keep their angular order while turning.
export function foldLabels(points: Badge[], width: number, height: number): Badge[] {
  const cy = height * 0.458,
    cx = width * 0.5
  const radius = Math.min(width * 0.68, cy - 92, height - cy - 151)
  const r = cx - Math.max(53, width * 0.14)
  const angle = (p: Badge) => Math.atan2(p.y - cy, p.x - cx)
  const ccw = [...points].sort((a, b) => angle(a) - angle(b))
  const slots = foldSlots.map(([x, y]) => ({ x: cx + x * r, y: cy + y * radius }))
  let best = Infinity,
    offset = 0
  for (let i = 0; i < slots.length; i++) {
    const cost = ccw.reduce((s, p, j) => {
      const b = slots[(i + j) % slots.length]
      return s + (b.x - p.x) ** 2 + (b.y - p.y) ** 2
    }, 0)
    if (cost < best) {
      best = cost
      offset = i
    }
  }
  return ccw.map((p, j) => ({ ...slots[(j + offset) % slots.length], id: p.id }))
}

// The layout only receives visible props, never the private model's item list.
// Reserve all cast likenesses so a passer-by cannot impersonate someone away.
export function streetCast(w: Life | null, look?: number) {
  const view = w ? through(w) : null
  const current = view?.self ?? { id: 'local', look: isLook(look) ? look : 4, at: 'diner' as const }
  const nearby = view?.near ?? []
  const prop = (id: string) => view?.props.find((item) => item.owner === id)?.kind
  return {
    self: { id: current.id, at: current.at, look: current.look, prop: prop(current.id) },
    used: new Set([current.look, ...(view?.contacts.map((p) => p.look) ?? [])]),
    local: nearby.map((p) => ({ id: p.id, look: p.look, prop: prop(p.id) })),
  }
}
