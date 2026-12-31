import * as T from 'three'
import { billboardLight } from './air.ts'
import { disposeTree, Kit, seed } from './kit.ts'
import type { district } from './lens.ts'
import { streetLight } from './walkMath.ts'

// Only the surroundings are lit here. Lens selection and actor lighting
// belong to the caller. Remove a setup before installing the next one.
export function streetLamps(world: ReturnType<typeof district>, minute: number) {
  const { scene } = world
  const { dark } = streetLight(minute)
  const lamps = new T.Group()
  const short = world.expandTown.lots.school.getObjectByName('school-hour')!
  const long = world.expandTown.lots.school.getObjectByName('school-minute')!
  short.rotation.z = (-(minute % 720) * Math.PI) / 360
  long.rotation.z = (-(minute % 60) * Math.PI) / 30
  // In this district a few lit windows survive the day, then bloom at dusk.
  // Group the facade patches into a single unlit draw call.
  if (dark > 0.075) lamps.add(windowLight(dark))
  const travelling =
    dark > 0.075
      ? world.fleet.moving.map((v) => {
          const head = new T.Group()
          const spread = billboardLight(0xffdb90, 1.46)
          spread.material.opacity = 0.61 * dark
          spread.position.set(-0.684, 0.884, 2.12)
          const opposite = spread.clone()
          opposite.position.x = 0.684
          const cone = new T.Mesh(
            new T.PlaneGeometry(4.86, 8.88),
            new T.MeshBasicMaterial({
              map: spread.material.map,
              color: 0xffc86e,
              transparent: true,
              opacity: 0.34 * dark,
              depthWrite: false,
              blending: T.AdditiveBlending,
            }),
          )
          cone.rotation.x = -Math.PI * 0.5
          cone.position.set(0, 0.112, 4.44)
          head.add(spread, opposite, cone)
          v.car.add(head)
          return head
        })
      : []
  scene.add(lamps)
  const signs = new Map<T.MeshStandardMaterial, number>()
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && o.material.emissiveMap)
      signs.set(o.material, o.material.emissiveIntensity)
  })
  for (const m of signs.keys()) {
    m.emissiveIntensity = 0.22 + dark * 1.18
  }
  const lights = [
    [-4.14, 5, 2.78],
    [4.02, 5, -6.18],
    [13.7, 5, 2.67],
    [-20.2, 5, 2.63],
    [-6.73, 6, -4.83],
    [-9.7, 5.2, 11.29],
    [-21, 16.72, 14.21],
    [5.35, 6.26, 6.15],
    [22.1, 4.78, 8.92],
    [-11.75, 2.7, -33.1],
    [11.75, 3.3, -32.2],
    [9.81, 3.1, 31.25],
    [-11.75, 4.2, 32.1],
  ]
  let beacon: T.Sprite | undefined
  for (const [i, [x, y, z]] of lights.entries()) {
    if (i !== 6 && dark < 0.02) continue
    const ink = i === 8 || i === 11 ? 0x77e1fd : i === 4 || i === 6 ? 0xff5827 : 0xffbd61
    const glow = billboardLight(ink, i === 6 ? 1.31 : 2.9)
    glow.position.set(x, y, z)
    glow.material.opacity = 0.71 * dark
    lamps.add(glow)
    if (i === 6) beacon = glow
    else {
      const cone = new T.Mesh(
        new T.PlaneGeometry(7.8, 6.35),
        new T.MeshBasicMaterial({
          map: glow.material.map,
          color: ink,
          transparent: true,
          opacity: 0.37 * dark,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      cone.rotation.x = -Math.PI * 0.5
      cone.position.set(x, Math.abs(z) > 23 ? -0.052 : 0.05, z)
      lamps.add(cone)
    }
  }
  if (dark > 0.09 && !world.software) {
    for (const [x, z, ink] of [
      [-8, 7.92, 0xff8f4c],
      [-6.33, -6.3, 0xff8040],
      [20.82, 7.49, 0x80e5fd],
      [10.43, 9.12, 0xffb469],
      [-20, 7.61, 0xffbb64],
      [10, -8.38, 0xf2b564],
    ]) {
      const source = new T.PointLight(ink, 28.5 * dark, 8.35, 1.67)
      source.position.set(x, 2.94, z)
      lamps.add(source)
    }
  }
  const pool = scene.getObjectByName('pool') as T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial> | undefined
  const poolMap = pool?.material.map
  const oldOffset = poolMap?.offset.x ?? 0
  const fan = world.expandTown.fan
  const prior = fan.rotation.z
  return {
    dark,
    update(t: number) {
      if (beacon) beacon.material.opacity = t % 2.6 < 0.72 ? 0.88 : 0.1
      fan.rotation.z = prior + t * 0.294
      if (poolMap) poolMap.offset.x = oldOffset + Math.sin(t * 0.64) * 0.006
    },
    dispose() {
      for (const pair of travelling) {
        pair.removeFromParent()
        disposeTree(pair)
      }
      lamps.removeFromParent()
      disposeTree(lamps)
      if (poolMap) poolMap.offset.x = oldOffset
      fan.rotation.z = prior
      for (const [m, intensity] of signs) m.emissiveIntensity = intensity
    },
  }
}

function windowLight(dark: number) {
  const glow = new Kit(),
    r = seed(1971)
  const pair = (x: number, y: number, z: number, w: number, h: number, sign = 1, shade?: string) => {
    const ink = shade || (r() > 0.4 ? '#ffc15a' : '#ffd996')
    for (const side of [-1, 1]) {
      glow.box(ink, x + side * w * 0.251, y, z + 0.147 * sign, w * 0.392, h * 0.81, 0.023)
      glow.box('#fff3cc', x + side * w * 0.251, y + h * 0.26, z + 0.16 * sign, w * 0.396, h * 0.12, 0.021)
    }
  }
  for (let i = 0; i < 6; i++) {
    if (i % 3) pair(-21.92 + i * 3.05, 1.67, -14.31, 1.18, 1.19)
    if (i % 2 === 0) pair(-21.92 + i * 3.05, 4.75, -14.31, 1.18, 1.19)
  }
  for (const i of [0, 1, 3]) pair(-24.2 + i * 2.1, 1.95, 9.56, 1.64, 1.56, -1)
  for (const i of [0, 2]) {
    pair(-24.28 + i * 1.52, 1.84, 17.664, 1, 1.67)
    pair(-10.2 + 2.2 * i, 1.38, 20.953, 1.56, 1.16)
  }
  for (const i of [0, 2, 4]) pair(5.68 + 2.64 * i, 2.23, 21.035, 1.05, 1.27)
  for (const x of [15.91, 24.11]) pair(x, 2.21, -12.77, 1.58, 1.7)
  for (const d of [-1, 1]) {
    pair(-11.75 + 2.8 * d, 1.73, -34.7, 1.98, 1.42)
    pair(11.75 + d * 2.21, 5.102, -34.04, 1.31, 1.65)
    pair(-11.75 + d * 1.71, 4.88, 42.39, 0.78, 1.51)
    pair(-11.75 + d * 4.23, 2.13, 42.51, 0.75, 1.73)
    for (const i of [0, 1]) {
      for (let j = 0; j < 3 - i; j++) {
        for (let col = -2; col <= 2; col++) {
          if (r() < 0.51) continue
          pair(
            (i ? 22.5 : 11.75) + 1.86 * col,
            1.37 + 3 * j,
            38.2 + d * 4.25,
            1.66,
            1.4,
            d,
            r() > 0.41 ? '#a8d8ce' : '#eab96e',
          )
        }
      }
    }
  }
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.67 * dark,
    vertexColors: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  return glow.done({ shadow: false, material: mat })
}
