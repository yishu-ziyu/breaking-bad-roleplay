import * as T from 'three'
import { Kit, PI, TAU, ovalShadow, paintMat, seed, select } from './kit.ts'
import { chrome, flare, gold, iron, lots, mast, red, seat, teal, white } from './aftermathParts.ts'
import type { SetPiece } from './aftermathParts.ts'

const wood = '#855436'
const flags = ['#bc442e', '#eab638', '#298f83', '#f7df9c', '#d36644']
function bunting(k: Kit, length: number, height: number, depth: number) {
  const value = (x: number) => height - 0.45 + 0.45 * ((x * 2) / length) ** 2
  k.curve(
    '#584336',
    [
      [-length / 2, height, depth],
      [0, height - 0.45, depth],
      [length / 2, height, depth],
    ],
    0.021,
  )
  const shape = new T.BufferGeometry()
  shape.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.09, -1, 0.14, 0.5, 0, 0, 0.5, 0, 0, 0.09, -1, 0.14, -0.5, 0, 0],
      3,
    ),
  )
  shape.computeVertexNormals()
  const n = Math.round(length / 0.44)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * length) / n - length / 2
    k.add(
      shape,
      flags[i % flags.length],
      [x, value(x), depth],
      [(length / n) * 0.84, 0.52 + 0.077 * Math.sin(i), 0.54],
      [0.15 * Math.sin(i * 3), 0, (3.52 * x) / (length * length)],
    )
  }
  shape.dispose()
}

function opening(s: SetPiece, k: Kit, w: number, h: number) {
  const width = Math.max(s.site === 'diner' || s.site === 'radio' ? 9.05 : 4.6, w + 0.51)
  const top = Math.max(3.62, h + 0.97)
  const z = ['school', 'motel', 'clinic', 'civic', 'home'].includes(s.site) ? 2.16 : 1.31
  for (const d of [-1, 1]) {
    mast(k, (d * width) / 2, z, top)
    k.ball(gold, (d * width) / 2, top + 0.03, z, 0.092)
    if (s.night > 0.02) flare(s, [(d * width) / 2, top + 0.08, z], 0xffbf52, 0.93, 0.87 * s.night)
  }
  bunting(k, width, top, z)
  const y = Math.min(h - 0.27, 1.77)
  const left = s.site === 'clinic' ? -0.61 : 0
  k.box('#233937', left, y, 0, 1.81, 0.73, 0.149)
  k.label(left, y, 0.088, 1.66, 0.613, 0, 'O P E N', '#ffc575', '#293d39', true)
  for (let i = -3; i <= 3; i++)
    for (const d of [-1, 1]) k.ball(gold, left + i * 0.239, y + 0.332 * d, 0.087, 0.034)
  flare(s, [left, y, 0.162], 0xff8f38, 2.55, 0.16 + s.night * 0.52, 4.15)
}

function closed(s: SetPiece, k: Kit, w: number, h: number) {
  if (s.site === 'mesa' || s.site === 'home' || s.site === 'yard') {
    for (const d of [-1, 1]) {
      k.box(wood, 0, h * 0.53, 0.087, w, 0.21, 0.073, 0, 0, d * 0.36)
      k.box(wood, d * 0.41 * w, h / 2, 0, 0.146, h, 0.139)
    }
  } else {
    k.box('#594c44', 0, h * 0.5, -0.056, w + 0.12, h, 0.083)
    const n = Math.round(h / 0.157)
    for (let i = 0; i < n; i++) {
      k.box(i < 3 ? '#756a5d' : '#a3937c', 0, ((i + 0.5) * h) / n, 0.012, w, h / n - 0.019, 0.065, 0, -0.13)
    }
    for (const d of [-1, 1]) k.box('#574c45', (d * w) / 2, h * 0.5, 0.1, 0.106, h, 0.219)
    k.box(iron, 0, 0.126, 0.125, w, 0.17, 0.048)
    k.box(chrome, 0, 0.27, 0.186, 0.19, 0.22, 0.113)
    k.box(gold, 0, 0.18, 0.29, 0.183, 0.15, 0.13)
  }
  const span = Math.min(w + 0.23, 2.45),
    y = h * 0.59
  const left = s.site === 'clinic' ? -0.47 : 0
  k.box('#713225', left, y, 0.184, span, 0.74, 0.086)
  k.label(left, y, 0.231, span - 0.06, 0.65, 0, 'CLOSED', white, '#ad3323', true)
  for (const d of [-1, 1]) k.ball(chrome, left + d * (span / 2 - 0.074), y + 0.29, 0.249, 0.027)
  const offset = s.site === 'motel' || s.site === 'home' ? 1.53 : 0.8
  for (const d of [-1, 1]) {
    k.box(iron, d * 0.92, 0.56, offset, 0.12, 1.12, 0.12)
    k.box(iron, d * 0.92, 0.043, offset, 0.26, 0.088, 0.63)
    k.cyl(gold, d * 0.92, 1.175, offset, 0.093, 0.112)
  }
  k.box(white, 0, 0.86, offset, 2.42, 0.27, 0.088)
  for (let i = 0; i < 10; i++) k.box(red, -1.081 + 0.24 * i, 0.86, offset, 0.125, 0.294, 0.106, 0, 0, -0.45)
}

