import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../setting.ts'
import { walkable, route, nearest, canWalk } from './path.ts'

test('all 36 travel pairs are reachable on foot, without cutting through pool or walls', () => {
  for (const p of places)
    for (const q of places) {
      assert.ok(walkable(p), p.id)
      const r = route(p, q)
      let prev = p
      for (const stop of r) {
        assert.ok(canWalk(prev, stop), p.id + '→' + q.id)
        prev = { ...p, ...stop }
      }
      assert.ok(Math.hypot(prev.x - q.x, prev.z - q.z) < 0.25, p.id + '→' + q.id)
      assert.ok(nearest(q)?.id === q.id)
    }
})
test('clicks inside buildings resolve at a door, never teleport the walker', () => {
  const p = { x: 0, z: 0 },
    block = { x: -11, z: -17 }
  assert.equal(walkable(block), false)
  const r = route(p, block)
  assert.ok(r.length)
  assert.ok(r.every(walkable))
  assert.ok(!walkable({ x: 60, z: 20 }))
})
