import * as T from 'three'
import { Kit, PI, TAU, select } from './kit.ts'
import type { Ink } from './kit.ts'
import {
  Stage,
  blue,
  brass,
  edge,
  group,
  ink,
  iron,
  paper,
  print,
  red,
  teal,
  tin,
  walnut,
  white,
} from './cityRoomSet.ts'

export function clock(s: Stage, x: number, y: number, z: number, r = 0.215) {
  const k = s.set
  k.cyl(iron, x, y, z, r, 0.08, r, 42, 0, PI / 2)
  k.cyl('#bba685', x, y, z + 0.043, r * 0.946, 0.016, r * 0.946, 42, 0, PI / 2)
  k.cyl('#fff6d4', x, y, z + 0.055, r * 0.9, 0.019, r * 0.9, 42, 0, PI / 2)
  for (let j = 0; j < 60; j++) {
    const a = (j * PI) / 30,
      major = j % 5 === 0
    k.box(
      ink,
      x + Math.sin(a) * r * 0.79,
      y + Math.cos(a) * r * 0.79,
      z + 0.069,
      r * (major ? 0.048 : 0.015),
      r * (major ? 0.137 : 0.057),
      0.006,
      0,
      0,
      -a,
    )
  }
  const needle = (length: number, width: number, hue: string, d: number) => {
    const hand = new Kit()
    hand.box(hue, 0, length * r * 0.418, 0, width * r, length * r, 0.004)
    return group(s.scene, hand, x, y, z + d, 0, 0, 0, false)
  }
  const hours = needle(0.54, 0.067, ink, 0.079),
    minutes = needle(0.77, 0.044, ink, 0.085),
    seconds = needle(0.83, 0.022, red, 0.09)
  k.cyl(red, x, y, z + 0.094, 0.014, 0.008, 0.014, 12, 0, PI / 2)
  s.motion.push((time, m) => {
    hours.rotation.z = (-(m % 720) * TAU) / 720
    minutes.rotation.z = (-(m % 60) * TAU) / 60
    seconds.rotation.z = (-Math.floor(time % 60) * TAU) / 60
  })
  s.pool(x + 0.018, y - 0.035, z - 0.034, r * 3.2, r * 3.33, '#342616', 0.69, 0, 0, true)
}

export function yucca(s: Stage, x: number, y: number, z: number, scale: number) {
  const k = new Kit()
  const terracotta = '#ae5231'
  k.cyl(terracotta, 0, 0.138, 0, 0.124, 0.276, 0.191, 16)
  k.cyl('#d37b48', 0, 0.24, 0, 0.195, 0.047, 0.201, 16)
  k.cyl('#422b1b', 0, 0.278, 0, 0.176, 0.012, 0.176, 16)
  k.cyl('#8d5c38', 0, 0.016, 0, 0.161, 0.03, 0.164, 16)
  for (let j = 0; j < 44; j++) {
    const a = j * 2.39996
    const span = 0.32 + 0.53 * s.rng()
    const width = 0.023 + s.rng() * 0.021
    const tilt = 0.16 + (1.2 * j) / 44
    const dx = Math.sin(a) * Math.sin(tilt),
      dz = Math.cos(a) * Math.sin(tilt)
    const geo = new T.CylinderGeometry(0.001, 1, 1, 5)
    k.add(
      geo,
      select(['#6a7c4e', '#4a6740', '#586a39', '#798549', '#819066', '#3b5944'], s.rng()),
      [dx * span * 0.51, 0.269 + Math.cos(tilt) * span * 0.49, dz * span * 0.51],
      [width * 1.5, span, 0.012],
      [tilt, a, 0],
    )
    geo.dispose()
  }
  const g = group(s.scene, k, x, y, z)
  g.scale.setScalar(scale)
  s.contact(x, y + 0.003, z, 0.78 * scale, 0.76 * scale)
}

