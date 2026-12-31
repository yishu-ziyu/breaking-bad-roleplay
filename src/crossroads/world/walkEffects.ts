import * as T from 'three'
import { marker } from './air.ts'
import { streetLamps } from './walkLamps.ts'
import { disposeTree, ovalShadow } from './kit.ts'
import type { district } from './lens.ts'
import { perform, freeActor } from './people.ts'
import type { PlayerFigure } from './people.ts'
import { wardrobe } from './wardrobe.ts'
import { place } from '../setting.ts'
import type { Point } from '../setting.ts'
import type { Life } from '../life.ts'
import { dist } from './path.ts'
import { streetCast, standBy, steppedPath, streetLight, trafficSpeed, walker } from './walkMath.ts'

type World = ReturnType<typeof district>
type Walk = ReturnType<typeof walker>

export function lightStreet(world: World, minute: number) {
  const { sky, sun, back, renderer } = world
  const lamps = streetLamps(world, minute)
  const { dark, slant } = streetLight(minute)
  const warm = slant * (1 - dark)
  const originalColor = renderer.getClearColor(new T.Color())
  const alpha = renderer.getClearAlpha()
  const originalBackground = world.scene.background,
    oldFog = world.scene.fog
  const original = [sky, sun, back].map((l) => ({
    color: l.color.clone(),
    intensity: l.intensity,
    position: l.position.clone(),
    visible: l.visible,
  }))
  const shadowBefore = renderer.shadowMap.autoUpdate
  const oldRadius = world.shadow.material.opacity
  const oldShadow = {
    left: sun.shadow.camera.left,
    right: sun.shadow.camera.right,
    top: sun.shadow.camera.top,
    bottom: sun.shadow.camera.bottom,
  }
  const groundColor = new T.Color('#f7f1e6').lerp(new T.Color('#221f21'), dark)
  world.scene.background = null
  world.scene.fog = null
  for (const l of [sky, sun, back]) l.visible = true
  renderer.setRenderTarget(null)
  renderer.setClearColor(groundColor, 1)
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  world.shadow.material.opacity = 0.28 - 0.19 * dark
  Object.assign(sun.shadow.camera, { left: -61, right: 61, top: 54, bottom: -54 })
  sun.shadow.camera.updateProjectionMatrix()
  sky.intensity = 1.29 - 0.31 * dark
  sky.color.set(0xc5d6ef).lerp(new T.Color(0x999ece), dark)
  sun.position.set(-56, 42 - 19 * slant, 26)
  sun.color.set(0xffe0af).lerp(new T.Color(0xffac6c), warm).lerp(new T.Color(0x98b7ec), dark)
  sun.intensity = 4.68 - warm * 0.53 - 3.34 * dark
  back.color.set(0xedd9bb).lerp(new T.Color(0xffcb99), dark)
  back.intensity = 0.41 + 0.14 * dark
  return {
    dark,
    update(t: number) {
      world.animateSky(t)
      lamps.update(t)
    },
    dispose() {
      lamps.dispose()
      for (const [i, l] of [sky, sun, back].entries()) {
        const v = original[i]
        l.color.copy(v.color)
        l.position.copy(v.position)
        l.visible = v.visible
        l.intensity = v.intensity
      }
      world.shadow.material.opacity = oldRadius
      Object.assign(sun.shadow.camera, oldShadow)
      sun.shadow.camera.updateProjectionMatrix()
      world.scene.background = originalBackground
      world.scene.fog = oldFog
      renderer.setClearColor(originalColor, alpha)
      renderer.shadowMap.autoUpdate = shadowBefore
      renderer.shadowMap.needsUpdate = true
    },
  }
}

