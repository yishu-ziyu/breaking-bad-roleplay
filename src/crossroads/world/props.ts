import * as T from 'three'
import { posts } from './path.ts'
import { Kit, TAU, PI, seed, select, ovalShadow } from './kit.ts'
import type { XYZ } from './kit.ts'
const trunk = '#815031',
  metal = '#4b4b47',
  cream = '#fae1ac',
  pane = '#314750'
export function condenser(k: Kit, x: number, y: number, z: number, r = 0.84) {
  k.box('#4e4941', x, y + 0.04, z, r * 1.43, 0.1, r * 1.2)
  k.box('#bdb3a3', x, y + 0.38 * r, z, r * 1.35, 0.65 * r, r)
  for (let i = 0; i < 6; i++)
    k.box('#504b43', x, y + (0.19 + i * 0.073) * r, z + r * 0.502, r * 1.13, 0.036 * r, 0.02)
  for (const t of [-0.31, 0.31]) {
    k.cyl('#5a5650', x + t * r, y + 0.709 * r, z, 0.26 * r, 0.035, 0.26 * r)
    for (let i = 0; i < 5; i++)
      k.box('#979083', x + t * r, y + 0.736 * r, z, r * 0.46, 0.018, r * 0.025, i * 0.628)
    k.cyl('#c3bdb1', x + t * r, y + 0.752 * r, z, 0.069 * r, 0.033)
  }
}
export function vent(k: Kit, x: number, y: number, z: number, r = 0.19) {
  k.cyl('#665c54', x, y + 0.04, z, r * 1.6, 0.08)
  k.cyl('#a7a096', x, y + 0.29, z, r, 0.56)
  k.cyl('#433d36', x, y + 0.62, z, r * 0.82, 0.18)
  k.cyl('#d0c7b4', x, y + 0.75, z, r * 1.4, 0.15, r * 0.78)
}
export function roof(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  parapet = '#dcb687',
  base = '#907b69',
) {
  k.box(base, x, y, z, w, 0.17, d)
  for (const s of [-1, 1]) {
    k.box(parapet, x, y + 0.14, z + s * (d / 2 - 0.07), w, 0.36, 0.16)
    k.box(parapet, x + s * (w / 2 - 0.07), y + 0.14, z, 0.16, 0.35, d)
    k.box('#f4d5a4', x, y + 0.34, z + s * (d / 2 - 0.07), w + 0.05, 0.07, 0.22)
    k.box('#f4d5a4', x + s * (w / 2 - 0.07), y + 0.34, z, 0.22, 0.07, d + 0.05)
  }
  for (let i = 1; i < w - 1; i += 1.62) k.box('#7b7065', x - w / 2 + i, y + 0.093, z, 0.024, 0.015, d - 0.42)
}
export function windowPane(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  a = 0,
  lit = false,
) {
  const xx = Math.sin(a),
    zz = Math.cos(a)
  function box(color: string, dx: number, dy: number, dz: number, m: number, n: number, l: number) {
    k.box(color, x + dx * zz + dz * xx, y + dy, z + dz * zz - dx * xx, m, n, l, a)
  }
  box('#754837', 0, 0, 0, w + 0.18, h + 0.14, 0.12)
  box(lit ? '#e2a552' : pane, 0, 0, 0.074, w, h, 0.062)
  box(lit ? '#fabf62' : '#526d73', -w * 0.22, 0.06, 0.11, w * 0.35, h * 0.83, 0.017)
  box('#efcf98', 0, 0, 0.14, 0.052, h, 0.05)
  box('#ebdac1', 0, -h * 0.5, 0.11, w + 0.18, 0.11, 0.25)
  box('#d4b78a', 0, h * 0.5, 0.09, w + 0.14, 0.08, 0.2)
  for (let i = 0; i < 3; i++) box('#b2a88c', 0, h * 0.4 - i * 0.077, 0.145, w, 0.035, 0.025)
}
export function pot(k: Kit, x: number, z: number, size = 0.62, y = 0) {
  k.cyl('#a75233', x, y + 0.29 * size, z, 0.31 * size, 0.58 * size, 0.48 * size)
  k.cyl('#c86d45', x, y + 0.56 * size, z, 0.52 * size, 0.16 * size)
  k.cyl('#513c2c', x, y + 0.65 * size, z, 0.43 * size, 0.06 * size)
  shrub(k, x, z, size * 0.71, y + 0.66 * size)
}
export function shrub(k: Kit, x: number, z: number, s = 0.6, y = 0) {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      rad = s * (0.33 + (i % 4) * 0.085)
    k.bar(
      ['#626435', '#777442', '#8d8a48', '#435433', '#9e9961'][i % 5],
      [x, y, z],
      [x + Math.cos(a) * rad, y + s * (0.46 + (i % 5) * 0.127), z + Math.sin(a) * rad],
      s * 0.106,
      0.009,
      4,
    )
  }
}
export function cactus(k: Kit, x: number, z: number, h: number, yaw = 0) {
  const a = h * 0.065
  k.cyl('#587049', x, h * 0.46, z, a, h * 0.92, a * 1.06, 9)
  k.ball('#6d8053', x, h * 0.92, z, a * 1.06, a * 1.65, a * 1.06)
  for (const n of [-1, 1]) {
    const dx = x + n * h * 0.19 * Math.cos(yaw),
      dz = z + n * h * 0.19 * Math.sin(yaw)
    const y = h * (0.42 + 0.08 * n)
    k.bar('#61774d', [x, y, z], [dx, y + a, dz], a * 0.72)
    k.cyl('#687842', dx, y + h * 0.145, dz, a * 0.71, h * 0.26, a * 0.74, 8)
    k.ball('#89914e', dx, y + h * 0.28, dz, a * 0.74, a * 1.08, a * 0.74)
  }
}
export function palm(k: Kit, x: number, z: number, h: number, spin: number) {
  const bend = 0.49 * Math.sin(spin),
    dx = x + bend
  for (let i = 0; i < 12; i++)
    k.bar(
      i % 2 ? trunk : '#996841',
      [x + (bend * i) / 12, (h * i) / 12, z],
      [x + (bend * (i + 1)) / 12, (h * (i + 1)) / 12 + 0.015, z],
      0.17 - 0.006 * i,
      0.145 - 0.006 * i,
      8,
    )
  for (let i = 0; i < 16; i++) {
    const a = i * 2.396 + spin,
      r = h * (0.25 + 0.046 * (i % 3)),
      d = Math.sin(a),
      e = Math.cos(a)
    const level = 0.15 + 0.105 * (i % 4)
    const base: XYZ = [dx, h, z],
      mid: XYZ = [dx + d * r * 0.53, h + level * r, z + e * r * 0.53],
      tip: XYZ = [dx + d * r, h + level * r - 0.84, z + e * r]
    const ink = ['#5b713f', '#73824a', '#65703a', '#8b8d4d', '#424f32'][i % 5]
    k.bar(ink, base, mid, 0.047, 0.04)
    k.bar(ink, mid, tip, 0.036, 0.011)
    for (let m = 0; m < 6; m++) {
      const v = 0.1 + m * 0.145
      const pos: XYZ = [dx + d * r * v, h + Math.sin(v * PI) * level * r - 0.46 * v, z + e * r * v]
      for (const sign of [-1, 1]) {
        const width = 0.32 * (1 - v * 0.54)
        k.bar(
          ink,
          pos,
          [
            pos[0] + d * 0.32 + e * width * sign,
            pos[1] - 0.14 - v * 0.21,
            pos[2] + e * 0.32 - d * width * sign,
          ],
          0.079,
          0.009,
          3,
        )
      }
    }
  }
}
export function tree(k: Kit, x: number, z: number, h: number, muted = false) {
  const rand = seed(124 + Math.floor(x * 231 + z * 47))
  k.cyl(trunk, x, h * 0.29, z, 0.18, h * 0.58, 0.12, 7)
  const inks = muted
    ? ['#99854d', '#a49246', '#907341', '#b09453', '#74643a']
    : ['#6e783f', '#637238', '#536337', '#778446', '#919044', '#7e883c']
  for (let i = 0; i < 6; i++) {
    const a = i * 2.3999,
      dx = Math.cos(a) * h * 0.18,
      dz = Math.sin(a) * h * 0.18
    k.bar(trunk, [x, h * 0.36, z], [x + dx, h * 0.74, z + dz], 0.092, 0.041)
    for (let j = 0; j < 9; j++) {
      const f = h * (0.061 + rand() * 0.107)
      k.rock(
        select(inks, rand()),
        x + dx + (rand() - 0.5) * h * 0.23,
        h * (0.71 + rand() * 0.23),
        z + dz + (rand() - 0.5) * h * 0.22,
        f,
        f * 0.93,
        f * 1.14,
        rand() * 5,
        true,
      )
    }
  }
}
export function umbrella(k: Kit, x: number, z: number, ink: string, scale = 1) {
  k.cyl('#c4ac83', x, 1.26 * scale, z, 0.035, 2.52 * scale)
  for (let i = 0; i < 10; i++) {
    const geo = new T.CylinderGeometry(0.05, 1.26, 0.39, 1, 1, true, (TAU * i) / 10, TAU / 10)
    k.add(geo, i % 2 === 0 ? ink : '#fff0c5', [x, 2.4 * scale, z], [scale, scale, scale])
    geo.dispose()
    const a = ((i + 0.5) * TAU) / 10
    k.box(
      i % 2 === 0 ? ink : '#fff0c5',
      x + Math.sin(a) * 1.197 * scale,
      2.13 * scale,
      z + Math.cos(a) * 1.197 * scale,
      0.78 * scale,
      0.165 * scale,
      0.043,
      a,
    )
  }
  k.cyl('#f4e3ba', x, 2.65 * scale, z, 0.06, 0.16)
  k.cyl('#f8dbac', x, 0.81 * scale, z, 0.65 * scale, 0.068 * scale)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.22
    const tx = x + Math.sin(a) * scale,
      tz = z + Math.cos(a) * scale
    k.cyl('#413a34', tx, scale * 0.24, tz, 0.045, 0.48 * scale)
    k.box(ink, tx, 0.49 * scale, tz, 0.49 * scale, 0.09, 0.5 * scale, a)
    k.box(
      ink,
      tx + Math.sin(a) * 0.24 * scale,
      0.78 * scale,
      tz + Math.cos(a) * 0.24 * scale,
      0.49 * scale,
      0.5 * scale,
      0.065,
      a,
    )
  }
}
function cabinet(k: Kit, x: number, z: number, color: string, label: string, angle: number) {
  k.box(color, x, 0.89, z, 1.05, 1.78, 0.78, angle)
  const d = Math.cos(angle),
    l = Math.sin(angle)
  k.label(x + l * 0.398, 1.19, z + d * 0.398, 0.96, 0.9, angle, label, cream, color)
  k.box('#302e31', x + l * 0.403, 0.37, z + d * 0.403, 0.71, 0.19, 0.036, angle)
}
function dumpster(k: Kit, x: number, z: number) {
  k.box('#4a6c63', x, 0.61, z, 2, 1.08, 1.15)
  k.box('#353839', x, 1.17, z, 2.07, 0.15, 1.24)
  for (let i = 0; i < 5; i++) k.box('#324e45', x - 0.8 + 0.4 * i, 0.66, z + 0.58, 0.064, 0.85, 0.043)
  k.box('#d2ba8c', x, 0.72, z + 0.612, 0.45, 0.26, 0.02)
}
export function scenery(scene: T.Scene) {
  const k = new Kit(),
    r = seed(2886)
  for (const [x, z, h] of [
    [-26.6, -12, 6.5],
    [-13.5, -12.5, 5.1],
    [-21.6, -6, 6.5],
    [25, 6, 4.7],
    [-26.5, 11.3, 5.1],
    [20, 8.3, 5.3],
  ])
    palm(k, x, z, h, r() * PI)
  for (const [x, z, h] of [
    [-25.9, -16, 5.4],
    [-9, -21.1, 4.9],
    [5.3, -20.6, 4],
    [26.4, 18, 5.2],
    [-25.6, 15.3, 5],
    [-15.4, 15.9, 4.8],
    [4.3, 18.6, 3.9],
    [-5.6, -14, 3.5],
    [25.6, -12.6, 3.7],
  ])
    tree(k, x, z, h, r() > 0.57)
  for (const [x, z, h] of [
    [24.7, -10.9, 2.7],
    [-26.8, -6.4, 2.85],
    [-12.8, -7.3, 1.9],
    [-15.7, 9.9, 2.46],
    [20.2, -5.3, 2.1],
    [-4.8, 16, 2.1],
    [7, -6, 1.6],
    [24.7, 8.9, 2.6],
    [27.5, 14.4, 3.25],
    [-21.5, 18.7, 2.4],
    [4.3, -15.5, 2.75],
  ])
    cactus(k, x, z, h, r() * PI)
  for (let i = 0; i < 68; i++) {
    let x = (r() < 0.5 ? -1 : 1) * (26.4 + r() * 2.7),
      z = (r() - 0.5) * 40
    if (i % 2 === 0) {
      x = (r() - 0.5) * 51
      z = (r() < 0.5 ? -1 : 1) * (19.9 + r() * 1.65)
    }
    if (Math.abs(z) < 5.2 || Math.abs(x) < 4.9 || Math.abs(x) + Math.abs(z) > 45) continue
    shrub(k, x, z, 0.31 + r() * 0.62)
  }
  for (const [x, z] of [
    [-24, 18.9],
    [26.2, -16],
    [-11.5, -21.4],
    [13.5, -15.9],
    [-23.7, -19.91],
    [15.6, -7.7],
  ])
    dumpster(k, x, z)
  cabinet(k, -16.45, 9.83, '#bc3c23', 'POP', PI)
  cabinet(k, -11.1, -13.92, '#d65235', 'COLA', 0)
  for (const [x, z] of [
    [-12, 10.2],
    [-8.1, 10.2],
    [-17.8, 9.23],
    [8, 15.3],
    [22, 9.4],
    [-8.7, -14],
  ])
    pot(k, x, z, 0.74)
  // Timber utility poles and individual catenaries.
  const cables = new Kit()
  for (let i = 0; i < posts.length; i++) {
    const x = posts[i],
      z = -4.23
    k.cyl('#6c4d37', x, 3.16, z, 0.117, 6.32, 0.084, 9)
    for (const y of [5.46, 6.04]) {
      k.box('#775233', x, y, z, 0.125, 0.108, 1.83)
      for (const d of [-1, 1]) {
        k.bar('#766046', [x, y - 0.39, z], [x, y, z + d * 0.63], 0.033)
        k.cyl('#564943', x, y + 0.145, z + d * 0.79, 0.06, 0.21)
        if (i > 0 && (y > 6 || d === 1)) {
          const x2 = posts[i - 1]
          cables.curve(
            '#332f2b',
            [
              [x2, y + 0.19, z + d * 0.79],
              [(x + x2) * 0.5, y - 0.58 - i * 0.045, z + d * 0.82],
              [x, y + 0.19, z + d * 0.79],
            ],
            0.017,
          )
        }
      }
    }
    if (i % 2) k.cyl('#a7a598', x - 0.26, 4.76, z, 0.185, 0.64)
  }
  for (const [x, z] of [
    [-4.14, 4.44],
    [4.02, -4.5],
    [13.7, 4.36],
    [-20.2, 4.29],
  ]) {
    k.cyl(metal, x, 2.44, z, 0.073, 4.88, 0.047)
    k.cyl('#64584b', x, 0.33, z, 0.147, 0.66, 0.088)
    k.curve(
      metal,
      [
        [x, 4.74, z],
        [x, 5.12, z - 0.23],
        [x, 5.2, z - 1.72],
      ],
      0.049,
    )
    k.ball('#6c6259', x, 5.12, z - 1.7, 0.18, 0.11, 0.33)
    k.ball('#ffefb2', x, 5.05, z - 1.7, 0.14, 0.076, 0.24)
    if (x < 0 && x > -7) {
      k.box('#355746', x, 3.33, z, 1.72, 0.36, 0.12, 0.02)
      k.box('#395b43', x, 3.77, z, 1.51, 0.36, 0.108, PI / 2)
      k.label(x, 3.33, z + 0.1, 1.69, 0.34, 0.02, 'CENTRAL AVE', '#f5efd7', '#325f54')
      k.label(x, 3.33, z - 0.1, 1.69, 0.34, PI + 0.02, 'CENTRAL AVE', '#f5efd7', '#325f54')
      for (const dir of [-1, 1])
        k.label(x + 0.08 * dir, 3.77, z, 1.49, 0.34, (dir * PI) / 2, '60TH ST', '#f2ecd1', '#366a55')
    }
  }
  const power = cables.done({ shadow: false })
  power.name = 'lines'
  scene.add(power)
  const props = k.done()
  scene.add(props)
  for (const [x, z, d] of [
    [-26.4, 11.3, 1.85],
    [21, 7.9, 1.6],
    [-12.2, -7.3, 1.45],
    [-5, 15.5, 1.35],
    [25.1, -11.5, 2.05],
  ])
    ovalShadow(scene, x, 0.03, z, d, d * 0.8, 0.42)
  return props
}
