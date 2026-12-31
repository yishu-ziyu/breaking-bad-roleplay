import { updateStreet } from '../changes.ts'
import type { Trace } from '../changes.ts'
import { place, places } from '../setting.ts'
import type { Site, Point } from '../setting.ts'
import { lots } from './aftermathParts.ts'
import type { Placement } from './aftermathParts.ts'
import { dist, walkable } from './path.ts'
import { seed } from './kit.ts'
import { standBy } from './walkMath.ts'

export type Extra = Point & {
  site: Site
  look: number
  facing: number
  tone: number
  prop: 'cup' | 'candle' | 'mic' | 'none'
  height: number
  build: number
  mirror: number
  phase: number
}
export function headcount(note: string, fallback: number) {
  const text = note.normalize('NFKC').replaceAll('两', '二').replace(/\s+/g, '')
  const counts = text.matchAll(
    /(\d{1,4}|[一二三四五六七八九十百]{1,4})(?:多|余|来|几)?(?:人|名|位|个(?!小时|钟头|月|星期|座|字|箱|纸|杯|门|房|街区|路口|车|摊)|司机|记者|邻居|家长)/gu,
  )
  const n = (c: string) => '零一二三四五六七八九'.indexOf(c)
  let largest = 0
  for (const [phrase, value] of counts) {
    if (value.includes('百') || /^(十|10)[多几余]/.test(phrase)) return 12
    const [t, u] = value.split('十')
    const number = /^\d+$/.test(value) ? Number(value) : u === undefined ? n(t) : (n(t) || 1) * 10 + n(u)
    largest = Math.max(number, largest)
  }
  return largest > 0 ? Math.max(3, Math.min(12, largest)) : fallback
}

