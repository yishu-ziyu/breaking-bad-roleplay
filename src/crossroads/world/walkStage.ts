import * as T from 'three'
import { nearest, obstacle, dist } from './path.ts'
import type { district } from './lens.ts'
import type { Life } from '../life.ts'
import { through } from '../life.ts'
import { isSite, place } from '../setting.ts'
import type { Point, Site } from '../setting.ts'
import { clamp, heading, turn, walker, foldLabels } from './walkMath.ts'
import { aftermath } from './aftermath.ts'
import { gathering } from './gathering.ts'
import { lightStreet, streetPeople, traffic } from './walkEffects.ts'

export type CityState = {
  table: boolean
  near?: Site
  selected?: Site
  left: number
  hud: boolean
  changed: boolean
}
type Hooks = {
  changed: (state: CityState) => void
  back: () => void
  person: (id: string) => void
  go: (id: Site) => void
  alert: () => void
  step: (volume: number) => void
  click: () => void
  openList: () => void
  paused: () => boolean
  reduced: () => boolean
}
const anchors: Record<Site, [number, number, number]> = {
  motel: [-13.18, 6.68, -15.43],
  yard: [15.5, 5.93, -13.81],
  diner: [-8.66, 4.68, 14.74],
  radio: [-21.6, 5.36, 13.52],
  station: [10.31, 5.16, 11.33],
  wash: [22.8, 4.95, 14.59],
  home: [-11.4, 5.18, -36.72],
  school: [11.69, 7.66, -37.7],
  clinic: [12.13, 9.5, 36.4],
  civic: [-11.9, 8.12, 37.43],
  mesa: [43.51, 5.22, -11.75],
}
const keysForMovement = ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']
const streetYaw = (site: Site) => (site === 'school' ? 0.372 : place(site).angle)
const defaultYaw = -0.476
const defaultPitch = 0.758
export const defaultState: CityState = { table: true, hud: true, left: 0, changed: false }
export function walkStage(
  world: ReturnType<typeof district>,
  host: HTMLElement,
  life: Life | null,
  hooks: Hooks,
  look?: number,
) {
  const { camera, renderer, software } = world
  const start = place(life ? through(life).self.at : 'diner')
  const body = walker(start, start.angle + 0.15)
  const floor = host.querySelector<HTMLElement>('.bd-city-floor')!
  const headingNeedle = host.querySelector<HTMLElement>('.bd-city-needle')
  const pins = Array.from(host.querySelectorAll<HTMLElement>('.bd-city-pin')).map((element) => ({
    element,
    site: element.dataset.site as Site,
  }))
  const guides = new Map(
    Array.from(host.querySelectorAll<SVGGElement>('[data-guide]')).map((g) => [g.dataset.guide, g]),
  )
  const names = new Map(
    Array.from(host.querySelectorAll<HTMLElement>('.bd-city-name')).map((e) => [e.dataset.who, e]),
  )
  const you = host.querySelector<HTMLElement>('.bd-city-you')!
  const ray = new T.Raycaster(),
    v = new T.Vector3(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const blocks = [...Object.values(world.lots), ...Object.values(world.expandTown.lots)]
  const clock = lightStreet(world, life?.minute ?? 16 * 60 + 32)
  const fleet = traffic(world)
  const changes=aftermath(world,life?.street||[],life?.minute||0)
  const signals = new AbortController()
  const listen = { signal: signals.signal }
  const keys = new Set<string>(),
    contacts = new Map<number, Point>()
  const state = { ...defaultState }
  const group = new Set(keysForMovement)
  const width = () => floor.clientWidth || 1
  const height = () => floor.clientHeight || 1
  const margins = () => survey && width() < 760 && width() / height() < 0.8 && height() >= 535
  let closed = false,
    dirty = true,
    raf = 0,
    last = 0,
    shadowAge = 0,
    elapsed = 0
  let yaw = defaultYaw,
    pitch = defaultPitch,
    zoom = 13.2,
    survey = true,
    mapZoom = 1
  let camYaw = yaw,
    camPitch = pitch,
    x = 0,
    z = 0,
    span = 95,
    centerY = 1.25
  let selected: Site | undefined,
    showHud = true,
    changed = false,
    timer = 0
  let target: Site | undefined
  let pointer: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null
  let dragged = false,
    pinch = 0,
    multi = false
  const ambient = streetPeople(world, life, body, invalidate, hooks.alert, look)
  const extras=gathering(world, life?.street||[],life?.cast.map(c=>c.look)||[],life?.minute||0,invalidate)
  const controlsOnly = () => closed || hooks.paused() || !!document.querySelector('dialog[open]')
  // A native view can be covered for the whole first layout. Draw the
  // initial scene and explicit changes once, without running a hidden loop.
  let pending = false
  function invalidate() {
    dirty = true
    if (pending || !document.hidden) return
    pending = true
    queueMicrotask(() => {
      pending = false
      if (!closed && dirty && document.hidden) refresh()
    })
  }
  function tell(force = false) {
    const near = nearest(body.point, 1.96)?.id,
      left = Math.ceil(body.remaining)
    if (
      !force &&
      state.near === near &&
      state.selected === selected &&
      state.left === left &&
      state.table === survey &&
      state.hud === showHud &&
      state.changed === changed
    )
      return
    Object.assign(state, { near, left, selected, table: survey, hud: showHud, changed })
    hooks.changed({ ...state })
    invalidate()
  }
  function cancelMotion() {
    body.stop()
    keys.clear()
    target = undefined
    timer = 0
    dirty = true
  }
  function plan(to: Point, site?: Site) {
    cancelMotion()
    selected = site
    changed = true
    body.visit(to)
    target = site
    if (survey) {
      if (site && body.remaining > 0 && !hooks.reduced()) timer = 0.78
      else survey = false
    }
    if (site && body.remaining < 2.55) yaw = streetYaw(site)
    hooks.click()
    tell()
  }
  function focus(site: Site) {
    plan(place(site), site)
  }
  function table(visible: boolean) {
    survey = visible
    timer = 0
    dirty = true
    if (visible) {
      yaw = defaultYaw
      pitch = defaultPitch
      mapZoom = 1
    } else {
      zoom = 13.2
      pitch = 0.641
      const local = nearest(body.point, 2.45)
      if (local) yaw = streetYaw(local.id)
    }
    tell()
  }
  function reset() {
    const at = nearest(body.point, 3)?.id
    yaw = selected && body.remaining < 1.46 ? streetYaw(selected) : survey || !at ? defaultYaw : streetYaw(at)
    pitch = survey ? defaultPitch : 0.614
    zoom = 13.2
    mapZoom = 1
    timer = 0
    invalidate()
  }
  function hud() {
    showHud = !showHud
    dirty = true
    tell()
  }
  function rotate(dir: number) {
    yaw += (dir * Math.PI) / 6
    invalidate()
    timer = 0
  }
  function magnify(scale: number) {
    if (survey) {
      mapZoom = clamp(mapZoom * scale, 0.73, 1.33)
      if (mapZoom < 0.77 && scale < 1) {
        survey = false
        zoom = 29
        mapZoom = 1
      }
    } else {
      zoom = clamp(zoom * scale, 5, 44)
      if (zoom >= 43.9 && scale > 1) table(true)
    }
    changed = true
    timer = 0
    invalidate()
    tell()
  }
  function clear() {
    cancelMotion()
    selected = undefined
    tell()
  }
  function confirm() {
    const here = selected || state.near
    if (!here) return
    if (!life || life.ended) {
      focus(here)
      table(false)
    } else if (here === start.id) hooks.back()
    else {
      cancelMotion()
      hooks.go(here)
    }
  }
  function localXY(p: Point, y: number) {
    v.set(p.x, y, p.z).project(camera)
    return { x: (v.x + 1) * width() * 0.5, y: (1 - v.y) * height() * 0.5 }
  }
  function onPoint(e: PointerEvent) {
    const bounds = floor.getBoundingClientRect(),
      x = e.clientX - bounds.left,
      z = e.clientY - bounds.top
    if (!survey)
      for (const p of ambient.local) {
        const top = localXY(p.point, 1.9),
          bottom = localXY(p.point, 0.04)
        if (
          Math.abs(top.x - x) < Math.max(16, (bottom.y - top.y) * 0.25) &&
          z >= top.y - 9 &&
          z <= bottom.y + 7
        ) {
          hooks.person(p.id)
          return
        }
      }
    ray.setFromCamera(new T.Vector2((x / bounds.width) * 2 - 1, 1 - (z / bounds.height) * 2), camera)
    if (!ray.ray.intersectPlane(plane, v)) return
    const to = { x: v.x, z: v.z }
    let obj: T.Object3D | null | undefined = ray.intersectObjects(blocks, true)[0]?.object
    while (obj && !obj.userData.place) obj = obj.parent
    const id = obj?.userData.place || nearest(to, 1.46)?.id || obstacle(to)?.[4]
    if (isSite(id)) focus(id)
    else if (Math.abs(to.x) < 49.6 && Math.abs(to.z) < 43.3 && Math.abs(to.x) + Math.abs(to.z) < 71) plan(to)
  }
  function distance() {
    const [a, b] = contacts.values()
    return a && b ? dist(a, b) : 0
  }
  function release() {
    keys.clear()
    contacts.clear()
    pointer = null
    multi = dragged = false
  }
  floor.addEventListener(
    'pointerdown',
    (e) => {
      if (controlsOnly() || e.button !== 0) return
      if (e.isTrusted) floor.setPointerCapture(e.pointerId)
      contacts.set(e.pointerId, { x: e.clientX, z: e.clientY })
      if (contacts.size > 1) {
        pinch = distance()
        multi = true
        return
      }
      pointer = { x: e.clientX, y: e.clientY, yaw, pitch, id: e.pointerId }
      dragged = false
      multi = false
    },
    listen,
  )
  floor.addEventListener(
    'pointermove',
    (e) => {
      if (!pointer || !contacts.has(e.pointerId) || controlsOnly()) return
      contacts.set(e.pointerId, { x: e.clientX, z: e.clientY })
      if (contacts.size > 1) {
        const current = distance()
        if (pinch > 0 && current > 0) magnify(pinch / current)
        pinch = current
        return
      }
      if (multi) return
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y
      if (Math.abs(dx) + Math.abs(dy) > 5) dragged = true
      if (dragged) {
        yaw = pointer.yaw - dx * 0.0073
        pitch = clamp(pointer.pitch + dy * 0.0046, survey ? 0.49 : 0.344, 1.31)
        timer = 0
        changed = true
        invalidate()
      }
    },
    listen,
  )
  floor.addEventListener(
    'pointerup',
    (e) => {
      const clicked = pointer?.id === e.pointerId && !multi && !dragged
      contacts.delete(e.pointerId)
      if (!contacts.size) {
        pointer = null
        dragged = false
      }
      if (clicked && !controlsOnly()) onPoint(e)
    },
    listen,
  )
  floor.addEventListener('pointercancel', release, listen)
  floor.addEventListener(
    'wheel',
    (e) => {
      if (controlsOnly()) return
      e.preventDefault()
      const factor = e.ctrlKey ? 0.0125 : e.deltaMode === 1 ? 0.063 : 0.002
      if (Math.abs(e.deltaY) > 0) magnify(Math.exp(e.deltaY * factor))
    },
    { ...listen, passive: false },
  )

  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        controlsOnly() ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      const key = e.key.toLowerCase()
      if (group.has(key) || key === 'shift') {
        if (key !== 'shift') {
          e.preventDefault()
          if (!e.repeat) {
            changed = true
            if (survey) table(false)
            body.stop()
            target = undefined
            selected = undefined
          }
        }
        keys.add(key)
        dirty = true
        return
      }
      if (e.repeat) return
      if (!['+', '=', '-', 'q', 'r', 'c', 'm', 'h', 'l', 'e', 'escape'].includes(key)) return
      e.preventDefault()
      e.stopPropagation()
      if (key === '=' || key === '+') magnify(0.78)
      if (key === '-') magnify(1 / 0.78)
      if (key === 'q' || key === 'r') rotate(key === 'q' ? 1 : -1)
      if (key === 'c') reset()
      if (key === 'h') hud()
      if (key === 'm') table(!survey)
      if (key === 'l') hooks.openList()
      if (key === 'e') confirm()
      if (key === 'escape') {
        if (!showHud) hud()
        else if (selected) clear()
        else hooks.back()
      }
    },
    { ...listen, capture: true },
  )
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), listen)
  window.addEventListener('blur', release, listen)
  window.addEventListener('resize', invalidate, listen)
  const observer = new ResizeObserver(invalidate)
  observer.observe(host)

  function move(dt: number) {
    if (controlsOnly()) {
      release()
      return
    }
    if (timer > 0) {
      timer -= dt
      if (timer <= 0) table(false)
    }
    const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const vector = heading(
      pressed('d', 'arrowright') - pressed('a', 'arrowleft'),
      pressed('s', 'arrowdown') - pressed('w', 'arrowup'),
      camYaw,
    )
    const segments = Math.max(1, Math.ceil(dt / 0.04))
    for (let n = 0; n < segments; n++)
      if (body.update(dt / segments, vector, keys.has('shift'))) hooks.step(body.running * 0.23 + 0.41)
    if (target && body.remaining === 0) {
      if (!survey) {
        yaw = streetYaw(target)
        pitch = 0.515
        zoom = 11.8
      }
      body.look(streetYaw(target) + 0.24)
      target = undefined
    }
    tell()
  }

  function labels() {
    if (!showHud) return
    const w = width(),
      h = height(),
      compact = w < 740
    const occupied: { x: number; y: number; half: number }[] = []
    function post(e: HTMLElement, px: number, py: number, low: boolean, hide = false) {
      const half = low ? 15 : (e.offsetWidth || 84) / 2
      if (px < half + 4 || px > w - half - 4) hide = true
      const centerSpace = survey && px > w * 0.36 && px < w * 0.59
      const underHeader = py < (centerSpace ? 42 : compact ? 81 : 93)
      const overFooter = py > h - (selected ? 92 : 36)
      if (survey && !low && !hide)
        py = clamp(py, centerSpace ? 42 : compact ? 81 : 93, h - (selected ? 92 : 36))
      else if (underHeader || overFooter) hide = true
      if (!hide)
        for (const old of occupied)
          if (Math.abs(px - old.x) < half + old.half + 6 && Math.abs(py - old.y) < 36) {
            if (!low) py += py < old.y ? -34 : 34
            else hide = true
          }
      e.style.visibility = hide ? 'hidden' : 'visible'
      if (hide) return
      e.style.transform =
        'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) translate(-50%,-100%)'
      occupied.push({ x: px, y: py, half })
    }
    const me = localXY(body.point, 2.21)
    post(you, me.x, me.y, true, survey && body.remaining < 0.001 && dist(start, body.point) < 0.72)
    for (const p of ambient.local) {
      const name = names.get(p.id)
      if (!name) continue
      const { x, y } = localXY(p.point, 2.25)
      post(name, x, y, false, survey)
    }
    const useGuides = margins()
    host.dataset.margins = String(useGuides)
    if (useGuides) {
      const anchorsOnScreen = pins.map(({ site }) => {
        const [x, y, z] = anchors[site]
        return { id: site, ...localXY({ x, z }, y) }
      })
      const slots = foldLabels(anchorsOnScreen, w, h)
      for (const { element, site } of pins) {
        const slot = slots.find((v) => v.id === site)!,
          point = anchorsOnScreen.find((v) => v.id === site)!
        const g = guides.get(site)!
        const path =
          'M' +
          slot.x.toFixed(1) +
          ' ' +
          slot.y.toFixed(1) +
          'L' +
          point.x.toFixed(1) +
          ' ' +
          point.y.toFixed(1)
        g.children[0].setAttribute('d', path)
        g.children[1].setAttribute('d', path)
        g.children[2].setAttribute('cx', String(point.x))
        g.children[2].setAttribute('cy', String(point.y))
        element.dataset.dot = 'false'
        element.style.visibility = 'visible'
        element.style.transform =
          'translate3d(' + slot.x.toFixed(1) + 'px,' + slot.y.toFixed(1) + 'px,0) translate(-50%,-50%)'
      }
    } else
      for (const { element, site } of pins) {
        const lot = place(site),
          [ax, ay, az] = anchors[site]
        const pos = localXY(survey ? { x: ax, z: az } : lot, survey ? ay : 2.63)
        const dot = survey && (w < 610 || h < 386) && (!life || site !== start.id) && site !== selected
        element.dataset.dot = dot ? 'true' : 'false'
        const hide = !survey && (dist(lot, body.point) < 3.21 || dist(lot, body.point) > span * 1.22)
        post(element, pos.x, pos.y, dot, hide)
      }
    if (headingNeedle)
      headingNeedle.style.transform =
        'rotate(' + Math.atan2(Math.sin(camYaw), Math.sin(camPitch) * Math.cos(camYaw)) + 'rad)'
  }

  function draw(fresh: boolean, dt: number) {
    const ratio = width() / height()
    const k = fresh || software || hooks.reduced() ? 1 : 1 - Math.exp(-dt * (survey ? 6 : 8.4))
    const follow = survey ? k : fresh || hooks.reduced() || software ? 1 : 1 - Math.exp(-dt * 12.3)
    const mapSize = Math.max(92, 121 / ratio) * mapZoom
    const compact = width() < 680
    const goal = survey ? mapSize : Math.max(zoom, (compact ? 5.1 : 6.3) / ratio)
    camYaw = turn(camYaw, yaw, k)
    camPitch += (pitch - camPitch) * k
    span += (goal - span) * k
    x += ((survey ? 0.73 : body.point.x) - x) * follow
    z += ((survey ? 0 : body.point.z) - z) * follow
    centerY += ((survey ? 1.27 : 1.06) - centerY) * k
    world.expandTown(1, survey || span > 44)
    const rise = margins() ? -0.042 : compact ? (selected ? -0.041 : 0.001) : selected ? -0.032 : 0
    changes.update(elapsed)
    extras.update(elapsed)
    world.draw(x, z, span, camYaw, camPitch, 0, rise, centerY)
    labels()
  }
  function refresh() {
    clock.update(elapsed)
    fleet.update(0, body.point, survey)
    ambient.update(elapsed, survey)
    renderer.shadowMap.needsUpdate = true
    draw(true, 0)
    dirty = false
  }
  function tick(ts: number) {
    if (closed) return
    raf = requestAnimationFrame(tick)
    if (document.hidden) {
      last = ts
      return
    }
    const still = hooks.reduced()
    const moving = body.remaining > 0 || keys.size > 0 || dragged || body.motion > 0.01
    const fresh = !last
    const busy = moving || Math.abs(Math.sin((yaw - camYaw) / 2)) > 0.004
    const interval = software ? (busy ? 61 : 520) : busy ? 15.1 : survey ? 37 : 31
    if (!dirty && !fresh && (ts - last < interval || (still && !moving))) return
    const dt = clamp(fresh ? 0.016 : (ts - last) / 1000, 0, software ? 0.26 : 0.099)
    last = ts
    shadowAge += dt
    if (!still) elapsed += dt
    move(dt)
    clock.update(elapsed)
    fleet.update(still ? 0 : dt, body.point, survey || span > 44)
    ambient.update(elapsed, survey)
    renderer.shadowMap.needsUpdate = fresh || dirty || shadowAge > (software ? 0.52 : moving ? 0.076 : 0.184)
    if (renderer.shadowMap.needsUpdate) shadowAge = 0
    draw(fresh, dt)
    dirty = false
  }
  tell(true)
  refresh()
  raf = requestAnimationFrame(tick)
  function dispose() {
    closed = true
    cancelAnimationFrame(raf)
    signals.abort()
    observer.disconnect()
    ambient.dispose()
    extras.dispose()
    changes.dispose()
    fleet.dispose()
    clock.dispose()
    world.expandTown(1)
  }
  return { table, rotate, reset, hud, magnify, clear, confirm, focus, invalidate, release, dispose }
}
