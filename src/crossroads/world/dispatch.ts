import * as T from 'three'
import type { State } from '../story.ts'
import { place } from '../setting.ts'
import type { Point } from '../setting.ts'
import { Kit, PI } from './kit.ts'
import { vehicle } from './vehicles.ts'
import { billboardLight, person } from './people.ts'
import { dist, route, walkable } from './path.ts'

type Ride = 'cab' | 'patrol' | 'pickup'
export function dispatch(scene: T.Scene) {
  const cars = {
    cab: vehicle('#efad31'),
    patrol: vehicle('#303741', 'patrol'),
    pickup: vehicle('#628e89', 'truck'),
  }
  const sign = new Kit()
  sign.box('#f4d97a', 0, 1.95, -0.17, 0.99, 0.33, 0.28)
  sign.label(0, 1.957, -0.015, 0.93, 0.31, 0, 'TAXI', '#282925', '#f7da7a', true)
  for (let i = -4; i < 5; i++)
    for (const d of [-1, 1]) sign.box(i % 2 ? '#1c241c' : '#e9dba9', d * 0.889, 1, i * 0.21, 0.02, 0.17, 0.208)
  cars.cab.add(sign.done())
  const warning = [-1, 1].map((side) => {
    const light = billboardLight(side < 0 ? 0xfa3015 : 0x1593ff, 2.42)
    light.position.set(side * 0.36, 2.16, 0.01)
    cars.patrol.add(light)
    return light
  })
  for (const car of Object.values(cars)) {
    car.visible = false
    scene.add(car)
  }
  const passenger = person(11)
  passenger.g.visible = false
  scene.add(passenger.g)
  const onAir = billboardLight(0xff3714, 5)
  onAir.position.set(-21, 6.17, 10.13)
  scene.add(onAir)
  const fluorescent = new T.PointLight(0xff3d17, 0, 8, 1.8)
  fluorescent.position.set(-21, 4.6, 9.4)
  scene.add(fluorescent)
  let selected: Ride | undefined,
    actionId = '',
    elapsed = 0,
    direction = 1,
    stop: Point = { x: 0, z: 0 },
    safeExit = false,
    ally = false,
    radio = false
  let passengerPoint: Point = { x: 0, z: 0 },
    steps: Point[] = [],
    walkPhase = 0
  function reset(s: State | null, player: Point) {
    radio = !!s?.public
    const key = s ? [s.era, s.volume, s.seed, s.turn, s.safe, s.pressure, s.site].join('-') : ''
    if (key === actionId) return
    const hadAlly = ally
    actionId = key
    elapsed = 0
    steps = []
    for (const car of Object.values(cars)) car.visible = false
    passenger.g.visible = false
    ally = false
    selected = undefined
    if (!s || s.ending) return
    const p = place(s.site)
    safeExit = s.safe && !!s.history.at(-1)?.outcome.includes('平安离开')
    const request = s.scene.vehicle
    selected = safeExit ? 'cab' : s.pressure >= 4 ? 'patrol' : request && request !== 'none' ? request : undefined
    ally = !s.safe && s.trust >= 2
    if (ally || safeExit) {
      if (!hadAlly || dist(passengerPoint, player) > 7) {
        const start = { x: player.x - 0.93, z: player.z + (player.z > 0 ? -0.53 : 0.53) }
        passengerPoint = walkable(start) ? start : { ...player }
      }
      passenger.g.visible = true
    }
    if (selected) {
      const car = cars[selected]
      direction = p.z > 0 ? 1 : -1
      stop = { x: p.x - 1.63 * direction, z: direction * 3.19 }
      car.rotation.y = (direction * PI) / 2
      car.position.set(stop.x - direction * 24, 0.02, stop.z)
      car.visible = true
      if (safeExit) steps = route(passengerPoint, { x: stop.x, z: stop.z + direction * 1.14 })
    }
  }
  const trail: Point[] = []
  function tick(dt: number, player: Point, reduce: boolean) {
    elapsed += dt
    const time = reduce ? 10 : elapsed
    onAir.visible = radio
    fluorescent.intensity = radio ? 18 : 0
    warning.forEach(
      (light, i) => (light.material.opacity = reduce ? 0.22 : 0.5 + 0.43 * Math.sin(elapsed * 7.4 + i * PI)),
    )
    if (selected) {
      const car = cars[selected]
      const incoming = Math.max(0, 1 - time / 1.94)
      const out = safeExit ? Math.max(0, time - 4.6) : 0
      car.position.x = stop.x + direction * (out * out * 2.85 - incoming * incoming * 24)
      car.visible = Math.abs(car.position.x) < 51
      car.scale.setScalar(Math.max(0.01, Math.min(1, (51 - Math.abs(car.position.x)) * 0.33)))
    }
    if (ally) {
      if (!trail.length || dist(trail.at(-1)!, player) > 0.23) trail.push({ ...player })
      if (trail.length > 6) trail.shift()
      if (trail[0] && dist(trail[0], passengerPoint) > 1.18 && !steps.length)
        steps = route(passengerPoint, trail[0])
    } else if (trail.length) trail.length = 0
    if (!passenger.g.visible) return
    if (safeExit && time > 4.29) {
      passenger.g.visible = false
      return
    }
    const goal = steps[0]
    const speed = goal && (!safeExit || time > 1.21) ? (safeExit ? 4 : 6.45) : 0
    if (goal && speed) {
      const m = dist(goal, passengerPoint),
        a = Math.atan2(goal.x - passengerPoint.x, goal.z - passengerPoint.z),
        stride = Math.min(m, dt * speed)
      passengerPoint = { x: passengerPoint.x + Math.sin(a) * stride, z: passengerPoint.z + Math.cos(a) * stride }
      passenger.g.rotation.y = a
      walkPhase += stride * 2.72
      if (m <= stride + 0.01) steps.shift()
    } else passenger.g.rotation.y = Math.atan2(player.x - passengerPoint.x, player.z - passengerPoint.z)
    passenger.g.position.set(passengerPoint.x, 0.018, passengerPoint.z)
    passenger.pose(walkPhase, Math.min(1, speed / 7), time)
  }
  function parkedAt() {
    const car = selected ? cars[selected] : undefined
    return car?.visible ? car.position : null
  }
  return { reset, tick, parkedAt }
}