export function mug(s: Stage, x: number, y: number, z: number, col: string, coffee = true) {
  const k = s.set
  k.cyl(col, x, y + 0.071, z, 0.061, 0.142, 0.068, 21)
  k.cyl(white, x, y + 0.143, z, 0.069, 0.008, 0.069, 21)
  k.cyl(coffee ? '#351d10' : '#807971', x, y + 0.148, z, 0.059, 0.002, 0.059, 21)
  k.curve(
    col,
    [
      [x + 0.041, y + 0.118, z],
      [x + 0.104, y + 0.122, z],
      [x + 0.11, y + 0.068, z],
      [x + 0.057, y + 0.038, z],
    ],
    0.011,
  )
  s.contact(x, y + 0.003, z, 0.31, 0.27, 0.61)
}
export function deskPhone(s: Stage, x: number, y: number, z: number, yaw = 0) {
  const k = new Kit()
  k.box('#313135', 0, 0.043, 0, 0.25, 0.075, 0.22)
  k.box('#565551', 0, 0.087, 0, 0.241, 0.04, 0.212, 0, 0.217)
  k.box('#a6b390', 0.042, 0.121, -0.049, 0.124, 0.026, 0.057, 0, 0.217)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++)
      k.box(
        j === 3 && i === 2 ? red : '#b8ae93',
        0.004 + i * 0.035,
        0.114 - j * 0.006,
        -0.004 + j * 0.027,
        0.026,
        0.015,
        0.022,
        0,
        0.217,
      )
  for (const i of [-1, 1]) k.cyl('#292a2e', -0.08, 0.143, i * 0.096, 0.044, 0.074, 0.049, 14)
  k.box('#34343a', -0.079, 0.169, 0, 0.072, 0.049, 0.204)
  const cord: [number, number, number][] = []
  for (let j = 0; j < 76; j++) {
    const arc = (PI * j) / 75
    cord.push([
      -0.074 - 0.174 * Math.sin(arc) + 0.012 * Math.sin(j * PI * 0.52),
      0.013 + 0.144 * (1 - j / 75) ** 4 + 0.009 * Math.cos(j * PI * 0.52),
      0.133 - 0.216 * (j / 75),
    ])
  }
  k.curve('#282427', cord, 0.005, 104)
  group(s.scene, k, x, y, z, yaw)
  s.contact(x, y + 0.003, z, 0.55, 0.39)
}

export function documents(k: Kit, x: number, y: number, z: number, height: number, w = 0.286, angle = 0) {
  const d = w * 1.24
  const n = Math.max(1, Math.ceil(height / 0.027))
  for (let i = 0; i < n; i++) {
    const theta = angle + 0.064 * Math.sin(i * 27)
    const h = height / n
    k.box('#d7c69d', x, y + (i + 0.5) * h, z, w, h, d, theta)
    k.box(
      i % 4 === 0 ? '#c69857' : i % 4 === 2 ? '#83a5a6' : white,
      x,
      y + (i + 1) * h,
      z,
      w + 0.015,
      0.003,
      d + 0.008,
      theta,
    )
  }
  k.box(paper, x, y + height + 0.003, z, w * 0.9, 0.004, d * 0.9, angle)
  for (let j = 0; j < 4; j++)
    k.box('#907960', x, y + height + 0.006, z - d * 0.29 + j * 0.017, w * 0.6, 0.002, 0.003, angle)
}
export function files(
  k: Kit,
  r: () => number,
  x: number,
  y: number,
  z: number,
  count: number,
  span = 0.066,
  office = false,
) {
  for (let i = 0; i < count; i++) {
    const color = select(
      office
        ? ['#b77144', '#43585a', '#6f4c30', '#a57f50', '#92624a']
        : ['#dec696', '#e8d3a3', '#f5e1b1', '#caba94', '#e9cc9e'],
      r(),
    )
    const height = 0.298 + r() * 0.074
    const width = span * 0.89
    const xx = x + i * span
    const front = z + r() * 0.026
    const slip = select(['#ec8962', '#719e94', '#d1a147', '#dbbc82', '#65747d', '#ae4836'], r())
    const lean = i === count - 1 ? 0.065 : 0
    k.box(color, xx, y + height * 0.5, front - 0.118, width, height, 0.236, 0, 0, -lean)
    k.box(office ? white : slip, xx, y + height * 0.77, front + 0.004, width * 0.91, 0.063, 0.009)
    k.box(office ? ink : white, xx, y + height * 0.77, front + 0.011, width * 0.65, 0.008, 0.005)
    k.box(office ? brass : slip, xx, y + 0.044, front + 0.005, width * 0.88, 0.02, 0.01)
    if (!office) k.box(slip, xx, y + height + 0.014, front - 0.051, width * 0.78, 0.03, 0.077)
  }
}