export function traffic(world: World) {
  const { moving } = world.fleet
  const state = moving.map((v) => ({
    travel: v.travel,
    velocity: v.velocity,
    visible: v.car.visible,
    scale: v.car.scale.clone(),
    pos: v.car.position.clone(),
  }))
  const paths = moving.map((v) => v.travel)
  return {
    update(dt: number, p: Point, table: boolean) {
      for (const [i, v] of moving.entries()) {
        const max = table ? 48.25 : 66
        const ahead = p.x * v.d - v.travel
        let clearance = Math.abs(p.z - v.z) < 1.54 && ahead > 0 ? ahead : Infinity
        for (const [j, f] of moving.entries()) {
          if (v.d !== f.d || i === j) continue
          const gap = paths[j] - v.travel
          if (gap > 0) clearance = Math.min(clearance, gap - 2.65)
        }
        const speed = trafficSpeed(v.speed, clearance)
        v.velocity = Math.min(speed, v.velocity + dt * 2.6)
        v.travel += v.velocity * dt
        if (v.travel > 67) v.travel -= 134
        v.car.position.set(v.travel * v.d, Math.abs(v.travel) < 29 ? 0.018 : -0.087, v.z)
        v.car.visible = Math.abs(v.travel) < max
        v.car.scale.setScalar(Math.min(1, Math.max(0.035, 0.55 * (max - Math.abs(v.travel)))))
      }
      moving.forEach((v, i) => (paths[i] = v.travel))
    },
    dispose() {
      moving.forEach((v, i) => {
        v.travel = state[i].travel
        v.velocity = state[i].velocity
        v.car.visible = state[i].visible
        v.car.position.copy(state[i].pos)
        v.car.scale.copy(state[i].scale)
      })
    },
  }
}