function vigil(s: SetPiece, k: Kit) {
  const r = seed(3473),
    flowers = ['#df4634', '#eed19f', '#eaa827', '#fff1d4', '#cc5265', '#d67827']
  for (const d of [-1, 1]) k.bar(wood, [d * 0.41, 0.02, -0.21], [d * 0.094, 1.875, 0.046], 0.048)
  k.bar(wood, [0.06, 1.62, 0.05], [0, 0.018, -0.61], 0.039)
  const ring = new T.TorusGeometry(0.575, 0.119, 6, 36)
  k.add(ring, '#395945', [0, 1.492, 0.057], [1, 1, 1])
  ring.dispose()
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    const x = Math.sin(a) * 0.594,
      y = 1.492 + 0.587 * Math.cos(a)
    k.rock(
      select(['#517047', '#406148', '#8d9c61'], r()),
      x * 1.07,
      y + 0.029,
      0.118,
      0.15,
      0.156,
      0.056,
      r() * 0.28,
      true,
    )
    k.rock(select(flowers, r()), x, y, 0.21, 0.092 + r() * 0.036, 0.093 + r() * 0.034, 0.092, r(), true)
    k.rock(gold, x, y + 0.02, 0.292, 0.043, 0.043, 0.024, r(), true)
  }
  k.box('#e1d0b6', 0, 1.49, 0.201, 1.49, 0.277, 0.041, 0, 0, -0.05)
  k.label(0, 1.488, 0.232, 1.41, 0.223, 0, 'IN MEMORY', '#784132', '#f2dfc3', s.night > 0.04)
  for (const d of [-1, 1]) {
    k.cyl('#af6143', d * 0.85, 0.21, 0, 0.222, 0.42, 0.306, 8)
    k.cyl('#dec69c', d * 0.85, 0.374, 0, 0.302, 0.074, 0.313, 8)
    for (let i = 0; i < 18; i++) {
      const x = d * 0.85 + (r() - 0.5) * 0.67,
        y = 0.651 + r() * 0.359,
        z = (r() - 0.5) * 0.48
      k.bar('#395841', [d * 0.85, 0.304, 0.01], [x, y, z], 0.025)
      k.rock('#597658', x, y - 0.105, z, 0.084, 0.147, 0.09, r(), true)
      k.rock(select(flowers, r()), x, y, z, 0.108, 0.135, 0.109, r(), true)
    }
  }
  const candles = new Kit()
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.193,
      z = 0.665 - 0.214 * (x * x) + r() * 0.13,
      h = 0.175 + r() * 0.17
    k.cyl(i % 3 === 0 ? '#b83e28' : white, x, h / 2, z, 0.067, h, 0.067, 9)
    k.cyl(gold, x, h - 0.019, z, 0.069, 0.061, 0.067, 9)
    candles.ball('#ffdc93', x, h + 0.071, z, 0.039, 0.089, 0.039)
    if (i % 4 === 2) {
      const glow = flare(s, [x, h + 0.076, z], 0xff9c26, 1.04, 0.69, 2.42)
      s.animate.push((t) => {
        glow.material.opacity =
          (0.49 + 0.39 * s.night) * (0.86 + 0.061 * Math.sin(i + t * 9.57) + 0.095 * Math.sin(t * 6.19 + i * 3))
      })
    }
  }
  s.group.add(candles.done({ shadow: false, material: new T.MeshBasicMaterial({ vertexColors: true }) }))
  ovalShadow(s.group, 0, 0.027, 0.28, 3.28, 1.78, 0.54)
}