export function rollingChair(s: Stage, x: number, z: number, color: string, yaw: number) {
  const k = new Kit()
  k.cyl(iron, 0, 0.281, 0, 0.04, 0.425, 0.034)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      dx = Math.sin(a) * 0.29,
      dz = Math.cos(a) * 0.29
    k.bar(iron, [0, 0.15, 0], [dx, 0.085, dz], 0.032, 0.02)
    k.cyl(ink, dx, 0.049, dz, 0.047, 0.043, 0.046, 12, 0, PI / 2)
  }
  k.box(color, 0, 0.53, 0, 0.55, 0.109, 0.48)
  k.box(iron, 0, 0.46, 0, 0.51, 0.049, 0.46)
  k.box(iron, 0, 0.737, -0.262, 0.094, 0.69, 0.06, 0, -0.12)
  k.box(color, 0, 0.925, -0.29, 0.55, 0.632, 0.108, 0, -0.127)
  for (let j = 0; j < 4; j++)
    k.box(color, 0, 0.739 + 0.119 * j, -0.208 - j * 0.015, 0.527, 0.107, 0.09, 0, -0.127)
  for (const d of [-1, 1]) {
    k.bar(iron, [d * 0.252, 0.456, 0], [d * 0.317, 0.754, -0.012], 0.021)
    k.box(ink, d * 0.315, 0.762, 0, 0.072, 0.046, 0.297)
  }
  group(s.scene, k, x, 0, z, yaw)
  s.contact(x, 0.009, z, 1.44, 1.15)
}

export function terminal(
  s: Stage,
  x: number,
  y: number,
  z: number,
  yaw: number,
  screen: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  housing: Ink = '#d1c7ac',
  size = 0.48,
) {
  const k = new Kit()
  k.box(housing, 0, 0.055, 0, 0.36, 0.098, 0.35)
  k.box(housing, 0, 0.302, 0, 0.49, 0.414, 0.39)
  k.box(housing, 0, 0.3, 0.207, 0.519, 0.453, 0.092)
  k.box(ink, 0, 0.32, 0.255, 0.447, 0.336, 0.02)
  for (let j = 0; j < 7; j++) k.box('#646056', 0, 0.519, -0.118 + j * 0.021, 0.35, 0.004, 0.007)
  k.box(tin, 0.129, 0.121, 0.26, 0.115, 0.02, 0.015)
  k.box(teal, 0.207, 0.122, 0.262, 0.017, 0.01, 0.015)
  k.box(housing, 0.025, 0.024, 0.42, 0.453, 0.032, 0.15, 0, 0.084)
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 4; j++)
      k.box('#969182', -0.168 + i * 0.032, 0.049 - j * 0.002, 0.37 + j * 0.031, 0.028, 0.016, 0.024, 0, 0.084)
  const scale = size / 0.5
  group(s.scene, k, x, y, z, yaw).scale.setScalar(scale)
  const face = s.art(
    x + 0.267 * scale * Math.sin(yaw),
    y + 0.32 * scale,
    z + 0.267 * scale * Math.cos(yaw),
    0.42 * scale,
    0.31 * scale,
    screen,
    { yaw, light: 1, quality: 384 },
  )
  s.contact(x, y + 0.003, z, 0.99 * scale, 0.92 * scale)
  return face
}