export function streetPeople(
  world: World,
  life: Life | null,
  walk: Walk,
  invalidate: () => void,
  fail: () => void,
  look?: number,
) {
  const kit = wardrobe(),
    actors = new Map<string, PlayerFigure>()
  const shadow = new T.Group()
  const ground = (p: Point) =>
    Math.abs(p.x) > 29.45 || Math.abs(p.z) > 22.2 || Math.abs(p.x) + Math.abs(p.z) > 47 ? -0.064 : 0.045
  world.scene.add(shadow)
  const { self: snapshot, local: near, used } = streetCast(life, look)
  const held = new Map([snapshot, ...near].map((p) => [p.id, p.prop]))
  const streetFaces = [7, 4, 9, 8, 0, 3, 5, 1, 11, 6, 10, 2].filter((i) => !used.has(i))
  const resident = standBy(place(snapshot.at), near.length)
  const local = near.map((member, i) => ({ ...member, point: resident[i] })).filter((p) => !!p.point)
  const neighbours = streetFaces
    .slice(0, world.software ? 0 : Math.max(0, 3 - near.length))
    .map((look, i) => ({
      look,
      id: 'crowd-' + i,
      way: [
        [
          { x: -18.12, z: -30.21 },
          { x: 5.51, z: -30.21 },
        ],
        [
          { x: -18.1, z: 5.5 },
          { x: -7.1, z: 5.5 },
        ],
        [
          { x: 17.26, z: -4.91 },
          { x: 6.97, z: -4.91 },
        ],
      ][i],
    }))
  let closed = false
  const contact = new Map<string, T.Object3D>()
  async function add(id: string, look: number, important = false) {
    try {
      const figure = await kit.make(look)
      if (!figure) return
      if (closed) {
        freeActor(figure)
        return
      }
      figure.root.visible = false
      figure.root.scale.setScalar(1.045)
      world.scene.add(figure.root)
      actors.set(id, figure)
      const patch = ovalShadow(shadow, 0, 0, 0, 0.93, 0.69, 0.55)
      patch.visible = false
      contact.set(id, patch)
      invalidate()
    } catch {
      if (!closed && important) fail()
    }
  }
  void add(snapshot.id, snapshot.look, true)
  for (const p of local) void add(p.id, p.look, true)
  for (const p of neighbours) void add(p.id, p.look)
  const ring = marker(shadow, 0xffdfa0, 0.651)
  const destination = marker(shadow, 0xf6b755, 0.55)
  const routeDots = new T.InstancedMesh(
    new T.CylinderGeometry(0.071, 0.071, 0.031, 9),
    new T.MeshBasicMaterial({ color: '#ffeab4' }),
    138,
  )
  routeDots.frustumCulled = false
  routeDots.count = 0
  shadow.add(routeDots)
  const m = new T.Matrix4(),
    focus = new T.Vector3()
  function update(t: number, table: boolean) {
    const draw = (id: string, p: Point, angle: number, motion: number, stride: number, run = 0) => {
      const who = actors.get(id)
      if (!who) return
      const y = ground(p)
      who.root.visible = true
      who.root.position.set(p.x, y, p.z)
      who.root.rotation.y = angle
      const patch = contact.get(id)!
      patch.visible = true
      patch.position.set(p.x, y + 0.015, p.z)
      perform(who, {
        time: t,
        stride,
        mood: 'still',
        move: motion,
        run,
        talk: 0,
        hand: 'R',
        prop: held.get(id),
      })
      return who
    }
    for (const person of neighbours) {
      const [a, b] = person.way
      const length = dist(a, b),
        path = (t * 1.21 + person.look * 4.1) % (length * 2)
      const d = path > length ? -1 : 1
      const progress = d === 1 ? path / length : 2 - path / length
      const x = a.x + (b.x - a.x) * progress,
        z = a.z + (b.z - a.z) * progress
      const delta = Math.hypot(x - walk.point.x, z - walk.point.z)
      const avoid = delta < 1.7 ? Math.sign(z - walk.point.z || 1) * 0.76 * (1 - delta / 1.71) : 0
      draw(
        person.id,
        { x, z: z + avoid },
        Math.atan2((b.x - a.x) * d, (b.z - a.z) * d),
        1,
        (path * Math.PI) / 0.66,
      )
    }
    let nearest = Infinity
    let partner: PlayerFigure | undefined
    for (const person of local) {
      const p = person.point
      const d = dist(p, walk.point)
      const target = d < 2.95 ? walk.point : place(snapshot.at)
      const angle = Math.atan2(target.x - p.x, target.z - p.z)
      const figure = draw(person.id, p, angle, 0, 0)
      if (d < nearest) {
        nearest = d
        partner = figure
      }
    }
    if (nearest < 2.15 && walk.motion < 0.01 && partner)
      walk.look(Math.atan2(partner.root.position.x - walk.point.x, partner.root.position.z - walk.point.z))
    const player = draw(snapshot.id, walk.point, walk.rotation, walk.motion, walk.stride, walk.running)
    const p = walk.point
    ring.position.set(p.x, ground(p) + 0.063, p.z)
    ring.material.opacity = 0.94
    ring.scale.setScalar((table ? 1.85 : 1) + Math.sin(t * 3.3) * 0.048)
    if (walk.path.length) {
      const goal = walk.path.at(-1)!
      destination.position.set(goal.x, ground(goal) + 0.061, goal.z)
      destination.scale.setScalar((table ? 1.8 : 1) + Math.sin(t * 3.9) * 0.089)
      destination.visible = true
      const points = steppedPath(p, walk.path, table ? 0.77 : 0.43, 138),
        scale = table ? 2.09 : 1.02
      for (const [i, pt] of points.entries())
        routeDots.setMatrixAt(i, m.makeScale(scale, 1, scale).setPosition(pt.x, ground(pt) + 0.081, pt.z))
      routeDots.count = points.length
      routeDots.instanceMatrix.needsUpdate = true
    } else {
      destination.visible = false
      routeDots.count = 0
    }
    focus.set(p.x, 0, p.z)
    world.focus(
      table ? undefined : player?.root.position || focus,
      table ? undefined : partner?.root.position,
    )
  }
  return {
    update,
    local,
    dispose() {
      closed = true
      world.focus()
      for (const p of actors.values()) freeActor(p)
      kit.dispose()
      shadow.removeFromParent()
      routeDots.dispose()
      disposeTree(shadow)
    },
  }
}