// Each pair is a meeting spot. Visitors form loose circles around it,
// leaving room to see the principals from the usual approach.
const pockets: Record<Site, [number, number][]> = {
  motel: [
    [-11.87, -5.55],
    [-12.61, -11.47],
    [-14.17, -5.54],
    [-9.25, -9.05],
  ],
  diner: [
    [-5.06, 6.09],
    [-10.52, 5.74],
    [-10.95, 8.68],
    [-4.64, 8.91],
  ],
  radio: [
    [-17.31, 6.18],
    [-22.1, 8.05],
    [-15.27, 8.39],
    [-22.58, 4.66],
  ],
  station: [
    [11.14, 6.27],
    [8.48, 4.74],
    [10.98, 10.62],
    [5.43, 7.42],
  ],
  yard: [
    [6.1, -7.63],
    [11.95, -6.13],
    [9.58, -5.37],
    [4.98, -10.37],
  ],
  wash: [
    [23.26, 5.67],
    [17.98, 7.68],
    [20.34, 4.58],
    [25.66, 7.44],
  ],
  school: [
    [8.58, -30.38],
    [14.4, -31.7],
    [5.22, -31.42],
    [13.96, -29.94],
  ],
  home: [
    [-8.21, -30.43],
    [-16.75, -30.18],
    [-6.59, -31.84],
    [-16.99, -32.36],
  ],
  clinic: [
    [6.27, 30.49],
    [4.61, 32.41],
    [14.64, 29.79],
    [4.43, 30.56],
  ],
  civic: [
    [-8.24, 29.7],
    [-15.1, 31.29],
    [-5.67, 31.6],
    [-13.41, 29.74],
  ],
  mesa: [
    [39.07, -4.14],
    [40.05, -6.08],
    [38.33, -6.18],
    [43.18, -6.18],
  ],
}
const square = (p: Point, box: Placement, halfX: number, halfZ: number) => {
  const [x, z, angle, scale = 1] = box
  const xx = p.x - x,
    zz = p.z - z
  const a = Math.cos(angle),
    b = Math.sin(angle)
  return Math.abs(xx * a - zz * b) < halfX * scale + 0.34 && Math.abs(zz * a + xx * b) < halfZ * scale + 0.34
}
function settings(s: Trace) {
  if (
    /散去|散尽|散了|空无一人|已散|空场|只剩下(?:空|花|蜡烛)|没(?:有)?人|无人(?!机)|离开了|退去|撤离/.test(
      s.note,
    )
  )
    return
  if (s.effect === 'gathering')
    return { count: headcount(s.note, 7), cups: /咖啡|饮料|杯|奶茶|汽水|coffee/i.test(s.note) }
  if (s.effect === 'press' && /记者(?!车)|人群|围堵|媒体(?!车)|采访团/.test(s.note))
    return { count: headcount(s.note, 3), cups: false }
  if (s.effect === 'vigil' && /守夜|居民|家属|人群|聚|人们|默哀|市民|送行|亲友|邻居/.test(s.note))
    return { count: headcount(s.note, 5), cups: false }
}
function visit(site: Site, count: number, active: Trace[], others: Extra[]) {
  const lot = lots[site],
    p = place(site)
  const car = active.some(
    (t) => t.site === site && ['patrol', 'taxi', 'press', 'ambulance'].includes(t.effect),
  )
  const crowd = active.find((t) => t.site === site && (t.effect === 'gathering' || t.effect === 'vigil'))
  const kiosk = car && lot.alternate ? lot.alternate : lot.walk
  const neighbours = standBy(p, 8)
  const found: { x: number; z: number; angle: number }[] = []
  function clear(x: number, z: number, spacing: number) {
    const q = { x, z }
    if (
      Math.abs(z) < (site === 'mesa' ? 3.02 : 3.96) ||
      Math.abs(x) < 3.48 ||
      (Math.abs(x) > 29.7 && Math.abs(x) < 37.15)
    )
      return false
    if (Math.abs(z) > 21.93 && Math.abs(z) < 29.53) return false
    if (!walkable(q) || dist(p, q) < 1.96 || neighbours.some((c) => dist(c, q) < 0.81)) return false
    if (found.some((c) => dist(c, q) < spacing) || others.some((c) => dist(c, q) < 0.86)) return false
    if (places.some((v) => v.id !== site && dist(v, q) < 1.93)) return false
    if (car && square(q, lot.bay, 1.63, 2.79)) return false
    if (crowd && square(q, kiosk, crowd.effect === 'vigil' ? 1.22 : 1.77, 1.01)) return false
    // Decorative props and the silhouettes of foreground posts are absent
    // from the walker's collision map. Avoid those sight lines as well.
    if (site === 'motel') {
      if (z < -12.18 || (x < -14.84 && z < -5.82) || (x > -7.96 && z > -6.01)) return false
      if (dist(q, { x: -13.02, z: -7.28 }) < 0.82 || (x > -7.31 && z < -6.05)) return false
      if (z > -7.1 && Math.abs(0.868 * (x + 15.3) + 0.497 * (z + 4.23)) < 0.32) return false
    }
    const near = (cx: number, cz: number, r: number) => Math.hypot(x - cx, z - cz) < r
    if (site === 'yard' && (near(7, -6, 0.57) || (z < -11.12 && x > 10))) return false
    if (
      site === 'mesa' &&
      (near(41.95, -7.22, 0.9) || square(q, [44.18, -5.61, -0.56], 2.11, 0.17) || near(37.62, -4.71, 0.92))
    )
      return false
    if (site === 'civic' && z > 31.64 && x > -17.5 && x < -6.53) return false
    if (site === 'home' && (near(-8.48, -31.44, 0.69) || (z < -31.74 && x > -16.4 && x < -7.1))) return false
    if (site === 'school' && (near(10.01, -32.29, 0.77) || near(13.49, -32.29, 0.77))) return false
    if (
      site === 'clinic' &&
      ((z > 32.52 && x > 5.4) ||
        z > 33.81 ||
        near(6.5, 32.61, 1.02) ||
        near(12.53, 32.61, 1.02) ||
        near(7.26, 31.62, 0.61) ||
        near(12.36, 31.62, 0.61))
    )
      return false
    if (site === 'station' && near(5.56, 5.8, 0.57)) return false
    if (
      site === 'wash' &&
      (near(20.3, 9.29, 1.21) || near(23.9, 9.29, 1.21) || near(25, 6, 0.57) || near(24.7, 8.9, 0.73))
    )
      return false
    if (site === 'radio' && (near(-22.15, 6.4, 0.55) || near(-15.7, 9.9, 0.76))) return false
    return true
  }
  const points = pockets[site]
  for (let i = 0; i < points.length && found.length < count; i++) {
    const [cx, cz] = points[i]
    const max = Math.min(count - found.length, count % 3 === 1 && i === 0 ? 4 : 3)
    const ring = site === 'motel' && i === 3 ? 0.72 : 0.72 + (i % 2) * 0.078
    let added = 0
    for (let j = 0; j < 12 && added < max; j++) {
      const line = site === 'motel' ? [-0.47, 0.83, 1.53, 1.5][i] : i * 1.17
      const aim = line + ((j % max) * Math.PI * 2) / max + Math.floor(j / max) * 0.49
      const x = cx + Math.sin(aim) * ring,
        z = cz + Math.cos(aim) * ring
      if (clear(x, z, 0.965)) {
        found.push({ x, z, angle: Math.atan2(cx - x, cz - z) })
        added++
      }
    }
  }
  // If a second public event occupies a lay-by, move the remaining visitors
  // to free pavement instead of clipping them through the vehicle.
  for (let i = 0; i < 512 && found.length < count; i++) {
    const a = i * 2.399963,
      r = 2.01 + 0.214 * Math.sqrt(i)
    const x = p.x + r * Math.sin(a),
      z = p.z + r * Math.cos(a)
    if (clear(x, z, 0.87)) {
      const closest = found.reduce((q, v) => (dist({ x, z }, v) < dist({ x, z }, q) ? v : q), p as Point)
      found.push({ x, z, angle: Math.atan2(closest.x - x, closest.z - z) })
    }
  }
  if (crowd?.effect === 'vigil') {
    for (const q of found) q.angle = Math.atan2(kiosk[0] - q.x, kiosk[1] - q.z)
  }
  return found
}