export function poster(
  s: Stage,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  title: string,
  style = 'teal',
) {
  const k = s.set
  const accent = style === 'teal' ? teal : style === 'gold' ? '#bd7b32' : red
  k.box(walnut, x, y, z, w + 0.066, h + 0.066, 0.039)
  k.box('#d2ad71', x, y, z + 0.019, w + 0.027, h + 0.027, 0.012)
  return s.art(x, y, z + 0.026, w, h, (c, W, H) => {
    c.fillStyle = white
    c.fillRect(0, 0, W, H)
    c.fillStyle = accent
    c.fillRect(W * 0.06, H * 0.047, W * 0.88, H * 0.62)
    c.fillStyle = '#f6d277'
    c.beginPath()
    c.arc(W * 0.608, H * 0.266, W * 0.16, 0, TAU)
    c.fill()
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#c77e4e', '#98432a', '#392925'][i]
      c.beginPath()
      c.moveTo(0.06 * W, 0.67 * H)
      for (let j = 0; j < 12; j++)
        c.lineTo((0.06 + (0.88 * j) / 11) * W, (0.35 + i * 0.093 + Math.sin((j + i) * 1.337) * 0.046) * H)
      c.lineTo(W * 0.94, H * 0.67)
      c.fill()
    }
    print(c, title, 0.5 * W, H * 0.765, H * 0.1, W * 0.84, teal)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = blue
      c.fillRect(0.09 * W, H * (0.857 + i * 0.024), W * (i % 3 === 2 ? 0.59 : 0.82), H * 0.01)
    }
  })
}
export function cabinet(s: Stage, x: number, z: number, color: string, count = 4) {
  const k = s.set
  const h = count * 0.32
  k.box(iron, x, h / 2, z, 0.572, h, 0.654)
  for (let j = 0; j < count; j++) {
    const y = 0.163 + j * 0.32
    const lip = z + 0.335 + (j === count - 2 ? 0.054 : 0)
    k.box(color, x, y, lip - 0.03, 0.568, 0.309, 0.135)
    k.box('#a7987a', x, y + 0.05, lip + 0.043, 0.213, 0.077, 0.018)
    k.box(white, x, y + 0.05, lip + 0.053, 0.184, 0.056, 0.014)
    k.box('#45342a', x, y + 0.056, lip + 0.061, 0.129, 0.008, 0.006)
    k.box(tin, x, y - 0.05, lip + 0.065, 0.178, 0.031, 0.028)
    k.cyl(brass, x + 0.218, y + 0.067, lip + 0.051, 0.019, 0.021, 0.019, 10, 0, PI / 2)
  }
  s.contact(x, 0.009, z, 0.97, 1.18)
}
export function vent(k: Kit, x: number, y: number, z: number, w = 0.57) {
  k.box(tin, x, y, z, w, 0.19, 0.05)
  for (let i = 0; i < 6; i++)
    k.box(iron, x, y - 0.062 + 0.026 * i, z + 0.033, w - 0.05, 0.011, 0.018, 0, 0.23)
}
export function pencilCup(k: Kit, x: number, y: number, z: number, paint = teal) {
  k.cyl(paint, x, y + 0.068, z, 0.062, 0.132, 0.059, 19)
  for (let i = 0; i < 8; i++) {
    const t = i * 2.4,
      dx = Math.sin(t) * 0.088,
      dz = Math.cos(t) * 0.088
    const h = 0.205 + (0.056 * ((i * 3) % 5)) / 5
    k.bar(select([edge, red, ink, blue, '#f4b44b'], i / 8), [x, y + 0.02, z], [x + dx, y + h, z + dz], 0.009)
    k.bar(white, [x + dx, y + h, z + dz], [x + dx * 1.07, y + h + 0.024, z + dz * 1.07], 0.009, 0.001)
  }
}
