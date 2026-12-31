import * as T from 'three'
import { createFind } from './objects.ts'
import { stages } from './staging.ts'
import { dispatch } from './dispatch.ts'
import { outskirts } from './outskirts.ts'
import { district } from './lens.ts'
import { billboardLight, marker, person, inhabitants, atmosphere } from './people.ts'
import { dist, nearest, obstacle, route, walkable } from './path.ts'
import { disposeTree, Kit, PI, TAU } from './kit.ts'
import { place, places } from '../setting.ts'
import type { Era, Point, Site } from '../setting.ts'
import type { State } from '../story.ts'

export type Phase = 'cover' | 'create' | 'street' | 'scene' | 'map' | 'end'
export type View = {
  preview?: { era: Era; tint: number }
  phase: Phase
  state: State | null
  focus?: Site
  run: string
  reduced: boolean
  paused: boolean
  busy: boolean
  compact: boolean
  tracking: boolean
}
type Hooks = {
  near: (id: Site | undefined) => void
  arrive: (id: Site) => void
  moving: (id?: Site) => void
  map: () => void
  step: (volume: number) => void
  distance: (n: number) => void
  found: () => void
  camera: () => void
}
const shotHeading: Record<Site, number> = {
  motel: -0.52,
  yard: -0.56,
  diner: 2.72,
  station: 2.61,
  radio: -2.71,
  wash: 2.62,
}
const cool = new T.Color('#96acdf'),
  warm = new T.Color('#ffdcac'),
  sunset = new T.Color('#fd9058')
const dusk = new T.Color('#758fd1'),
  noon = new T.Color('#c9d7ff')
