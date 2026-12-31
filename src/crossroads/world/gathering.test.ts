import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { crowdPlan, headcount } from './gatheringPlan.ts'
import { dist, walkable } from './path.ts'
import { place, places } from '../setting.ts'
import type { Trace } from '../changes.ts'
import { gatherModels, mountCrowd } from './gathering.ts'
import type { district } from './lens.ts'

const drivers: Trace = { site: 'motel', effect: 'gathering', note: '十二名司机端着咖啡聚在旅馆门口' }
const used = [2, 9, 5]
test('a visible gathering reflects the public note without treating room numbers as a headcount', () => {
  assert.equal(headcount(drivers.note, 7), 12)
  assert.equal(headcount('二十一名家长手持蜡烛', 7), 12)
  assert.equal(headcount('三十多个人', 7), 12)
  assert.equal(headcount('5位邻居', 7), 5)
  assert.equal(headcount('8号房的几位朋友', 7), 7)
  assert.equal(headcount('１１名司机', 7), 11)
  assert.equal(headcount('8人', 4), 8)
  assert.equal(headcount('三位记者', 4), 3)
  assert.equal(headcount('一位班长召集了 12 名司机', 7), 12)
  assert.equal(headcount('两个小时过去，三名记者守着旅馆。', 7), 3)
  assert.equal(headcount('摞了12个纸杯，六名住客看着司机。', 7), 6)
  assert.equal(headcount('十几个居民聚在诊所门口。', 7), 12)
})
test('the motel gathering has twelve different silhouettes away from the principal actors and the pool', () => {
  const people = crowdPlan([drivers], used)
  assert.equal(people.length, 12)
  assert.ok(people.every((p) => p.prop === 'cup' && !used.includes(p.look)))
  assert.equal(new Set(people.map((p) => p.tone)).size, 12)
  assert.deepEqual(people, crowdPlan([drivers], used))
  assert.ok(people.every((p) => dist(p, place('motel')) < 7))
})
test('crowds occupy walkable ground near the right landmark and leave the acting area clear', () => {
  for (const site of places) {
    for (const extra of [[], [{ site: site.id, effect: 'press' as const, note: '记者车' }]]) {
      const people = crowdPlan([...extra, { ...drivers, site: site.id }], used)
      assert.equal(people.length, 12, site.id)
      for (const [i, p] of people.entries()) {
        assert.ok(walkable(p), JSON.stringify(p))
        assert.ok(dist(p, site) > 1.91, site.id)
        assert.ok(Math.abs(p.z) > (site.id === 'mesa' ? 3.01 : 3.92))
        assert.ok(people.slice(i + 1).every((q) => dist(p, q) > 0.77))
      }
    }
  }
})
test('a closed shop, old flowers or a departed crowd do not silently summon a new cast', () => {
  assert.deepEqual(crowdPlan([], []), [])
  assert.deepEqual(crowdPlan([{ ...drivers, effect: 'shutter' }], []), [])
  assert.deepEqual(crowdPlan([{ ...drivers, effect: 'vigil', note: '门口只剩下花。' }], []), [])
  assert.deepEqual(crowdPlan([{ ...drivers, note: '人群散去，旅馆门口空无一人。' }], []), [])
  assert.deepEqual(crowdPlan([{ ...drivers, effect: 'press', note: '一辆空的采访车。' }], []), [])
  assert.deepEqual(crowdPlan([{ ...drivers, effect: 'press', note: '一辆记者车停在门外。' }], []), [])
  assert.deepEqual(
    crowdPlan([{ ...drivers, effect: 'vigil', note: '守夜的蜡烛还没灭，已经没人了。' }], []),
    [],
  )
})
test('crowds leave space for each other when a street holds several public events', () => {
  const people = crowdPlan(
    places.slice(0, 10).map((p) => ({ ...drivers, site: p.id })),
    used,
  )
  assert.equal(people.length, 120)
  assert.ok(people.every((p, i) => people.slice(i + 1).every((q) => dist(p, q) > 0.77)))
})
test('the largest named cast still leaves enough unoccupied extras for each event size', () => {
  const occupied = [1, 2, 3, 4, 5, 6, 7, 8, 10]
  for (const site of places)
    for (let n = 3; n < 13; n++) {
      const people = crowdPlan([{ ...drivers, note: n + '位司机', site: site.id }], occupied)
      assert.equal(people.length, n, site.id + ' ' + n)
      assert.ok(people.every((p) => !occupied.includes(p.look)))
    }
})
test('a gathering and news van share one crowd, with candles and microphones reserved for their events', () => {
  const press: Trace = { ...drivers, effect: 'press', note: '三名记者在门口采访。' }
  const vigil: Trace = { ...drivers, effect: 'vigil', note: '七名邻居在门口守夜。' }
  const church = crowdPlan([press, vigil], used)
  assert.equal(church.length, 7)
  assert.ok(church.every((person) => person.prop === 'candle'))
  const news = crowdPlan([press], used)
  assert.equal(news.length, 3)
  assert.ok(news.every((person) => person.prop === 'mic'))
  assert.deepEqual(crowdPlan([press, drivers], used), crowdPlan([drivers, press], used))
})
function extras() {
  const data = gunzipSync(readFileSync(new URL('./gathering.mesh', import.meta.url)))
  return gatherModels(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))
}
function stage() {
  return { scene: new T.Scene(), renderer: { shadowMap: { needsUpdate: false } } } as unknown as ReturnType<
    typeof district
  >
}
test('packed poses have complete faces, usable hand sockets and adult proportions', () => {
  const models = extras()
  for (let look = 0; look < 12; look++)
    for (const pose of [0, 1]) {
      const model = models.get(look * 2 + pose)!
      assert.equal(model.pose, pose)
      assert.ok(model.triangles.every((i) => i < model.n))
      assert.ok(model.zones.every((v) => (v & 15) <= 8))
      assert.ok(model.eye[1] > 1.34 && model.eye[1] < 1.98)
      if (pose) assert.ok(model.prop[1] > 0.75 && model.prop[1] < model.eye[1])
    }
})
test('a crowd sits in one batched mesh with full adult anatomy, not one draw call per outfit or prop', async () => {
  const world = stage()
  let frames = 0
  const rendered = mountCrowd(
    world,
    [drivers],
    used,
    486,
    () => frames++,
    async () => extras(),
  )
  await rendered.ready
  assert.equal(frames, 1)
  let calls = 0,
    triangles = 0
  world.scene.traverseVisible((o) => {
    if (o instanceof T.Mesh) {
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
    }
  })
  assert.ok(calls > 0 && calls <= 3)
  assert.ok(triangles > 17000 && triangles < 130000, String(triangles))
  assert.ok(!JSON.stringify(world.scene.toJSON()).includes(drivers.note))
  rendered.update(1.24)
  rendered.dispose()
  rendered.dispose()
  assert.equal(world.scene.children.length, 0)
})
test('an abandoned branch cannot attach late models or invalidate its replacement', async () => {
  const world = stage()
  let frames = 0
  const piece = mountCrowd(
    world,
    [drivers],
    used,
    62,
    () => frames++,
    async () => extras(),
  )
  piece.dispose()
  await piece.ready
  piece.update(30)
  assert.equal(world.scene.children.length, 0)
  assert.equal(frames, 0)
})
