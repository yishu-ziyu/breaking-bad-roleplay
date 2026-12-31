import * as T from 'three'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aftermath, effects } from './aftermath.ts'
import type { Effect, Trace } from './aftermath.ts'
import type { Site } from '../setting.ts'
import { lots } from './aftermathParts.ts'
import { standBy } from './walkMath.ts'
import { places } from '../setting.ts'

// Labels and the contact shadows need a canvas. No renderer or model is involved in these geometry tests.
function room(t: test.TestContext) {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const gradient = { addColorStop() {} }
  const ctx = {
    fillText() {},
    fillRect() {},
    clearRect() {},
    beginPath() {},
    fill() {},
    arc() {},
    createRadialGradient: () => gradient,
  }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({ getContext: () => ctx }),
    },
  })
  t.after(() => {
    if (was) Object.defineProperty(globalThis, 'document', was)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const scene = new T.Scene()
  const still = Array.from({ length: 7 }, () => new T.Group())
  still.forEach((g) => scene.add(g))
  const shadowMap = { needsUpdate: false }
  return {
    scene,
    still,
    shadowMap,
    world: { scene, renderer: { shadowMap }, fleet: { still } } as Parameters<typeof aftermath>[0],
  }
}
const trace = (effect: Effect, site: Site = 'diner'): Trace => ({
  effect,
  site,
  note: 'Only story data, never a label.',
})

test('every outcome is a finite, bounded model on every city lot, including day changes', (t) => {
  const { scene, still, world } = room(t)
  assert.deepEqual(
    [...effects],
    ['ambulance', 'patrol', 'shutter', 'vigil', 'gathering', 'smoke', 'plane', 'taxi', 'open', 'press'],
  )
  for (const [n, p] of places.entries()) {
    for (const [i, f] of effects.entries()) {
      const v = aftermath(world, [trace(f, p.id)], (n + i) % 2 ? 784 : 1440 + 64)
      assert.equal(scene.children.length, still.length + 1)
      const group = scene.children.at(-1)!
      assert.equal(group.children.length, 1)
      for (const sec of [60, 61.43, 101.23]) {
        v.update(sec)
        scene.updateMatrixWorld(true)
        const bounds = new T.Box3().setFromObject(group)
        const size = bounds.getSize(new T.Vector3())
        assert.ok(size.y > 0.6 && size.y < 39 && size.x > 0.4 && size.x < 45, [p.id, f, size.toArray()].join(' '))
        if (f !== 'plane') {
          const center = bounds.getCenter(new T.Vector3())
          assert.ok(Math.hypot(center.x - p.x, center.z - p.z) < 11.8, p.id + ' ' + f)
          group.traverse((o) => {
            if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
              const solids = new T.Box3().setFromObject(o)
              assert.ok(solids.min.y >= -0.24, p.id + ' ' + f + ' ' + solids.min.y)
            }
          })
        }
      }
      v.dispose()
      v.update(1)
      assert.equal(scene.children.length, still.length)
      assert.ok(still.every((o) => o.visible))
    }
  }
})
test('a replaced vehicle and later reopening supersede their own earlier traces, not a neighbouring street', (t) => {
  const { scene, shadowMap, world, still } = room(t)
  const changes = [trace('patrol'), trace('press'), trace('shutter'), trace('open'), trace('vigil', 'station')]
  const before = JSON.stringify(changes)
  const changed = aftermath(world, changes, 1311)
  const root = scene.children.at(-1)!
  assert.equal(root.children.length, 3)
  assert.ok(shadowMap.needsUpdate)
  assert.ok(root.children.some((o) => o.name.includes('press')))
  assert.ok(root.children.some((o) => o.name.includes('open')))
  const geometries = new Set<T.BufferGeometry>(),
    freed = new Set<T.BufferGeometry>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const geo = o.geometry
    geometries.add(geo)
    geo.addEventListener('dispose', () => freed.add(geo))
  })
  assert.ok(geometries.size)
  shadowMap.needsUpdate = false
  changed.dispose()
  changed.dispose()
  assert.equal(freed.size, geometries.size)
  assert.ok(shadowMap.needsUpdate)
  assert.equal(JSON.stringify(changes), before)
  const clean = aftermath(world, [], 741)
  assert.equal(scene.children.length, still.length)
  assert.ok(still.every((s) => s.visible))
  clean.dispose()
})
test('departing flights and smoke are reproducible when paused on the same frame', (t) => {
  const { scene, world } = room(t)
  const f = aftermath(world, [trace('plane', 'mesa'), trace('smoke', 'yard')], 970)
  const root = scene.children.at(-1)!
  const matrix = (time: number) => {
    f.update(time)
    root.updateMatrixWorld(true)
    const values: number[] = []
    root.traverse((o) => {
      values.push(...o.matrixWorld.elements)
    })
    return values
  }
  const first = matrix(2)
  const second = matrix(2.5)
  assert.notDeepEqual(first, second)
  assert.deepEqual(matrix(2.5), second)
  assert.deepEqual(matrix(2), first)
  f.dispose()
})

test('handoff between cameras restores the original parked cars only after both release them', (t) => {
  const { world, still } = room(t)
  const changes = [trace('ambulance', 'motel'), trace('taxi', 'yard')]
  still[6].visible = false
  const old = aftermath(world, changes, 1071)
  const next = aftermath(world, changes, 1071)
  assert.equal(still[0].visible, false)
  old.dispose()
  assert.equal(still[0].visible, false)
  next.dispose()
  assert.equal(still[0].visible, true)
  assert.equal(still[6].visible, false)
})
test('the main route and all arrival points are clear of solid vehicle footprints', () => {
  for (const site of places) {
    const [x, z, a, scale = 1] = lots[site.id].bay
    for (const point of [site, ...standBy(site, 5)]) {
      const u = point.x - x,
        v = point.z - z
      const width = Math.abs(u * Math.cos(a) - v * Math.sin(a)) - 1.14 * scale
      const depth = Math.abs(u * Math.sin(a) + v * Math.cos(a)) - 2.68 * scale
      assert.ok(Math.hypot(Math.max(0, width), Math.max(0, depth)) > 0.27, site.id)
    }
    const reach = (1.14 * Math.abs(Math.cos(a)) + 2.68 * Math.abs(Math.sin(a))) * scale
    assert.ok(Math.abs(x) - reach > 2.82, site.id)
    const long = (2.68 * Math.abs(Math.cos(a)) + 1.14 * Math.abs(Math.sin(a))) * scale
    assert.ok(Math.abs(z) - long > 3.3, site.id)
  }
})

test('the passing aircraft leaves a moving shadow near the pedestrian on the city lens, but none on the horizon', (t) => {
  const { world, scene } = room(t)
  const fx = aftermath(world, [trace('plane', 'motel')], 901)
  fx.update(38)
  const shadow = scene.getObjectByName('flight-shadow')
  assert.ok(shadow?.visible)
  const here = places.find((p) => p.id === 'motel')!
  const current = shadow.getWorldPosition(new T.Vector3())
  assert.ok(Math.hypot(here.x - current.x, here.z - current.z) < 3.2 && current.y < 0.14)
  fx.update(38.5)
  assert.ok(shadow.getWorldPosition(new T.Vector3()).distanceTo(current) > 1.1)
  scene.fog = new T.Fog(0xffffff, 1, 30)
  fx.update(39)
  assert.equal(shadow.visible, false)
  fx.dispose()
})