const fades = (t: number) => t * t * (3 - 2 * t)
const bound = (min: number, n: number, max: number) => Math.min(max, Math.max(min, n))
export function explore(host: HTMLElement, hooks: Hooks) {
  const world = district(host)
  const { camera, scene, sun, sky, back, renderer, fleet, software } = world
  const canvas = renderer.domElement
  const animateSky = atmosphere(scene),
    crowd = inhabitants(scene),
    expandTown = outskirts(scene)
  const arrivals = dispatch(scene),
    dressing = stages(scene)
  const chase = fleet.moving.find((v) => v.kind === 'patrol')!
  const beacons = [-1, 1].map((d) => {
    const lamp = billboardLight(d < 0 ? 0xfa3914 : 0x3287ff, 1.94)
    lamp.position.set(d * 0.37, 2.13, 0)
    chase.car.add(lamp)
    return lamp
  })
  let expand = 0
  const sw = new Kit()
  sw.box('#945134', 10, 0.38, -11.95, 5.6, 0.76, 2.16, 1.67 - PI * 0.5)
  for (let n = 0; n < 8; n++)
    sw.box(
      n % 2 ? '#b99974' : '#b3aaa0',
      10,
      0.71 + 0.04 * n,
      -11.95,
      4.4 + 0.15 * n,
      0.09,
      2.37,
      0.065 * n - 0.17,
    )
  const scrap = sw.done()
  scene.add(scrap)
  const sa = new Kit()
  for (const sign of [-1, 1]) {
    sa.cyl('#b34e24', 10 + sign * 3.75, 0.53, -10.1, 0.25, 1.06, 0.07)
    sa.cyl('#eee4cd', 10 + sign * 3.75, 0.68, -10.1, 0.165, 0.17, 0.144)
    sa.cyl('#64514a', 10 + sign * 3.75, 0.05, -10.1, 0.38, 0.08)
  }
  sa.box('#e2a634', 10, 0.94, -10.1, 7.54, 0.146, 0.057)
  for (let i = 0; i < 20; i++) sa.box('#483d31', 6.36 + i * 0.38, 0.95, -10.061, 0.093, 0.169, 0.019, 0, 0, -0.34)
  const sealed = sa.done()
  scene.add(sealed)
  const lamps = [
    [-4.14, 5, 2.78],
    [4.02, 5, -6.18],
    [13.7, 5, 2.67],
    [-20.2, 5, 2.63],
    [-6.73, 6, -4.83],
    [-9.7, 5.2, 11.29],
    [-21, 16.72, 14.21],
    [5.35, 6.26, 6.15],
    [22.1, 4.78, 8.92],
  ].map(([x, y, z], i) => {
    const lamp = billboardLight(
      i === 8 ? 0x73daef : i === 6 || i === 4 ? 0xff5130 : 0xffbb5a,
      i === 6 ? 0.93 : 2.45,
    )
    lamp.position.set(x, y, z)
    scene.add(lamp)
    return lamp
  })
  const pointLights = [
    [-6, 2.81, -5],
    [-9.7, 2.75, 8.44],
    [10, 3.6, 10.78],
    [11, 3.49, -10.34],
    [20, 3.49, 8.24],
    [-20, 3.49, 8.24],
  ].map(([x, y, z], i) => {
    const light = new T.PointLight([0xff7133, 0xff692b, 0xffdd7a, 0xffb053, 0x42d1ed, 0xff8331][i], 0, 8.1, 1.74)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  })
  const windows: T.MeshStandardMaterial[] = []
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && o.material.emissiveMap)
      windows.push(o.material)
  })
  const animatedWater = scene.getObjectByName('pool') as T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>
  if (animatedWater.material.map) {
    animatedWater.material.map.wrapS = T.RepeatWrapping
    animatedWater.material.map.wrapT = T.RepeatWrapping
  }
  const clue = createFind(scene),
    lines = scene.getObjectByName('lines')!,
    canopy = scene.getObjectByName('canopy')!
  let pickedPoint: Point | undefined,
    lastRange = -1
  let goingToFind = false
  const target = marker(scene, 0xfff3a4, 0.63)
  const guide = new T.Group()
  scene.add(guide)
  const points = Array.from({ length: 26 }, () => {
    const m = new T.Mesh(
      new T.CylinderGeometry(0.073, 0.073, 0.038, 8),
      new T.MeshBasicMaterial({ color: '#fbe0a5' }),
    )
    guide.add(m)
    return m
  })
  const playerRing = marker(scene, 0xfff5bc, 0.67)
  let avatar = person(0, true)
  scene.add(avatar.g)
  let spinStart = 0,
    look = 0,
    angle = -0.5,
    pitch = 0.805,
    zoom = 23.5,
    turn = 0
  let goal: Site | undefined,
    active: Site | undefined,
    routePoints: Point[] = [],
    destination: Point | undefined
  let gait = 0,
    oldStep = 0,
    runTime = 0,
    destroyed = false,
    height = 60,
    fovX = 0.156,
    fovY = 0
  let view: View = {
    phase: 'cover',
    run: '',
    state: null,
    paused: false,
    reduced: false,
    busy: false,
    compact: false,
    tracking: false,
  }
  let savedAngle = -0.5,
    currentAngle = -0.5,
    currentPitch = pitch,
    cx = 0,
    cz = 0,
    cy = 1,
    currentNight = 0
  let last = performance.now(),
    elapsed = 0,
    frame = 0,
    raf = 0,
    shadowAge = 0
  let rendered = false,
    dirty = true
  let size = { w: host.clientWidth, h: host.clientHeight }
  let point: Point = { x: 1, z: -1.5 }
  const keys = new Set<string>(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const ray = new T.Raycaster(),
    vec = new T.Vector3(),
    camVec = new T.Vector3()
  const hostRect = () => canvas.getBoundingClientRect()
  const input = new AbortController(),
    opts = { signal: input.signal }
  const anchors = new Map<string, HTMLElement>()
  const nearby = () => {
    const found = nearest(point)?.id
    if (found !== active) {
      active = found
      hooks.near(found)
    }
  }
  function stopMoving() {
    goingToFind = false
    routePoints = []
    destination = undefined
    goal = undefined
    guide.visible = false
    target.visible = false
    hooks.moving()
  }
  function walk(to: Point, id?: Site) {
    if (!view.state || view.paused || view.busy || view.state.ending) return
    routePoints = route(point, to)
    if (!routePoints.length) return
    goal = id
    destination = routePoints.at(-1)!
    target.position.set(destination.x, 0.067, destination.z)
    guide.visible = true
    target.visible = true
    hooks.moving(id)
  }
  function go(id: Site) {
    goingToFind = false
    walk(place(id), id)
  }
  function approach() {
    if (pickedPoint && view.tracking) {
      if (dist(point, pickedPoint) < 1.45) {
        stopMoving()
        hooks.found()
        return
      }
      walk(pickedPoint)
      goingToFind = true
    }
  }
  function project(name: string, x: number, y: number, z: number, edge = false) {
    let el = anchors.get(name)
    if (!el || !el.isConnected) {
      const found = host.parentElement?.querySelector<HTMLElement>('[data-anchor="' + name + '"]')
      if (!found) return
      el = found
      anchors.set(name, el)
    }
    vec.set(x, y, z).project(camera)
    const px = (vec.x + 1) * size.w * 0.5,
      py = (1 - vec.y) * size.h * 0.5
    const inset = edge ? Math.min(size.w / 2 - 5, Math.max(61, el.offsetWidth / 2 + 12)) : 61
    const right = size.w - inset - (edge ? (view.compact ? 49 : 79) : 0)
    const dx = bound(inset, px, Math.max(inset, right)),
      dy = bound(view.compact ? 156 : 141, py, size.h - (view.compact ? 198 : 144))
    const off = edge && (Math.abs(px - dx) > 5 || Math.abs(py - dy) > 5)
    el.style.setProperty('--x', Math.round(edge ? dx : px) + 'px')
    el.style.setProperty('--y', Math.round(edge ? dy : py) + 'px')
    el.style.setProperty('--a', Math.atan2(py - dy, px - dx) + 'rad')
    if (el.dataset.edge !== String(off)) el.dataset.edge = String(off)
  }
  function labels() {
    if (view.phase === 'map' || view.phase === 'street') {
      for (const p of places) project(p.id, p.x, 0.81, p.z, view.phase === 'street')
      project('you', point.x, 2.26, point.z)
      if (view.tracking && pickedPoint) {
        project('clue', pickedPoint.x, 0.64, pickedPoint.z, true)
        const metres = Math.floor(dist(point, pickedPoint) * 2) / 2
        if (metres !== lastRange) {
          lastRange = metres
          hooks.distance(metres)
        }
      }
    }
    project('pin', point.x, 2.55, point.z)
  }
  function step(dt: number) {
    const dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'))
    const dz = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'))
    const directed = dx !== 0 || dz !== 0
    const follow = routePoints.length > 0
    let vx = 0,
      vz = 0,
      speed = 0
    if (view.phase === 'street' && !view.paused) {
      if (directed) {
        if (follow) stopMoving()
        speed = keys.has('shift') ? 6.93 : 4.38
        vx = Math.cos(currentAngle) * dx + Math.sin(currentAngle) * dz
        vz = Math.cos(currentAngle) * dz - Math.sin(currentAngle) * dx
      } else if (follow) {
        const next = routePoints[0]
        vx = next.x - point.x
        vz = next.z - point.z
        speed = bound(2.8, dist(point, destination!) * 0.61 + 4.48, 9.4)
      }
      if (speed > 0) {
        const length = Math.hypot(vx, vz)
        const delta = Math.min(speed * dt, directed ? 10 : length)
        if (length > 0.0001) {
          turn = Math.atan2(vx, vz)
          const newX = point.x + (vx * delta) / length,
            newZ = point.z + (vz * delta) / length
          if (walkable({ x: newX, z: newZ })) point = { x: newX, z: newZ }
          else if (walkable({ x: newX, z: point.z })) point.x = newX
          else if (walkable({ x: point.x, z: newZ })) point.z = newZ
          else if (!directed) stopMoving()
        }
        if (!directed && routePoints.length && dist(point, routePoints[0]) < 0.03) {
          routePoints.shift()
          if (!routePoints.length) {
            const id = goal,
              inspect = goingToFind
            stopMoving()
            if (inspect && pickedPoint && dist(point, pickedPoint) < 1.5) hooks.found()
            if (id) {
              turn = 1.13
              hooks.arrive(id)
            }
          }
        }
        gait += delta * (speed > 5 ? 2.29 : 3.03)
        if (Math.floor(gait / PI) !== oldStep) {
          oldStep = Math.floor(gait / PI)
          hooks.step(speed * 0.08)
        }
        nearby()
      }
    }
    const diff = turn - avatar.g.rotation.y
    avatar.g.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 19)
    avatar.g.position.set(point.x, 0.045, point.z)
    playerRing.position.set(point.x, 0.096, point.z)
    avatar.pose(gait, Math.min(speed / 6.3, 1), runTime)
    if (routePoints.length && destination) {
      let a = point,
        idx = 0
      for (const b of routePoints) {
        const length = dist(a, b)
        for (let s = 0.66; s < length && idx < 26; s += 0.95) {
          const dot = points[idx++]
          dot.visible = true
          dot.position.set(a.x + ((b.x - a.x) * s) / length, 0.071, a.z + ((b.z - a.z) * s) / length)
        }
        a = b
      }
      while (idx < points.length) points[idx++].visible = false
      target.scale.setScalar(1 + Math.sin(runTime * 5) * 0.081)
    }
    return speed
  }
  function adjustLens(dt: number, fresh: boolean) {
    const wide = size.w / size.h,
      mode = view.phase
    const setup = mode === 'create',
      start = mode === 'cover',
      map = mode === 'map',
      focus = mode === 'scene' || setup,
      ending = mode === 'end'
    const immediate = view.reduced || fresh || software
    const k = immediate ? 1 : 1 - Math.exp(-dt * (map || start ? 4.3 : 6.2))
    const compact = view.compact
    const staged = start || map
    const shot = shotHeading
    const moves = view.busy && !view.reduced
    const toAngle = map
      ? -0.18
      : (focus || ending) && view.focus
        ? shot[view.focus] +
          (moves ? 0.17 * Math.sin(elapsed * 0.55) : 0) +
          (setup ? 0.21 : 0) +
          (ending ? 0.062 * Math.sin(runTime * 0.27) : 0)
        : angle
    currentAngle += Math.atan2(Math.sin(toAngle - currentAngle), Math.cos(toAngle - currentAngle)) * k
    currentPitch += ((map ? 1.11 : staged ? 0.775 : ending ? 0.637 : focus ? 0.749 : pitch) - currentPitch) * k
    const filmed = focus && view.focus && view.state?.sets?.[view.focus]?.kind === 'screen'
    const x = staged ? 0 : point.x + (filmed && view.focus === 'motel' ? -1.79 : 0),
      z = staged ? 0 : point.z
    const shiftX = view.busy
      ? 0
      : ending
        ? compact
          ? 0
          : 0.182
        : start && !compact
          ? 0.148
          : setup && !compact
            ? 0.194
            : focus && !compact
              ? -0.181
              : 0
    const shiftY = view.busy
      ? -0.022
      : ending
        ? compact
          ? -0.235
          : 0.045
        : setup
          ? 0.008
          : start
            ? compact
              ? -0.174
              : 0.017
            : map
              ? compact
                ? -0.08
                : -0.003
              : focus
                ? compact
                  ? -0.245
                  : -0.033
                : compact
                  ? -0.074
                  : 0
    const overview = map ? Math.max(62, 83 / wide) : compact ? Math.max(87, 80 / wide) : Math.max(63, 109 / wide)
    const h = staged
      ? overview
      : view.busy
        ? 18.5
        : ending
          ? compact
            ? 19
            : 14.8
          : setup
            ? 15.6
            : filmed
              ? Math.max(17, 24 / wide)
              : focus
                ? Math.max(12.4, Math.min(19.4, 20 / wide))
                : view.tracking
                  ? Math.max(17, 14 / wide)
                  : compact
                    ? Math.max(25.9, 18 / wide) * (zoom / 23.5)
                    : zoom
    height += (h - height) * k
    const follow = staged ? k : immediate ? 1 : 1 - Math.exp(-dt * 11)
    cx += (x - cx) * follow
    cz += (z - cz) * follow
    cy += ((staged ? 1.1 : 1.21) - cy) * k
    fovX += (shiftX - fovX) * k
    fovY += (shiftY - fovY) * k
    expand += ((staged ? 0 : 1) - expand) * (immediate ? 1 : Math.min(1, dt * (staged ? 11 : 7)))
    expandTown(fades(expand))
    const night = view.state ? Math.min(1, (50 - view.state.left) / 50) : 0
    currentNight += (night - currentNight) * k
    const hue = fades(bound(0, currentNight * 2.17 - 1.17, 1))
    const warmStage = Math.min(1, currentNight * 1.8)
    sky.color.copy(noon).lerp(dusk, hue)
    sky.intensity = 1.21 - 0.39 * hue
    sun.color.copy(warm).lerp(sunset, warmStage).lerp(cool, hue)
    sun.intensity = 4.94 - 1.21 * warmStage - 3.01 * hue
    sun.position.set(-49, 34 - 17 * warmStage, 30 - 10 * currentNight)
    back.intensity = 0.37 + hue * 0.15
    for (const [i, l] of pointLights.entries()) l.intensity = (i === 2 ? 41 : 33) * hue
    for (const [i, l] of lamps.entries())
      l.material.opacity = i === 6 ? Number(runTime % 2.1 < 0.67) * 0.84 : 0.025 + hue * 0.84
    windows.forEach((m) => (m.emissiveIntensity = 0.26 + hue * 1.12))
    lines.visible = !focus && !view.tracking && !ending
    const rvChanged = view.state?.era === 'salvage' && !view.state.scenario && view.state.asset !== 'pending'
    sealed.visible = rvChanged && view.state?.asset === 'saved'
    scrap.visible = rvChanged && view.state?.asset === 'lost'
    fleet.rv.visible = !scrap.visible
    const nightCss = String(Math.round(hue * 100) * 0.01)
    if (host.style.getPropertyValue('--night') !== nightCss) host.style.setProperty('--night', nightCss)
    canopy.visible = true
    const npc = focus || ending ? crowd.owners.find((o) => o.site.id === view.focus)?.g.position : undefined
    world.focus(
      staged ? undefined : avatar.g.position,
      view.tracking && pickedPoint ? camVec.set(pickedPoint.x, 0.33, pickedPoint.z) : npc,
    )
    world.draw(cx, cz, height, currentAngle, currentPitch, fovX, fovY, cy)
    labels()
  }
  function tick(ts: number) {
    if (destroyed) return
    raf = requestAnimationFrame(tick)
    if (document.hidden) {
      last = ts
      return
    }
    const waiting = (view.paused && !view.busy) || view.reduced
    const activeMove = routePoints.length > 0 || keys.size > 0 || dragging
    const interval = software
      ? activeMove
        ? 50
        : 620
      : activeMove || elapsed < 1.1
        ? 15.4
        : waiting
          ? 500
          : view.phase === 'cover'
            ? 41
            : 31
    if (!dirty && rendered && (ts - last < interval || (waiting && !activeMove && elapsed > 1.1))) return
    dirty = false
    const dt = Math.max(0, Math.min((ts - last) / 1000, software ? 0.29 : 0.067))
    last = ts
    elapsed += dt
    frame++
    shadowAge += dt
    if (!waiting) runTime += dt
    if (view.phase === 'create' && !view.reduced && runTime - spinStart < 0.58)
      turn = 1.23 + Math.PI * 2 * fades((runTime - spinStart) / 0.58)
    let speed = 0
    const segments = Math.max(1, Math.ceil(dt / 0.055))
    for (let n = 0; n < segments; n++) speed = step(dt / segments)
    arrivals.tick(view.paused ? 0 : dt, point, view.reduced)
    dressing.tick(runTime)
    crowd.tick(runTime)
    animateSky(runTime)
    clue.tick(runTime, view.tracking)
    if (animatedWater.material.map) animatedWater.material.map.offset.x = Math.sin(runTime * 0.68) * 0.018
    const alert = !!view.state && view.state.pressure >= 4
    beacons.forEach(
      (l, i) => (l.material.opacity = alert ? 0.15 + 0.8 * Math.max(0, Math.sin(runTime * 8.4 + i * PI)) : 0),
    )
    const parking = arrivals.parkedAt()
    for (const car of fleet.moving) {
      const ahead = point.x * car.d - car.travel
      const watch = avatar.g.visible && ahead > 1 && Math.abs(point.z - car.z) < 1.74
      const speed = watch ? car.speed * bound(0, (ahead - 3.6) / 5, 1) : car.speed
      car.velocity = speed < car.velocity ? speed : Math.min(speed, car.velocity + dt * 3.26)
      if (!waiting) car.travel += car.velocity * dt
      if (car.travel > 72) car.travel -= 138
      const range = 27.19 + 35 * expand
      const lateral =
        parking && Math.sign(car.z) === Math.sign(parking.z)
          ? bound(0, (10 - Math.abs(parking.x - car.travel * car.d)) * 0.16, 1)
          : 0
      car.car.position.set(car.travel * car.d, 0.018, car.z - Math.sign(car.z) * lateral * 0.69)
      car.car.visible = Math.abs(car.travel) < range
      if (expand < 0.92) car.car.scale.setScalar(bound(0.02, (range - Math.abs(car.travel)) * 0.5, 1))
      else car.car.scale.setScalar(1)
    }
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate =
      !rendered ||
      (!software && speed > 0 && shadowAge > 0.026) ||
      shadowAge > (software ? 1 : 0.083) ||
      elapsed < 0.6
    if (renderer.shadowMap.needsUpdate) shadowAge = 0
    adjustLens(dt, !rendered)
    if (!rendered) {
      host.dataset.ready = 'true'
      rendered = true
    }
    if (frame % 30 === 0) host.dataset.location = active || 'street'
  }
  let pointer: { x: number; y: number; angle: number; pitch: number; id: number } | null = null,
    dragging = false
  const touches = new Map<number, Point>()
  let pinch = 0,
    ignore = false
  function touchDist() {
    const [a, b] = [...touches.values()]
    return a && b ? dist(a, b) : 0
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (view.paused || view.phase === 'scene' || view.phase === 'end' || view.phase === 'create') return
      canvas.setPointerCapture(e.pointerId)
      touches.set(e.pointerId, { x: e.clientX, z: e.clientY })
      if (touches.size === 2) {
        pinch = touchDist()
        ignore = true
        return
      }
      pointer = { x: e.clientX, y: e.clientY, angle, pitch, id: e.pointerId }
      dragging = false
      ignore = false
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!pointer || !touches.has(e.pointerId)) return
      touches.set(e.pointerId, { x: e.clientX, z: e.clientY })
      if (touches.size > 1) {
        const d = touchDist()
        if (pinch && d > 0) zoom = bound(12, (zoom * pinch) / d, 43)
        pinch = d
        elapsed = 0
        dirty = true
        return
      }
      if (ignore) return
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y
      if (Math.abs(dx) + Math.abs(dy) > 5) dragging = true
      if (dragging && view.phase !== 'map') {
        angle = pointer.angle - dx * 0.0069
        pitch = bound(0.51, pointer.pitch + dy * 0.0047, 1.23)
        elapsed = 0
      }
    },
    opts,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      const old = pointer
      touches.delete(e.pointerId)
      if (touches.size === 0) pointer = null
      const clicked = old && e.pointerId === old.id && !dragging && !ignore
      dragging = false
      if (!clicked || view.busy || view.paused) return
      if (view.phase === 'cover') {
        hooks.camera()
        return
      }
      if (view.phase !== 'street' && view.phase !== 'map') return
      const rectangle = hostRect()
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rectangle.left) / size.w) * 2 - 1,
          1 - ((e.clientY - rectangle.top) / size.h) * 2,
        ),
        camera,
      )
      const p = ray.ray.intersectPlane(plane, camVec)
      if (!p) return
      const to = { x: p.x, z: p.z }
      if (view.tracking && pickedPoint && dist(to, pickedPoint) < 1.53) {
        approach()
        return
      }
      const buildingsHit = ray.intersectObjects(Object.values(world.lots), true)[0]
      let o: T.Object3D | undefined | null = buildingsHit?.object
      while (o && !o.userData.place) o = o.parent
      const id = o?.userData.place || nearest(to, 2.08)?.id || obstacle(to)?.[4]
      if (view.phase === 'map') {
        if (id) {
          hooks.map()
          go(id)
        }
        return
      }
      if (id && !view.tracking) go(id)
      else if (Math.abs(to.x) <= 30 && Math.abs(to.z) <= 23) walk(to)
    },
    opts,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      pointer = null
      dragging = false
      touches.clear()
    },
    opts,
  )
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (view.phase !== 'street' || view.paused) return
      e.preventDefault()
      dirty = true
      zoom = bound(12, zoom * Math.exp(e.deltaY * 0.0017), 43)
      elapsed = 0
    },
    { passive: false, signal: input.signal },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        view.paused ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      const key = e.key.toLowerCase()
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key) &&
        view.phase === 'street'
      ) {
        if (key !== 'shift') e.preventDefault()
        keys.add(key)
      }
      if (e.repeat) return
      if (key === 'e' && view.tracking) {
        approach()
        return
      }
      if (key === 'e' && active && view.phase === 'street' && !view.busy) {
        stopMoving()
        hooks.arrive(active)
      }
      if ((key === 'q' || key === 'r') && view.phase === 'street') {
        angle += key === 'q' ? 0.63 : -0.63
        elapsed = 0
      }
      if (key === 'm' && (view.phase === 'street' || view.phase === 'map')) hooks.map()
    },
    opts,
  )
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), opts)
  window.addEventListener(
    'blur',
    () => {
      keys.clear()
      pointer = null
      dragging = false
      touches.clear()
    },
    opts,
  )
  const obs = new ResizeObserver(() => {
    size = { w: host.clientWidth, h: host.clientHeight }
    if (size.w && size.h) world.resize()
    rendered = false
  })
  obs.observe(host)
  function set(v: View) {
    const before = view
    view = v
    dirty = true
    if (v.busy !== before.busy) elapsed = 0
    if (v.phase !== before.phase) {
      elapsed = 0
      keys.clear()
      anchors.clear()
    }
    const setup = v.phase === 'create'
    const activeGame = !!v.state && !['cover', 'create'].includes(v.phase)
    const tint = setup ? (v.preview?.tint ?? 0) : (v.state?.identity.tint ?? look)
    if (look !== tint) {
      scene.remove(avatar.g)
      disposeTree(avatar.g)
      avatar = person(tint, true)
      scene.add(avatar.g)
      look = tint
      spinStart = runTime
    }
    avatar.g.visible = activeGame || setup
    playerRing.visible = (activeGame && v.phase !== 'end') || setup
    if (v.phase === 'cover' || setup) {
      if (v.phase === 'cover' && before.phase !== 'cover') {
        angle = savedAngle
        pitch = 0.805
        stopMoving()
      }
      if (setup && v.focus && (before.phase !== 'create' || v.focus !== before.focus)) {
        if (before.phase === 'cover') savedAngle = angle
        const p = place(v.focus)
        point = { x: p.x - 0.48, z: p.z + 0.03 }
        turn = 1.23
        spinStart = runTime - 1
      }
    } else if (v.state) {
      if (before.phase === 'cover' && v.run !== before.run) {
        savedAngle = angle
        angle = -0.56
      }
      if (v.run !== before.run || !before.state) {
        const loc = place(v.focus || v.state.site)
        turn = 1.036
        point = { x: loc.x - 0.58, z: loc.z + 0.14 }
        stopMoving()
        nearby()
      }
    }
    pickedPoint = clue.update(activeGame ? v.state : null)
    arrivals.reset(activeGame ? v.state : null, point)
    dressing.sync(activeGame ? v.state : null)
    if (v.tracking !== before.tracking) lastRange = -1
    if (v.phase === 'street' && before.phase === 'scene') {
      angle = before.focus ? shotHeading[before.focus] : currentAngle
      pitch = 0.805
    }
    if ((v.phase === 'scene' || v.phase === 'end') && v.focus) {
      const door = place(v.focus)
      if (before.phase !== 'scene' || before.focus !== v.focus) {
        point = { x: door.x - 0.48, z: door.z + 0.033 }
        avatar.g.rotation.y = 1.247
        nearby()
      }
      turn = 1.247
    }
  }
  function control(action: 'left' | 'right' | 'reset' | 'plus' | 'minus') {
    dirty = true
    if (action === 'reset') {
      angle = -0.5
      pitch = 0.805
      zoom = 23.5
    } else if (action === 'left' || action === 'right') angle += (action === 'left' ? 1 : -1) * 0.69
    else zoom = bound(12, zoom * (action === 'plus' ? 0.8 : 1.25), 43)
    elapsed = 0
  }
  function dispose() {
    destroyed = true
    cancelAnimationFrame(raf)
    input.abort()
    obs.disconnect()
    world.dispose()
  }
  avatar.g.visible = false
  playerRing.visible = false
  target.visible = false
  guide.visible = false
  set(view)
  raf = requestAnimationFrame(tick)
  return {
    set,
    go,
    approach,
    control,
    dispose,
    stopMoving,
    location: () => active,
    here: () => ({ ...point }),
    spin: (n: number) => {
      angle = n * TAU
      elapsed = 0
    },
  }
}
export type World = ReturnType<typeof explore>
