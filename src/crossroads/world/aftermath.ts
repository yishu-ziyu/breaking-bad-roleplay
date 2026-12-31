import * as T from 'three'
import { updateStreet } from '../changes.ts'
import type { Effect, Trace } from '../changes.ts'
import type { district } from './lens.ts'
import { disposeTree } from './kit.ts'
import { hourOf } from './direction.ts'
import type { SetPiece, Tick } from './aftermathParts.ts'
import { parkedResponse } from './aftermathMotor.ts'
import { sidewalk } from './aftermathStreet.ts'
import { flyover, smoke } from './aftermathSky.ts'

export { effects } from '../changes.ts'
export type { Effect, Trace } from '../changes.ts'

const parking = new WeakMap<T.Group, { count: number; original: boolean }>()
function reserve(car: T.Group) {
  const token = parking.get(car) ?? { count: 0, original: car.visible }
  token.count++
  parking.set(car, token)
  car.visible = false
  return () => {
    if (--token.count === 0) {
      car.visible = token.original
      parking.delete(car)
    }
  }
}

const vehicleEffect = (effect: Effect) => ['patrol', 'ambulance', 'taxi', 'press'].includes(effect)
const motor = (effect: 'patrol' | 'ambulance' | 'press' | 'taxi') => (piece: SetPiece) =>
  parkedResponse(piece, effect)
const frontage = (effect: 'open' | 'shutter' | 'gathering' | 'vigil') => (piece: SetPiece) =>
  sidewalk(piece, effect)
const dress: Record<Effect, (piece: SetPiece) => void> = {
  ambulance: motor('ambulance'),
  patrol: motor('patrol'),
  taxi: motor('taxi'),
  press: motor('press'),
  open: frontage('open'),
  shutter: frontage('shutter'),
  gathering: frontage('gathering'),
  vigil: frontage('vigil'),
  plane: flyover,
  smoke,
}

// A scene is owned by one snapshot. Never infer hidden narrative facts from the
// text, run a separate clock, or leave effects from an abandoned branch behind.
export function aftermath(world: ReturnType<typeof district>, changes: Trace[], minute: number) {
  const root = new T.Group()
  const animate: Tick[] = []
  const night = hourOf(minute).night
  const release: (() => void)[] = []
  let disposed = false
  root.name = 'Aftermath'
  const placed = updateStreet([], changes, 0)
  const bays = new Set(placed.filter((t) => vehicleEffect(t.effect)).map((t) => t.site))
  // Atmosphere is enabled for street-level photography. The survey map has
  // no distance fog and projects aircraft onto the miniature instead.
  const lensAspect = () => {
    if (!world.scene.fog) return 0
    const surface = world.renderer.domElement
    return surface?.height ? surface.width / surface.height : 1.59
  }
  for (const { site, effect } of placed) {
    const group = new T.Group()
    group.name = site + '-' + effect
    root.add(group)
    if ((site === 'motel' || site === 'yard') && vehicleEffect(effect)) {
      release.push(reserve(world.fleet.still[site === 'yard' ? 6 : 0]))
    }
    dress[effect]({ site, group, night, animate, occupied: bays.has(site), lensAspect })
  }
  let origin: number | undefined
  function update(t: number) {
    origin ??= t
    for (const tick of animate) tick(t - origin)
  }
  if (root.children.length) {
    world.scene.add(root)
    world.renderer.shadowMap.needsUpdate = true
    for (const tick of animate) tick(0)
  }
  function dispose() {
    if (disposed || !root.children.length) return
    disposed = true
    root.removeFromParent()
    for (const free of release) free()
    animate.length = 0
    disposeTree(root)
    root.clear()
    world.renderer.shadowMap.needsUpdate = true
  }
  return { update, dispose }
}
