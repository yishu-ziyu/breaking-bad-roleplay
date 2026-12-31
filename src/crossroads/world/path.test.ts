import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../setting.ts'
import { walkable, route, nearest, canWalk, obstacle } from './path.ts'

test('all travel pairs are reachable on foot, without cutting through pool or walls', () => {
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

test('Each outer address has its own pickable building and an open front entrance', () => {
  const outer: [string, number, number][] = [
    ['home', -11.75, -38.2],
    ['school', 11.75, -38.2],
    ['clinic', 11.75, 38.2],
    ['civic', -11.75, 38.2],
    ['mesa', 43.5, -10],
  ]
  for (const [id, x, z] of outer) {
    assert.equal(obstacle({ x, z })?.[4], id)
    const p = places.find((q) => q.id === id)!
    assert.equal(walkable(p), true)
    assert.ok(walkable({ x: p.x + 0.5, z: p.z }))
  }
})
test('People approaching the outlying stops do not walk through buses, columns or billboards', () => {
  for (const [x, z] of [
    [22.8, -31.8],
    [-15.34, 21.78],
    [11.4, -22.02],
    [14.7, 31.5],
    [41.5, -7.9],
  ]) {
    assert.equal(walkable({ x, z }), false, JSON.stringify([x, z]))
  }
})
