import * as T from 'three'
import { Kit, PI, ovalShadow } from './kit.ts'
import { parked } from './path.ts'
const tire = '#2e2b2c',
  light = '#eee2bf',
  panel = '#9b9a8d',
  blue = '#344c55',
  windowBlue = '#415f68'
type Type = 'truck' | 'van' | 'patrol'
export function vehicle(paint: string, kind?: Type) {
  const k = new Kit()
  const rv = kind === 'van',
    truck = kind === 'truck',
    v = rv ? 1.17 : 0.87,
    length = rv ? 3.35 : 2.07
  k.box('#473f37', 0, 0.39, 0, v * 1.72, 0.37, length * 1.74)
  k.box(paint, 0, 0.79, 0, v * 2, 0.75, length * 2)
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      const z = length * (dz * (rv ? 0.64 : 0.645))
      k.cyl(tire, dx * v, 0.4, z, 0.405, 0.29, 0.405, 17, 0, 0, PI / 2)
      k.cyl('#bdb6a7', dx * (v + 0.159), 0.4, z, 0.235, 0.052, 0.235, 12, 0, 0, PI / 2)
      k.cyl('#665b52', dx * (v + 0.193), 0.4, z, 0.085, 0.02, 0.085, 8, 0, 0, PI / 2)
    }
    k.box(panel, 0, 0.54, dx * length, v * 2 + 0.084, 0.183, 0.173)
    k.box('#fcce85', dx * v * 0.77, 0.88, length + 0.012, 0.32, 0.175, 0.045)
    k.box('#b23421', dx * v * 0.77, 0.838, -length - 0.02, 0.27, 0.265, 0.07)
    k.box(panel, dx * v * 1.14, 1.51, 0.78, 0.25, 0.155, 0.18)
  }
  k.box('#413f3d', 0, 0.849, length + 0.028, v * 0.97, 0.29, 0.058)
  for (let i = 0; i < 3; i++) k.box(panel, 0, 0.749 + i * 0.1, length + 0.068, v, 0.021, 0.01)
  k.box('#ebc278', 0, 0.614, -length - 0.096, 0.39, 0.12, 0.018)
  if (rv) {
    k.box(paint, 0, 1.965, 0, 2.343, 1.82, 6.69)
    k.box('#b49771', 0, 2.87, 0, 2.38, 0.113, 6.76)
    k.box('#dddbbf', 0, 2.98, 0, 2.35, 0.124, 6.63)
    k.box('#51382a', 0, 1.57, 0, 2.39, 0.39, 6.745)
    k.box('#bd8345', 0, 1.27, 0, 2.393, 0.17, 6.75)
    k.box('#b39760', 0, 2.74, 0, 2.392, 0.075, 6.75)
    for (const d of [-1, 1]) {
      k.box(blue, d * 0.547, 2.19, length, 0.987, 0.886, 0.069)
      k.box(windowBlue, d * 0.546, 2.41, length + 0.04, 0.925, 0.352, 0.018)
      for (const t of [-2.18, -0.59, 2.49]) {
        k.box('#eee5c7', d * 1.189, 2.19, t, 0.056, 0.91, 1.42)
        k.box(blue, d * 1.23, 2.19, t, 0.046, 0.81, 1.31)
        k.box('#708680', d * 1.26, 2.37, t, 0.027, 0.34, 1.27)
        k.box('#52493b', d * 1.278, 2.18, t, 0.032, 0.86, 0.072)
      }
      k.box(panel, d * 1.213, 1.74, 0.912, 0.042, 2.21, 1.05)
      k.box(light, d * 1.253, 1.74, 0.912, 0.042, 2.14, 0.96)
      k.box(blue, d * 1.29, 2.19, 0.91, 0.038, 0.72, 0.56)
      k.box('#8e6848', d * 1.29, 1.24, 0.88, 0.034, 0.15, 0.91)
      k.box('#d7c89c', d * 0.87, 2.2, -3.402, 0.048, 2.03, 0.077)
      k.box('#dbbe86', d * 0.8, 3.13, 0, 0.034, 0.2, 5.1)
    }
    for (let i = 0; i < 8; i++) k.box('#bfb6a1', -0.6, 1.07 + i * 0.284, -3.427, 0.59, 0.042, 0.057)
    k.box('#a89b82', -0.31, 2, -3.419, 0.041, 2.23, 0.083)
    for (const z of [-1.6, 1.31]) {
      k.box('#b6a88f', 0, 3.12, z, 1.11, 0.21, 0.95)
      k.box('#ded6ba', 0, 3.24, z, 1.165, 0.084, 0.98)
      for (let i = 0; i < 6; i++) k.box('#827965', 0, 3.293, z - 0.24 + i * 0.085, 0.67, 0.024, 0.042)
    }
  } else {
    const roofZ = truck ? 0.45 : -0.23,
      span = truck ? 1.04 : 1.76
    k.box(blue, 0, 1.376, roofZ, 1.57, 0.63, span + 0.26)
    k.box(paint, 0, 1.74, roofZ, 1.6, 0.166, span + 0.01)
    k.box(windowBlue, 0, 1.436, roofZ + span * 0.5 + 0.15, 1.53, 0.71, 0.08, 0, 0.57)
    k.box(blue, 0, 1.437, roofZ - span * 0.5 - 0.19, 1.54, 0.68, 0.09, 0, -0.59)
    for (const d of [-1, 1]) {
      for (const m of [-1, 1])
        k.box(paint, d * 0.77, 1.428, roofZ + m * (0.5 * span + 0.155), 0.075, 0.768, 0.115, 0, m * 0.55)
      if (!truck) k.box(paint, d * 0.815, 1.389, roofZ, 0.062, 0.654, 0.116)
      k.box(kind === 'patrol' ? '#e5dac4' : paint, d * 0.87, 0.92, 0.24, 0.04, 0.57, 1.53)
      k.box(panel, d * 0.899, 1.08, -0.19, 0.04, 0.059, 0.18)
      k.box('#8b8371', d * 0.886, 0.59, 0, 0.047, 0.077, 2.67)
      if (truck) k.box(paint, d * 0.811, 1.103, -1.105, 0.118, 0.38, 1.8)
    }
    if (truck) k.box('#554d41', 0, 1.16, -1.09, 1.53, 0.097, 1.7)
    if (kind === 'patrol') {
      k.box(tire, 0, 1.86, 0, 1.39, 0.099, 0.22)
      k.box('#e13a1c', 0.377, 1.965, 0, 0.57, 0.17, 0.227)
      k.box('#2f8cc1', -0.377, 1.965, 0, 0.57, 0.17, 0.227)
    }
  }
  const g = k.done()
  ovalShadow(g, 0, 0.041, 0, v * 3, length * 2.64, 0.62)
  return g
}
export function motorPool(scene: T.Scene) {
  const still = parked.map((p) => {
    const obj = vehicle(p.paint, p.kind)
    obj.position.set(p.x, 0.024, p.z)
    obj.rotation.y = p.angle
    scene.add(obj)
    return obj
  })
  const moving = [
    { paint: '#6c8981', z: -1.67, d: -1, speed: 4.48, offset: 5 },
    { paint: '#f1d390', z: 1.71, d: 1, speed: 5.25, offset: 39 },
    { paint: '#b85232', z: -1.68, d: -1, speed: 4.48, offset: 69, kind: 'truck' },
    { paint: '#474449', z: 1.72, d: 1, speed: 5.25, offset: 112, kind: 'patrol' },
  ].map((x) => ({ ...x, travel: x.offset - 42, velocity: x.speed, car: vehicle(x.paint, x.kind as Type) }))
  for (const v of moving) {
    v.car.rotation.y = (v.d * PI) / 2
    scene.add(v.car)
  }
  return { rv: still[6], moving, still }
}