function gathering(s: SetPiece, k: Kit) {
  // A roadside potluck: shade, urn, folding chairs, a cooler and paper cups.
  const x = 0.19
  k.box('#b0402c', x, 0.626, 0, 1.66, 0.877, 0.849)
  k.box(white, x, 1.096, 0, 1.867, 0.109, 0.986)
  k.box('#dbbf8e', x, 0.387, 0, 1.668, 0.129, 0.866)
  for (const d of [-1, 1]) {
    k.cyl(iron, x + d * 0.625, 0.209, 0.439, 0.211, 0.083, 0.211, 13, 0, PI / 2)
    k.cyl(chrome, x + d * 0.625, 0.209, 0.491, 0.102, 0.049, 0.102, 10, 0, PI / 2)
    k.cyl(chrome, x + d * 0.796, 1.785, 0, 0.038, 1.41)
  }
  for (let i = 0; i < 13; i++) {
    const u = x - 1.036 + i * 0.173,
      ink = i % 2 ? white : red
    for (const d of [-1, 1]) k.box(ink, u, 2.365, d * 0.336, 0.177, 0.064, 0.72, 0, d * 0.238)
    k.box(ink, u, 2.185, 0.683, 0.175, 0.209, 0.063)
  }
  k.label(x, 0.839, 0.44, 1.52, 0.341, 0, 'COMMUNITY', white, '#ad3f2b')
  k.cyl('#685046', x - 0.559, 1.41, -0.064, 0.184, 0.51)
  k.cyl(chrome, x - 0.559, 1.684, -0.064, 0.189, 0.074)
  for (let i = 0; i < 7; i++) k.cyl(white, x - 0.187 + 0.115 * i, 1.248, 0.19, 0.048, 0.186, 0.064)
  for (const d of [-1, 1]) {
    const u = d * 1.31
    for (const side of [-1, 1]) {
      k.bar(iron, [u + side * 0.236, 0, 0.69], [u + side * 0.236, 0.98, 0.12], 0.026)
      k.bar(iron, [u + side * 0.236, 0, 0.144], [u + side * 0.236, 0.51, 0.689], 0.026)
    }
    k.box(teal, u, 0.501, 0.451, 0.53, 0.054, 0.546)
    k.box(teal, u, 0.908, 0.16, 0.53, 0.215, 0.077)
  }
  k.box(teal, -0.299, 0.212, 0.793, 0.635, 0.384, 0.428)
  k.box(white, -0.299, 0.427, 0.793, 0.677, 0.1, 0.477)
  mast(k, -1.46, -0.47, 3.168)
  mast(k, 1.67, -0.47, 3.343)
  bunting(k, 3.12, 3.24, -0.47)
  ovalShadow(s.group, 0, 0.022, 0.08, 4.314, 2.12, 0.53)
  if (s.night > 0.02) flare(s, [x, 1.963, 0.027], 0xffb54d, 1.83, 0.623 * s.night, 4.12)
}
export function sidewalk(s: SetPiece, effect: 'vigil' | 'gathering' | 'shutter' | 'open') {
  const k = new Kit()
  const lot = lots[s.site]
  if (effect === 'shutter' || effect === 'open') {
    const [w, h, y] = lot.lintel
    seat(s, lot.entrance, y)
    if (effect === 'open') opening(s, k, w, h)
    else closed(s, k, w, h)
  } else {
    seat(s, s.occupied && lot.alternate ? lot.alternate : lot.walk)
    if (effect === 'vigil') vigil(s, k)
    else gathering(s, k)
  }
  if (effect === 'open' || effect === 'shutter') {
    const open = effect === 'open'
    const word = open ? 'O P E N' : 'CLOSED'
    const base = open ? '#194d46' : '#9d3022'
    if (s.site === 'motel') {
      // Mask the old VACANCY marquee on both sides for the life of this branch.
      k.box(base, 7.86, 2.626, 8.583, 3.77, 0.813, 0.71, -0.24)
      for (const side of [-1, 1])
        k.label(
          7.86 - 0.087 * side,
          2.626,
          8.583 + 0.358 * side,
          3.69,
          0.75,
          side > 0 ? -0.24 : PI - 0.24,
          word,
          white,
          base,
          true,
        )
    }
    // A second notice faces the street when the door is behind pillars or an awning.
    const second = lot.notice
    if (second) {
      const [x, y, z, hook] = second
      const wide = s.site === 'yard'
      for (const d of [-1, 1]) {
        const postX = x + d * (wide ? 1.17 : 0.69)
        k.bar(iron, [postX, y, z], [postX, hook, z], wide ? 0.065 : 0.021)
        if (s.site === 'radio') k.bar(iron, [postX, hook, z], [postX, hook, -0.74], 0.035)
      }
      const span = wide ? 2.74 : 1.64,
        height = wide ? 0.94 : 0.64
      k.box(white, x, y, z, span, height, 0.09)
      k.label(x, y, z + 0.052, span - 0.09, height - 0.07, 0, word, white, base, true)
    }
  }
  const material = paintMat()
  if ((effect === 'vigil' || effect === 'gathering') && s.night > 0.04) {
    // Small amounts of amber bounce lift colours in the wreath and canopy
    // without putting an extra dynamic light on every object in town.
    material.emissive.set('#ff9149')
    material.emissiveIntensity = 0.036 * s.night
    if (effect === 'vigil')
      s.animate.push((t) => {
        material.emissiveIntensity = (0.041 + 0.004 * Math.sin(6.2 * t) + 0.003 * Math.sin(9.5 * t)) * s.night
      })
  }
  s.group.add(k.done({ material }))
}
