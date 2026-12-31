import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cityRoom } from './cityRooms.ts'
import type { CityRoom } from './rooms.ts'

const rooms: CityRoom[] = ['clinic', 'classroom', 'airport', 'radio', 'office']
// Node has no text rasterizer. The production textures and lighting are
// verified in WebKit; geometry, camera, continuity and release are deterministic.
function surfaces(run: () => void) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const paint = () => ({ addColorStop: () => {} })
  const ctx = new Proxy(
    { createLinearGradient: paint, createRadialGradient: paint },
    {
      get(target, k) {
        return Reflect.get(target, k) ?? (() => {})
      },
    },
  )
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement() {
        return { width: 1, height: 1, getContext: () => ctx }
      },
    },
  })
  try {
    run()
  } finally {
    if (prior) Object.defineProperty(globalThis, 'document', prior)
    else Reflect.deleteProperty(globalThis, 'document')
  }
}
for (const kind of rooms)
  test(kind + ' is an enclosed, lit, fully disposable three-dimensional set with a readable horizon', () =>
    surfaces(() => {
      const room = cityRoom(kind)
      const scene = room.scene
      assert.ok(scene instanceof T.Scene)
      assert.ok(room.camera.every(Number.isFinite))
      const [x, y, z, px, py, pz, fov] = room.camera
      assert.ok(y > 1 && y < 2 && fov > 23 && fov < 62)
      room.update(0, 720)
      scene.updateMatrixWorld()
      const key = scene.getObjectByName('window-sun') as T.DirectionalLight
      const focus = scene.getObjectByName('identifier')
      assert.ok(key?.castShadow)
      assert.ok(focus)
      const c = new T.PerspectiveCamera(fov, 1.6, 0.12, 225)
      c.position.set(x, y, z)
      c.lookAt(px, py, pz)
      c.updateMatrixWorld()
      const point = focus.getWorldPosition(new T.Vector3()).project(c)
      assert.ok(
        Math.abs(point.x) < 0.24 && point.y > -0.08 && point.y < 0.91 && point.z < 1,
        kind + ' ' + point.toArray().join(','),
      )
      let triangles = 0,
        draws = 0
      const objects = new Set<T.BufferGeometry | T.Material | T.Texture>()
      scene.traverse((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if (!(o instanceof T.Mesh || o instanceof T.Points)) return
        const geom = o.geometry
        assert.ok(geom.attributes.position.count > 0)
        assert.ok(geom.attributes.position.array.every(Number.isFinite))
        objects.add(geom)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          objects.add(m)
          if (m.map) objects.add(m.map)
        }
        triangles += (geom.index?.count ?? geom.attributes.position.count) / 3
        draws++
      })
      assert.ok(triangles > 1800 && triangles < 150000, kind + ' faces ' + triangles)
      assert.ok(draws < 92, kind + ' materials ' + draws)
      assert.ok(room.portraitCamera && room.portraitCamera.every(Number.isFinite))
      assert.notDeepEqual(room.portraitCamera, room.camera)
      for (const [view, ratio, scale] of [
        [room.camera, 1.6, 1],
        [room.portraitCamera, 390 / 844, 1.13],
      ] as const) {
        const [a, b, d, tx, ty, tz, angle] = view
        const shot = new T.PerspectiveCamera(angle * scale, ratio, 0.12, 225)
        shot.position.set(a, b, d)
        shot.lookAt(tx, ty, tz)
        shot.updateMatrixWorld()
        const ray = new T.Raycaster()
        for (const u of [-0.75, -0.26, 0, 0.59, 0.82])
          for (const v of [-0.22, 0.48, 0.78]) {
            ray.setFromCamera(new T.Vector2(u, v), shot)
            const first = ray
              .intersectObjects(scene.children, true)
              .find((hit) => hit.object instanceof T.Mesh)
            assert.ok(first && first.distance > 0.51, kind + ' has scenery across the lens')
          }
      }
      const noon = key.intensity
      const initial: T.Matrix4[] = []
      scene.traverse((o) => initial.push(o.matrixWorld.clone()))
      room.update(10, 720)
      scene.updateMatrixWorld()
      let i = 0,
        changed = false
      scene.traverse((o) => {
        if (!o.matrixWorld.equals(initial[i++])) changed = true
      })
      assert.ok(changed)
      room.update(10, 1380)
      const evening = key.intensity
      assert.ok(evening < noon * 0.21)
      room.update(10, 720 + 7 * 1440)
      assert.equal(key.intensity, noon)
      room.update(10, 1380 + 17 * 1440)
      assert.equal(key.intensity, evening)
      const disposed = new Set()
      for (const asset of objects) asset.addEventListener('dispose', () => disposed.add(asset))
      room.dispose()
      assert.equal(scene.children.length, 0)
      assert.equal(disposed.size, objects.size)
      room.dispose()
    }),
  )
