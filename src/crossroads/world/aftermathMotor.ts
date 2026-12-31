import { Kit, PI, ovalShadow } from './kit.ts'
import { vehicle } from './vehicles.ts'
import { chrome, cone, flare, gold, iron, lots, red, seat, teal, white } from './aftermathParts.ts'
import type { SetPiece } from './aftermathParts.ts'

const glass = '#38545d',
  blue = '#236aa5'
const sides = [-1, 1]

function rotatingLamps(s: SetPiece, w: number, y: number, z: number) {
  for (const d of sides) {
    const lamp = flare(s, [d * w, y, z], d > 0 ? 0xff3619 : 0x46aeff, 1.61, 0.88, 4.19)
    // Slow, soft alternation keeps reduced-motion stills readable too.
    s.animate.push((t) => {
      const intensity = 0.5 + 0.5 * Math.sin(t * 3.68 * d + d * 1.22)
      lamp.scale.setScalar(1.32 + intensity * 1.23)
      lamp.material.opacity = 0.28 + intensity * (0.55 + s.night * 0.14)
    })
  }
}

// Shared high-roof chassis with a short wheelbase, mirrors, rear doors and an
// independent patient compartment or a broadcast mast and roof-mounted dish.
function van(k: Kit, medical: boolean) {
  const livery = medical ? red : teal
  k.box('#454342', 0, 0.56, 0, 1.91, 0.59, 4.89)
  k.box(white, 0, 0.87, 0.63, 1.93, 0.81, 3.83)
  k.box(white, 0, 1.76, 0.79, 1.91, 1.21, 1.59)
  k.box(white, 0, 1.61, -1.04, 2.03, 2.38, 3.19)
  k.box('#e0d5bc', 0, 2.77, -1.05, 2.12, 0.15, 3.25)
  k.box(glass, 0, 1.75, 1.73, 1.78, 0.94, 0.23, 0, -0.42)
  k.box('#749196', 0, 1.99, 1.703, 1.71, 0.34, 0.025, 0, -0.42)
  k.box(white, 0, 2.27, 1.08, 1.96, 0.17, 1.16)
  k.box('#565658', 0, 0.82, 2.56, 1.11, 0.52, 0.12)
  for (let i = 0; i < 4; i++) k.box(chrome, 0, 0.68 + 0.101 * i, 2.63, 1.07, 0.033, 0.04)
  for (const d of sides) {
    k.box(chrome, 0, 0.51, d * 2.63, 2.12, 0.17, 0.14)
    k.box('#ffdf9a', d * 0.758, 0.91, 2.551, 0.39, 0.27, 0.08)
    k.box(white, d * 0.921, 1.8, 1.7, 0.102, 0.92, 0.12, 0, -0.42)
    k.box(glass, d * 0.976, 1.815, 1.037, 0.057, 0.74, 0.91)
    k.box('#789598', d * 1.01, 1.97, 1.038, 0.02, 0.24, 0.87)
    k.box(iron, d * 1.07, 1.67, 1.52, 0.24, 0.29, 0.16)
    k.box(livery, d * 1.026, 1.19, -1.04, 0.045, 0.19, 3.2)
    k.box(livery, d * 0.976, 1.19, 1.48, 0.045, 0.19, 1.88)
    k.box(livery, d * 1.027, 2.56, -1.04, 0.04, 0.08, 3.1)
    k.box(iron, d * 1.05, 0.84, -0.91, 0.04, 0.413, 1.14)
    k.box(chrome, d * 1.07, 0.84, -0.91, 0.02, 0.35, 1.07)
    k.box('#d8ceb4', d * 0.431, 1.69, -2.674, 0.79, 1.95, 0.055)
    k.box(glass, d * 0.431, 2, -2.709, 0.588, 0.62, 0.034)
    k.box(red, d * 0.879, 0.89, -2.673, 0.149, 0.36, 0.09)
    k.box(white, d * 0.879, 0.86, -2.731, 0.107, 0.086, 0.032)
    for (const z of [-1.74, 1.74]) {
      k.cyl(iron, d * 0.963, 0.422, z, 0.421, 0.29, 0.421, 18, 0, 0, PI / 2)
      k.cyl(chrome, d * 1.121, 0.422, z, 0.247, 0.037, 0.247, 16, 0, 0, PI / 2)
      k.cyl('#70695f', d * 1.15, 0.422, z, 0.116, 0.026, 0.116, 8, 0, 0, PI / 2)
    }
    if (medical) {
      for (let i = 0; i < 3; i++) k.box(blue, d * 1.047, 1.95, -1.68, 0.046, 1.045, 0.278, 0, (i * PI) / 3)
      k.box(white, d * 1.081, 1.95, -1.68, 0.035, 0.77, 0.055)
      k.label(d * 1.048, 1.94, -0.28, 1.114, 0.56, (d * PI) / 2, 'EMS', blue, white)
      k.box(d < 0 ? blue : red, d * 0.64, 2.89, 0.34, 0.56, 0.17, 0.32)
      k.box(red, d * 0.74, 2.91, -2.48, 0.38, 0.12, 0.24)
    } else {
      k.label(d * 1.045, 1.91, -1.02, 2.86, 0.84, (d * PI) / 2, 'NEWS  8', white, '#a53825', true)
    }
  }
  k.box('#a9a493', 0, 2.94, -1.45, 1.14, 0.25, 1.13)
  for (let i = 0; i < 6; i++) k.box(iron, 0, 3.08, -1.85 + i * 0.139, 0.79, 0.036, 0.044)
  if (medical) k.label(0, 2.595, 0.59, 1.83, 0.311, 0, 'AMBULANCE', red, white, true)
  else {
    k.box(chrome, 0, 2.92, -0.07, 1.29, 0.21, 0.75)
    k.cyl(iron, 0, 3.34, -0.07, 0.151, 0.91, 0.092)
    k.cyl('#c7c7b8', 0, 3.98, -0.13, 0.23, 0.45, 0.935, 25, 0, 0.53, 0.62)
    k.cyl('#efe3cb', -0.148, 4.16, -0.04, 0.88, 0.075, 0.91, 25, 0, 0.53, 0.62)
    k.bar(iron, [0, 3.74, -0.12], [-0.67, 4.77, 0.417], 0.038)
    k.ball(iron, -0.67, 4.77, 0.417, 0.117)
    k.cyl(iron, 0.81, 3.37, -2.3, 0.036, 1.23, 0.023, 6)
    k.ball(red, 0.81, 4.03, -2.3, 0.09)
  }
}
function tripod(k: Kit) {
  const x = -1.52,
    z = -1.93
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3
    k.bar(iron, [x, 1.42, z], [x + 0.51 * Math.sin(a), 0.011, z + 0.51 * Math.cos(a)], 0.047, 0.019)
  }
  k.box(iron, x, 1.58, z, 0.6, 0.33, 0.34)
  k.cyl('#474645', x - 0.39, 1.61, z, 0.118, 0.32, 0.184, 10, 0, 0, PI / 2)
  k.cyl(glass, x - 0.57, 1.61, z, 0.141, 0.027, 0.141, 10, 0, 0, PI / 2)
  k.box(red, x, 1.78, z, 0.17, 0.066, 0.102)
  k.curve(
    '#403833',
    [
      [x + 0.3, 1.49, z],
      [x + 0.31, 0.1, z - 0.1],
      [x + 0.36, 0.03, z + 0.6],
      [-0.95, 0.02, -0.3],
    ],
    0.023,
  )
}
function cordon(k: Kit) {
  for (const z of [-1.7, 1.72]) cone(k, -1.24, z, 0.97)
  k.box('#f4c751', -1.24, 0.855, 0.01, 0.032, 0.197, 3.47)
  for (let i = 0; i < 18; i++) k.box(iron, -1.24, 0.856, -1.56 + 0.184 * i, 0.037, 0.21, 0.064, 0, -0.42)
}