export function crowdPlan(changes: Trace[], occupied: number[]): Extra[] {
  const active = updateStreet([], changes, 0),
    rows: Extra[] = []
  const seen = new Set<Site>()
  const figures = [1, 8, 11, 2, 5, 4, 9, 3, 0, 7, 6, 10].filter((n) => !occupied.includes(n))
  if (!figures.length) return rows
  // A van may share the address with a gathering. Stage that crowd once.
  for (const trace of active
    .filter((t) => t.effect !== 'press')
    .concat(active.filter((t) => t.effect === 'press'))) {
    const opts = settings(trace)
    const site = trace.site
    if (!opts || seen.has(site)) continue
    seen.add(site)
    const rand = seed(779 + places.findIndex((p) => p.id === site) * 23 + opts.count)
    const points = visit(site, opts.count, active, rows)
    const origin = place(site)
    const shift = Math.floor(rand() * figures.length)
    const first = Math.floor(rand() * 12)
    const prop =
      trace.effect === 'vigil' ? 'candle' : trace.effect === 'press' ? 'mic' : opts.cups ? 'cup' : 'none'
    for (const [j, p] of points.entries()) {
      const look = figures[(j + shift) % figures.length]
      const angle = trace.effect === 'press' ? Math.atan2(origin.x - p.x, origin.z - p.z) : p.angle
      rows.push({
        site,
        x: p.x,
        z: p.z,
        look,
        facing: angle + (rand() - 0.5) * 0.72,
        prop,
        tone: (first + j * 5) % 12,
        phase: rand() * 6.28,
        height: 0.962 + rand() * 0.108,
        build: 0.89 + rand() * 0.264,
        mirror: rand() > 0.5 ? 1 : -1,
      })
    }
  }
  return rows
}
