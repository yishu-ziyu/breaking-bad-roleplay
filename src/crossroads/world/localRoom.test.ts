import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localRoom } from './localRooms.ts'
import type { LocalRoom } from './rooms.ts'

const rooms: Record<LocalRoom, string[]> = {
  kitchen: ['breakfast', 'family-fridge', 'sink', 'dome'],
  diner: ['booths', 'service', 'comet', 'jukebox'],
  motel: ['key-rack', 'reception', 'service-bell', 'sunset'],
  room: ['bed', 'nightstand', 'telephone', 'bedside-lamp'],
}

// This structural check runs in Node; the canvas shim is only for wall paint.
// All geometry, camera projection, lighting and disposal are real Three objects.
// The final raster, including textures, is tested separately in WebKit.
function withPaint(test: () => void) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const ctx = new Proxy(
    {},
    {
      get() {
        return () => ({ addColorStop() {}, width: 34 })
      },
    },
  )
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ getContext: () => ctx }) },
  })
  try {
    test()
  } finally {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else Reflect.deleteProperty(globalThis, 'document')
  }
}
for (const [key, markers] of Object.entries(rooms)) {
  const id = key as LocalRoom
  test(
    'the ' + id + ' has an independently lit, walk-in set with a visible signature and a view outdoors',
    () =>
      withPaint(() => {
        const room = localRoom(id),
          scene = room.scene
        room.update(3, 14 * 60)
        scene.updateMatrixWorld(true)
        const [x, y, z, px, py, pz, fov] = room.camera
        assert.ok(fov > 24 && fov < 70)
        const camera = new T.PerspectiveCamera(fov, 1.6, 0.12, 225)
        camera.position.set(x, y, z)
        camera.lookAt(px, py, pz)
        camera.updateMatrixWorld()
        const frustum = new T.Frustum().setFromProjectionMatrix(
          new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
        const resources = new Set<T.BufferGeometry | T.Material | T.Texture>()
        let triangles = 0,
          meshes = 0
        const lights: T.Light[] = []
        scene.traverse((o) => {
          if (o instanceof T.Light) lights.push(o)
          if (!(o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Points)) return
          assert.ok(Array.from(o.matrixWorld.elements).every(Number.isFinite))
          if (o instanceof T.Mesh) {
            meshes++
            triangles += (o.geometry.getIndex()?.count ?? o.geometry.getAttribute('position').count) / 3
          }
          assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
          resources.add(o.geometry)
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            resources.add(m)
            for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v)
          }
        })
        assert.ok(meshes > 8 && meshes < 130, 'draw calls ' + meshes)
        assert.ok(triangles > 1400 && triangles < 140000, 'triangles ' + triangles)
        assert.ok(lights.length >= 3 && lights.length <= 9)
        assert.ok(lights.some((l) => l.castShadow))
        for (const marker of [...markers, 'beyond-the-window']) {
          const obj = scene.getObjectByName(marker)
          assert.ok(obj, marker)
          const b = new T.Box3().setFromObject(obj)
          assert.ok(!b.isEmpty() && frustum.intersectsBox(b), marker + ' should be on camera')
        }
        const sum = () => lights.reduce((a, v) => a + v.intensity, 0)
        const sunlight = sum()
        const initial: T.Matrix4[] = []
        scene.traverse((n) => initial.push(n.matrixWorld.clone()))
        room.update(12.35, 14 * 60)
        scene.updateMatrixWorld(true)
        let i = 0,
          changed = false
        scene.traverse((n) => {
          if (!n.matrixWorld.equals(initial[i++])) changed = true
        })
        assert.ok(changed, 'room is still missing background motion')
        const first = scene.getObjectByName('practical') as T.Light
        const dayPractical = first.intensity
        room.update(12.35, 23 * 60)
        assert.notEqual(sum(), sunlight)
        assert.ok(first.intensity > dayPractical)
        const atNight = sum()
        room.update(12.35, 23 * 60 + 1440 * 5)
        assert.equal(sum(), atNight)
        room.update(12.35, 14 * 60 + 1440)
        assert.equal(sum(), sunlight)
        const disposed = new Set<T.BufferGeometry | T.Material | T.Texture>()
        for (const item of resources) item.addEventListener('dispose', () => disposed.add(item))
        room.dispose()
        room.dispose()
        assert.equal(scene.children.length, 0)
        assert.equal(disposed.size, resources.size)
      }),
  )
}