export function parkedResponse(s: SetPiece, kind: 'ambulance' | 'press' | 'patrol' | 'taxi') {
  const k = new Kit()
  // The hospital has an ambulance built into the emergency entrance. Its
  // standby lightbar is in the same world space as the arriving ambulance.
  if (kind === 'ambulance' && s.site === 'clinic') {
    seat(s, [14.56, 31.61, -PI / 2], -0.098)
    rotatingLamps(s, 0.63, 2.91, 1.18)
    for (const d of sides) cone(k, d * 1.19, 3.32, 0.7)
    k.label(0, 2.31, 2.021, 1.46, 0.244, 0, 'RESCUE', red, white, true)
    s.group.add(k.done())
    return
  }
  seat(s, lots[s.site].bay)
  if (kind === 'ambulance' || kind === 'press') {
    van(k, kind === 'ambulance')
    ovalShadow(s.group, 0, 0.03, 0.02, 3.95, 6.91, 0.61)
    if (kind === 'ambulance') {
      rotatingLamps(s, 0.64, 3.03, 0.34)
      cone(k, -1.23, -2.63)
    } else tripod(k)
  } else {
    const police = kind === 'patrol'
    s.group.add(vehicle(police ? '#283844' : '#e5a327', police ? 'patrol' : undefined))
    if (police) {
      rotatingLamps(s, 0.41, 2.104, 0)
      cordon(k)
    } else {
      k.box(iron, 0, 1.92, -0.09, 1.02, 0.18, 0.52)
      k.box(gold, 0, 2.056, -0.09, 0.87, 0.294, 0.414)
      for (const d of sides) k.ball('#fff0bb', d * 0.369, 2.048, -0.088, 0.088, 0.108, 0.18)
      if (s.night > 0.12) flare(s, [0, 2.19, -0.09], 0xffb828, 1.32, s.night * 0.66)
    }
    for (const d of sides) {
      if (police) {
        k.label(d * 0.904, 0.85, 0.27, 1.436, 0.382, (d * PI) / 2, 'POLICE', iron, white)
      } else {
        k.label(0, 2.038, -0.09 + d * 0.215, 0.84, 0.244, d < 0 ? PI : 0, 'TAXI', iron, gold, true)
        k.box(iron, d * 0.901, 0.99, 0.02, 0.023, 0.199, 3.63)
        for (let i = 0; i < 28; i++)
          k.box(white, d * 0.92, 0.99 + ((i % 2) - 0.5) * 0.096, -1.73 + 0.129 * i, 0.024, 0.092, 0.128)
      }
    }
  }
  if (s.night > 0.05) {
    const van = kind === 'ambulance' || kind === 'press'
    for (const d of sides)
      flare(s, [d * (van ? 0.74 : 0.68), 0.92, van ? 2.64 : 2.139], 0xffdd9a, 1.08, s.night * 0.72, 3.65)
  }
  s.group.add(k.done())
}
