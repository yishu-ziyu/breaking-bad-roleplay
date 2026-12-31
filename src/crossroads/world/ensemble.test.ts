import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { looks } from '../ensemble.ts'
import { readRig } from './rig.ts'
import { dress, perform, freeActor } from './people.ts'
import { Box3, Texture, Vector3 } from 'three'

test('every adult has a fitted outfit, weighted hands and a face rig on the actual production mesh', () => {
  for (let i = 0; i < looks.length; i++) {
    const path = new URL('./cast/' + i + '.mesh', import.meta.url)
    const raw = gunzipSync(readFileSync(path))
    const rig = readRig(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
    assert.ok(rig.joints.length >= 36)
    assert.ok(rig.groups.some((g) => g.kind === 'outfit'))
    assert.ok(rig.groups.some((g) => g.kind === 'footwear'))
    assert.ok(rig.groups.some((g) => g.kind === 'hair'))
    assert.ok(rig.groups.some((g) => g.kind === 'skin' && g.count > 10000))
    for (const g of rig.groups)
      if (g.map) {
        const map = readFileSync(new URL('./cast/' + g.map + '.webp', import.meta.url))
        assert.equal(map.toString('ascii', 8, 12), 'WEBP')
      }
    for (const f of ['blink', 'talk', 'smile', 'brow', 'frown']) assert.ok(rig.morphs[f].length > 40)
    const p = dress(i, rig, () => new Texture())
    perform(p, { time: 1.7, move: 0, stride: 0, mood: 'soft', talk: 1 })
    p.root.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(p.root, true)
    assert.ok(bounds.max.y > 1.48 && bounds.max.y < 2.14, JSON.stringify(bounds))
    assert.ok(bounds.min.y > -0.08 && bounds.min.y < 0.09, JSON.stringify(bounds))
    assert.ok(bounds.getSize(new Vector3()).x < 0.96)
    const hand = p.bones['wrist.L'].getWorldPosition(new Vector3())
    perform(p, { time: 3, move: 1, stride: 1.7, mood: 'wary', talk: 0 })
    p.root.updateMatrixWorld(true)
    assert.ok(hand.distanceTo(p.bones['wrist.L'].getWorldPosition(new Vector3())) > 0.05)
    freeActor(p)
  }
})
test('damaged buffers fail before they can enter the renderer', () => {
  assert.throws(() => readRig(new ArrayBuffer(6)))
})

function player(index = 0) {
  const raw = gunzipSync(readFileSync(new URL('./cast/' + index + '.mesh', import.meta.url)))
  return dress(
    index,
    readRig(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    () => new Texture(),
  )
}
const rest = { time: 2.4, move: 0, stride: 0, mood: 'still', talk: 0 } as const
test('Given a call, the phone reaches the ear and is put away on the following shot', () => {
  for (let i = 0; i < looks.length; i++) {
    const p = player(i)
    perform(p, { ...rest, pose: 'call', progress: 1 })
    p.root.updateMatrixWorld(true)
    const phone = p.root.getObjectByName('prop:phone')
    assert.ok(phone?.visible)
    const head = p.bones.head
    const contact = head.worldToLocal(phone.getWorldPosition(new Vector3()))
    const eye = p.bones['eye.L'].position
    assert.ok(
      Math.abs(contact.x) > 0.077 && Math.abs(contact.x) < 0.129,
      'handset must sit against the cheek',
    )
    assert.ok(contact.y < eye.y - 0.01 && contact.y > eye.y - 0.105)
    assert.ok(contact.z > eye.z - 0.064 && contact.z < eye.z + 0.034)
    perform(p, { ...rest, pose: 'listen' })
    assert.ok(!p.root.getObjectByName('prop:phone')?.visible)
    freeActor(p)
  }
})
test('Given a handover, an object follows the correct hand while an open palm asks the other person to stop', () => {
  const p = player(3)
  for (const prop of [
    'paper',
    'photo',
    'keys',
    'cash',
    'cup',
    'bag',
    'envelope',
    'box',
    'phone',
    'other',
  ] as const) {
    perform(p, { ...rest, pose: 'hold', prop })
    const held = p.root.getObjectByName('prop:' + prop)
    assert.ok(held?.visible)
    assert.ok(new Box3().setFromObject(held, true).getSize(new Vector3()).length() > 0.04)
    const start = held.getWorldPosition(new Vector3())
    perform(p, { ...rest, pose: 'offer', prop })
    const hand = p.bones['wrist.L'].getWorldPosition(new Vector3())
    const end = held.getWorldPosition(new Vector3())
    assert.ok(end.z > start.z + 0.06 && end.z > 0.32, 'a visible offer must move towards the other person')
    assert.ok(end.distanceTo(hand) < 0.235)
  }
  perform(p, { ...rest, pose: 'refuse' })
  const hand = p.bones['wrist.L'].getWorldPosition(new Vector3())
  const finger = p.bones['finger3-3.L'].getWorldPosition(new Vector3())
  assert.ok(hand.y > p.eyeY - 0.45 && finger.y > hand.y + 0.084)
  perform(p, { ...rest, pose: 'point' })
  const tip = p.bones['finger2-3.L'].getWorldPosition(new Vector3())
  assert.ok(tip.z > 0.39 && tip.z > p.bones['finger4-3.L'].getWorldPosition(new Vector3()).z + 0.02)
  freeActor(p)
})

test('the planted sole rolls without drifting while walking or running', () => {
  for (const id of [0, 1, 2, 3, 9, 10]) {
    const p = player(id),
      g = p.body.geometry
    const sole = g.groups[0]
    const ids = [...new Set(Array.from(g.index!.array).slice(sole.start, sole.start + sole.count))].filter(
      (i) => g.attributes.position.getX(i) > 0,
    )
    const shoe = new Vector3()
    for (const run of [0, 1]) {
      const stride = 1.32 + 1.08 * run
      let prev: number | undefined
      for (let i = 0; i < 26; i++) {
        const t = i / 26
        perform(p, { ...rest, move: 1, run, stride: (t + 0.25) * 2 * Math.PI })
        p.root.updateMatrixWorld(true)
        let bottom = Infinity
        for (const j of ids) bottom = Math.min(bottom, p.body.getVertexPosition(j, shoe).y)
        assert.ok(bottom > -0.009, 'sole below floor ' + JSON.stringify({ id, t, bottom, run }))
        if (t > 0.04 && t < (run ? 0.26 : 0.39)) {
          assert.ok(bottom < 0.009, 'missing ground contact ' + JSON.stringify({ id, t, bottom, run }))
          const z = p.bones['foot.L'].getWorldPosition(shoe).z + t * stride
          if (prev !== undefined) assert.ok(Math.abs(z - prev) < 0.015, 'stance foot skating')
          prev = z
        }
        if (t > 0.71 && t < 0.79) assert.ok(bottom > 0.022, 'foot fails to clear the pavement')
      }
    }
    freeActor(p)
  }
})

test('the delivery of a line includes closed consonants, vowels and quiet pauses', () => {
  const p = player()
  const values: number[] = []
  for (let i = 0; i < 120; i++) {
    perform(p, { ...rest, pose: 'speak', talk: 1, time: i / 30 })
    values.push(p.body.morphTargetInfluences![p.body.morphTargetDictionary!.talk])
  }
  assert.ok(Math.max(...values) > 1 && values.filter((v) => v < 0.09).length >= 5)
  perform(p, { ...rest, pose: 'listen', mood: 'soft' })
  assert.ok(p.body.morphTargetInfluences![p.body.morphTargetDictionary!.talk] < 0.11)
  freeActor(p)
})

test('returning to an earlier frame resets arm transforms, framing and held props exactly', () => {
  const p = player(4)
  const original = { ...rest, time: 1.47, pose: 'offer', prop: 'photo', gaze: 0.19, progress: 0.69 } as const
  perform(p, original)
  const hand = p.bones['wrist.L'].getWorldPosition(new Vector3())
  const originalFace = p.body.morphTargetInfluences!.slice()
  for (const pose of ['speak', 'hold', 'call', 'point', 'refuse', 'offer', 'leave'] as const) {
    for (let frame = 0; frame < 25; frame++)
      perform(p, { ...rest, pose, time: frame / 18, elapsed: frame / 18, talk: 0.85, progress: frame / 24 })
  }
  perform(p, original)
  assert.ok(hand.distanceTo(p.bones['wrist.L'].getWorldPosition(new Vector3())) < 0.00001)
  assert.deepEqual(p.body.morphTargetInfluences!, originalFace)
  assert.ok(!p.root.getObjectByName('prop:phone'))
  freeActor(p)
})
test('a spoken response has follow-through, and a closed expression does not cause an unsolicited gesture', () => {
  const p = player(4)
  const address = { ...rest, talk: 0.95, mood: 'soft', pose: 'speak' } as const
  perform(p, { ...address, elapsed: 0.02 })
  const before = p.bones['wrist.L'].getWorldPosition(new Vector3())
  perform(p, { ...address, elapsed: 0.92 })
  const emphasis = p.bones['wrist.L'].getWorldPosition(new Vector3())
  assert.ok(emphasis.y > before.y + 0.21 && emphasis.z > before.z + 0.07)
  perform(p, { ...address, elapsed: 3 })
  const restHand = p.bones['wrist.L'].getWorldPosition(new Vector3())
  assert.ok(restHand.y < emphasis.y - 0.16)
  perform(p, { ...rest, elapsed: 0.92, pose: 'listen' })
  assert.ok(p.bones['wrist.L'].getWorldPosition(new Vector3()).y < emphasis.y - 0.18)
  freeActor(p)
})

test('a listener relaxes their hand after the fleeting refusal but keeps an active phone at their ear', () => {
  const p = player(8)
  const hand = p.bones['wrist.L']
  perform(p, { ...rest, pose: 'refuse', elapsed: 1.28 })
  const stop = hand.getWorldPosition(new Vector3())
  perform(p, { ...rest, pose: 'refuse', elapsed: 7 })
  assert.ok(hand.getWorldPosition(new Vector3()).y < stop.y - 0.26)
  perform(p, { ...rest, pose: 'call', elapsed: 7 })
  assert.ok(hand.getWorldPosition(new Vector3()).y > p.eyeY - 0.25)
  freeActor(p)
})
test('phone arcs are continuous, including when the forearm points back towards the ear', () => {
  for (const id of [1, 3, 4, 9]) {
    const p = player(id)
    const old = new Vector3(),
      now = new Vector3()
    for (let i = 0; i <= 40; i++) {
      const t = i / 30
      perform(p, {
        ...rest,
        pose: 'call',
        mood: 'anger',
        talk: Math.min(1, Math.max(0, t * 5 - 1)),
        time: t + id * 0.427,
        elapsed: t,
        progress: t / 1.21,
        gaze: 0.17,
      })
      p.bones['wrist.L'].getWorldPosition(now)
      assert.ok(!i || now.distanceTo(old) < 0.085)
      old.copy(now)
    }
    freeActor(p)
  }
})

test('during an offer a cup stays level and keys hang down, even while the wrist rolls', () => {
  const p = player(2)
  for (const kind of ['cup', 'bag', 'keys', 'box'] as const) {
    for (const n of [0, 0.18, 0.3, 0.45, 0.68, 0.81, 1]) {
      perform(p, { ...rest, prop: kind, pose: 'offer', progress: n, elapsed: n * 1.21 })
      const prop = p.root.getObjectByName('prop:' + kind)!
      const origin = prop.localToWorld(new Vector3())
      const up = prop
        .localToWorld(new Vector3(0, 1, 0))
        .sub(origin)
        .normalize()
      assert.ok(up.y > 0.946, kind + ' cannot tip while being handed over at ' + n)
    }
  }
  freeActor(p)
})

test('punctuation controls lip closure and a question lifts the brow before the pause', () => {
  const p = player(0)
  const pose = { ...rest, pose: 'speak', talk: 1, elapsed: 0.63 } as const
  const channel = (kind: string) => p.body.morphTargetInfluences![p.body.morphTargetDictionary![kind]]
  let opening = 0
  for (let i = 0; i < 24; i++) {
    perform(p, { ...pose, time: i / 15, line: '不要……别这样。' })
    assert.ok(channel('talk') < 0.045)
    perform(p, { ...pose, time: i / 15, line: '不要再做这件事。' })
    opening = Math.max(opening, channel('talk'))
  }
  assert.ok(opening > 0.25)
  perform(p, { ...pose, line: '不要再做这件事。', elapsed: 1.22 })
  const calm = channel('brow')
  perform(p, { ...pose, line: '不要再做这件事？', elapsed: 1.22 })
  assert.ok(channel('brow') > calm + 0.08)
  freeActor(p)
})

test('eye contact uses the relative height of both actors and resets on a close shot',()=>{
  for(const n of [2,7,9]) {
    const p=player(n)
    perform(p,rest)
    const pitch=()=>p.bones.head.rotation.x+p.bones.neck01.rotation.x+p.bones['eye.L'].rotation.x
    const initial=pitch()
    perform(p,{...rest,tiltToPartner:-.21})
    assert.ok(pitch()<initial-.17)
    perform(p,{...rest,tiltToPartner:.23})
    assert.ok(pitch()>initial+.175)
    perform(p,rest)
    assert.equal(pitch(),initial)
    freeActor(p)
  }
})
