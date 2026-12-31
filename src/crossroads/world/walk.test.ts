import assert from 'node:assert/strict'
import test from 'node:test'
import { places, place } from '../setting.ts'
import { walkable, canWalk, dist } from './path.ts'
import type { Life } from '../life.ts'
import {
  streetCast,
  walker,
  standBy,
  streetLight,
  trafficSpeed,
  heading,
  steppedPath,
  foldLabels,
} from './walkMath.ts'

test('movement turns with the camera, at constant diagonal speed', () => {
  const forward = heading(0, -1, Math.PI / 2)
  assert.ok(Math.abs(forward.x + 1) < 0.001)
  assert.ok(Math.abs(forward.z) < 0.001)
  const diagonal = heading(1, 1, 0.67)
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.z) - 1) < 0.0001)
  assert.equal(heading(0, 0, -0.6), null)
})

test('a preview never moves the actual story location and obeys walls even during a slow frame', () => {
  const p = place('home'),
    q = place('clinic')
  const start = { ...p }
  const own = walker(p, p.angle)
  own.visit(q)
  assert.ok(own.remaining > 61)
  let frames = 0
  while (own.remaining > 0 && frames++ < 7500) {
    const old = { ...own.point }
    own.update(frames % 50 === 0 ? 0.17 : 1 / 46, null, false)
    assert.ok(canWalk(old, own.point))
  }
  assert.ok(dist(q, own.point) < 0.04)
  assert.equal(own.remaining, 0)
  assert.deepEqual(p, start)
  assert.equal(own.path.length, 0)
  assert.ok(!own.running)
})

test('manual input cancels an approach, releasing input stops, and a closed route never teleports', () => {
  const w = walker(place('motel'), 0)
  w.visit(place('station'))
  w.update(0.1, null, false)
  const be = { ...w.point }
  w.update(0.1, heading(1, 0, 0), false)
  assert.equal(w.remaining, 0)
  assert.ok(w.point.x > be.x)
  const end = { ...w.point }
  w.update(0.4, null, false)
  assert.deepEqual(w.point, end)
  w.visit({ x: w.point.x, z: w.point.z })
  w.update(0.1, null, false)
  assert.equal(w.remaining, 0)
  assert.equal(w.path.length, 0)
})

test('all known neighbours can gather at the actual address without spawning in walls', () => {
  for (const at of places) {
    const people = standBy(at, 8)
    assert.equal(people.length, 8)
    for (const [i, p] of people.entries()) {
      assert.ok(walkable(p))
      assert.ok(dist(at, p) > 0.7 && dist(at, p) < 3.9)
      for (const q of people.slice(0, i)) assert.ok(dist(q, p) > 0.64)
    }
  }
})

test('dusk and dawn use the local world clock, even after midnight or a week later', () => {
  assert.ok(streetLight(12 * 60).dark < 0.01)
  assert.ok(streetLight(22 * 60).dark > 0.99)
  assert.ok(streetLight(19 * 60).dark > 0 && streetLight(19 * 60).dark < 1)
  assert.ok(streetLight(6 * 60).dark > 0 && streetLight(6 * 60).dark < 1)
  assert.deepEqual(streetLight(22 * 60), streetLight(22 * 60 + 1440 * 7))
})

test('traffic yields to a person in the lane without braking for somebody on the sidewalk', () => {
  assert.equal(trafficSpeed(5, 2.7), 0)
  assert.equal(trafficSpeed(5, 50), 5)
  assert.ok(trafficSpeed(5, 5.7) > 0 && trafficSpeed(5, 5.7) < 5)
})

test('route indicators maintain their spacing around turns', () => {
  const positions = steppedPath(
    { x: 0, z: 0 },
    [
      { x: 2.2, z: 0 },
      { x: 2.2, z: 3 },
    ],
    1,
    20,
  )
  assert.equal(positions.length, 5)
  assert.ok(Math.abs(positions[2].z - 0.8) < 1e-5)
  assert.deepEqual(steppedPath({ x: 0, z: 0 }, [], 0.5, 100), [])
})

test('Every pair of stops is reachable while the avatar moves at variable frame rates', () => {
  const stopped: string[] = []
  for (const p of places)
    for (const q of places) {
      const w = walker(p, p.angle)
      w.visit(q)
      let frame = 0
      while (w.remaining > 0 && frame++ < 1000) w.update(frame % 4 === 0 ? 0.044 : 0.028, null, false)
      if (dist(w.point, q) > 0.011) stopped.push(p.id + ' → ' + q.id)
    }
  assert.deepEqual(stopped, [])
})

test('A portrait map keeps every destination reachable around the miniature', () => {
  for (const [w, h] of [
    [320, 568],
    [360, 667],
    [390, 844],
    [430, 920],
    [600, 890],
    [730, 1050],
  ]) {
    for (const shift of [0, 0.38, 0.91, 2.58]) {
      const points = places.map((p) => ({
        id: p.id,
        x: w * 0.5 + (Math.cos(shift) * p.x - Math.sin(shift) * p.z) * 3.5,
        y: h * 0.43 + (Math.sin(shift) * p.x + Math.cos(shift) * p.z) * 3,
      }))
      const boxes = foldLabels(points, w, h)
      assert.equal(boxes.length, 11)
      assert.equal(new Set(boxes.map((b) => b.id)).size, 11)
      for (const [i, b] of boxes.entries()) {
        assert.ok(b.x >= 48 && b.x <= w - 48)
        assert.ok(b.y > 84 && b.y < h - 112)
        for (const c of boxes.slice(0, i)) assert.ok(Math.abs(b.y - c.y) > 35 || Math.abs(b.x - c.x) >= 94)
      }
    }
  }
})

test('Sightseeing uses the picked look. A story only stages public props and the people who are really here.', () => {
  assert.equal(streetCast(null, 7).self.look, 7)
  assert.equal(streetCast(null, 102).self.look, 4)
  const cast = [
    { id: 'p', look: 6, name: '安', at: 'home' },
    { id: 'm', look: 9, name: '罗', at: 'home' },
    { id: 'b', look: 1, name: '芬', at: 'station' },
  ].map((who) => ({ ...who, role: '店主', status: 'active', knows: '不可见' }))
  const rehearsal = {
    lead: 'p',
    cast,
    props: [
      { owner: 'p', id: 'k', label: '钥匙', kind: 'keys' },
      { owner: 'm', id: 'missing', label: '藏在内袋', kind: 'cash', known: ['m'] },
      { owner: 'm', id: 'f', label: '明信片', kind: 'photo', known: ['m', 'p'] },
      { owner: 'b', id: 'a', label: '远方的信', kind: 'paper' },
    ],
  } as Life
  const staged = streetCast(rehearsal, 3)
  assert.equal(staged.self.look, 6)
  assert.equal(staged.self.prop, 'keys')
  assert.equal(staged.local.length, 1)
  assert.equal(staged.local[0].prop, 'photo')
  assert.equal(staged.used.has(1), true)
  assert.doesNotMatch(JSON.stringify(staged), /不可见|内袋|芬|远方|station|cash/)
})
