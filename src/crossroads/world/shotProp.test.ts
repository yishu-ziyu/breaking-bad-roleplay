import test from 'node:test'
import assert from 'node:assert/strict'
import { through } from '../life.ts'
import type { Actor, Life, Prop, Shot } from '../life.ts'
import { shotProp } from './shotProp.ts'

const key: Prop = { id: 'key', owner: 'a', kind: 'keys', label: '旧屋钥匙' }
const envelope: Prop = { id: 'wage', owner: 'a', kind: 'envelope', label: '工资信封' }
const cup: Prop = { id: 'mug', owner: 'a', kind: 'cup', label: '咖啡杯' }
const player = (id: string, name: string): Actor => ({
  id,
  name,
  role: '同事',
  look: 0,
  at: 'diner',
  status: 'active',
  want: '',
  blind: '',
  voice: '',
  knows: '',
  plan: '',
  memory: [],
})
const take = (move: string, extra: Partial<Shot> = {}): Shot => ({
  who: 'a',
  move,
  line: '',
  mood: 'still',
  remote: false,
  ...extra,
})
function visible(shots: Shot[], props: Prop[] = [key, envelope, cup], lead = 'p') {
  const life: Life = {
    seed: '',
    title: '',
    date: '2009-01-01',
    minute: 10,
    turn: 2,
    ended: false,
    weather: '',
    past: [],
    props,
    lead,
    cast: [player('p', '乔'), player('a', '露丝'), player('b', '玛丽')],
    scene: { place: '餐厅', change: '', options: [], shots },
  }
  return through(life)
}
const before = visible([take('露丝站在柜台前。')])
const sent = [key, cup, { ...envelope, owner: 'p' }]
test('the actor handles the named envelope, not the first key or a nearby cup, and puts it down afterwards', () => {
  const view = visible(
    [take('露丝把工资信封垫在杯底。'), take('露丝看了看窗外。', { line: '钥匙留给你。' })],
    sent,
  )
  const input = JSON.stringify([view, before])
  assert.deepEqual(shotProp(view, 0, before), { pose: 'offer', prop: 'envelope' })
  assert.deepEqual(shotProp(view, 1, before), { pose: 'speak' })
  assert.deepEqual(shotProp(visible([take('她把信封垫在杯底。')]), 0), { pose: 'hold', prop: 'envelope' })
  assert.equal(input, JSON.stringify([view, before]))
})
test('a cut needs an on-screen gesture. A quoted command, visible furniture or another person is insufficient', () => {
  for (const text of [
    '她看向桌上的信封。',
    '露丝说“把钥匙递过来”。',
    '露丝盯着你手里的咖啡杯。',
    '玛丽拿起旧屋钥匙，露丝看着她。',
    '露丝请你把工资信封给她。',
  ]) {
    assert.equal(shotProp(visible([take(text)]), 0).prop, undefined, text)
  }
  assert.equal(shotProp(visible([take('她指向桌上的钥匙。')]), 0).pose, 'point')
  assert.equal(shotProp(visible([take('她把信封塞进大衣内袋。')]), 0).prop, undefined)
  assert.deepEqual(shotProp(visible([take('空桌上只有一只杯子。', { who: '' })]), 0), { pose: 'listen' })
  assert.deepEqual(shotProp(visible([take('我本来要把信封递给他。', { who: 'p' })]), 0), { pose: 'listen' })
})
test('show the contact that is being acted out, not a refusal as an acceptance', () => {
  for (const text of [
    '她没接你递来的信封。',
    '她摆手拒收那把钥匙。',
    '露丝把手缩回去，没碰你递过来的工资信封。',
    '她没把信封递出去。',
  ]) {
    assert.deepEqual(shotProp(visible([take(text)]), 0), { pose: 'refuse' }, text)
  }
  assert.deepEqual(shotProp(visible([take('她接过你递来的旧屋钥匙。')]), 0), { pose: 'hold', prop: 'keys' })
  assert.deepEqual(shotProp(visible([take('没接你递来的信封，露丝反倒端起咖啡杯。')]), 0), {
    pose: 'hold',
    prop: 'cup',
  })
  assert.deepEqual(shotProp(visible([take('她把信封推回你面前。')], sent), 0, before), {
    pose: 'offer',
    prop: 'envelope',
  })
  assert.deepEqual(shotProp(visible([take('露丝从信封里抽出一张照片。')]), 0), { pose: 'hold', prop: 'photo' })
  assert.deepEqual(shotProp(visible([take('她把收据翻到背面。')]), 0), { pose: 'hold', prop: 'paper' })
})
test('a pronoun can follow one visible transfer or a preceding insert, never an unseen or future object', () => {
  const hand = take('她把那件东西递给你。')
  assert.deepEqual(shotProp(visible([hand], sent), 0, before), { pose: 'offer', prop: 'envelope' })
  assert.deepEqual(shotProp(visible([take('她举起旧屋钥匙。'), hand]), 1), { pose: 'offer', prop: 'keys' })
  assert.equal(shotProp(visible([hand, take('她拿出工资信封。')]), 0).prop, undefined)
  assert.equal(shotProp(visible([take('她握住咖啡杯。', { who: 'b' }), hand]), 1).prop, undefined)
  assert.equal(shotProp(visible([hand], sent, 'b'), 0, before).prop, undefined)
  assert.equal(shotProp(visible([hand], [{ ...key, owner: 'p' }, ...sent.slice(1)]), 0, before).prop, undefined)
  const priv = visible([hand], [key, { ...envelope, known: ['a'] }])
  assert.equal(shotProp(visible([hand], sent), 0, priv).prop, undefined)
  assert.equal(
    shotProp(visible([hand], [key, { ...envelope, owner: 'b', known: ['b'] }]), 0, before).prop,
    undefined,
  )
})
test('calls, requests and gestures awaiting a reply do not borrow the last speaker’s possessions', () => {
  const view = visible([take('露丝还捏着钥匙。', { remote: true })], sent)
  const phone = { pose: 'call', prop: 'phone' }
  assert.deepEqual(shotProp(view, 0), phone)
  assert.deepEqual(shotProp(visible([take('她举起听筒。')]), 0), phone)
  assert.deepEqual(shotProp(view, 0, null, { kind: 'call', text: '到家了吗？', to: 'b' }), phone)
  assert.deepEqual(
    shotProp(view, 0, null, {
      kind: 'aside',
      to: 'a',
      item: 'wage',
      text: '我避开旁人，悄悄把工资信封递给露丝。',
    }),
    { pose: 'offer', prop: 'envelope' },
  )
  assert.equal(
    shotProp(view, 0, null, { kind: 'act', item: 'key', text: '我请露丝把旧屋钥匙交给我。' }).prop,
    undefined,
  )
  assert.equal(shotProp(view, 0, null, { kind: 'act', text: '我就问一句，你吃饭了吗？' }).prop, undefined)
  assert.equal(shotProp(view, 0, null, { kind: 'wait', text: '等她十分钟' }).prop, undefined)
})

test('multi-part gestures keep the object being moved rather than the surface or container', () => {
  for (const [move, kind] of [
    ['露丝端着两杯咖啡出来，把工资信封垫在没加糖的那杯底下。', 'envelope'],
    ['露丝把你刚才递来的信封推回去。', 'envelope'],
    ['露丝把旧屋钥匙放到工资信封上。', 'keys'],
    ['她抽出一张纸，递给你。', 'paper'],
    ['她把一张写着十一人的纸按在柜台上，电话开着免提。', 'paper'],
    ['她把钱从纸袋里抽出来。', 'cash'],
    ['她掏出装钱的信封。', 'envelope'],
    ['她把夹在衣领上的小盒子摘下来，举起给你看。', 'box'],
  ] as const)
    assert.equal(shotProp(visible([take(move)]), 0).prop, kind, move)
  for (const move of [
    '她把翻过去的口播纸塞进废纸箱。',
    '她摇摇头，没碰那张照片。',
    '她把钥匙塞回了提包。',
    '她拿起信封，又放下了。',
    '她把信封放回原来的杯子底下。',
  ]) {
    assert.equal(shotProp(visible([take(move)]), 0).prop, undefined, move)
  }
})
test('a named phone in reach is not necessarily a call in progress', () => {
  assert.deepEqual(shotProp(visible([take('她拿起电话接听。')]), 0), { pose: 'call', prop: 'phone' })
  assert.deepEqual(shotProp(visible([take('她一手拿着手机看时间。')]), 0), { pose: 'hold', prop: 'phone' })
  assert.equal(shotProp(visible([take('她把手机递给你。')]), 0).pose, 'offer')
  assert.equal(shotProp(visible([take('电话响了三遍，她没有接电话。')]), 0).prop, undefined)
  assert.equal(shotProp(visible([take('她把电话放回去。')]), 0).prop, undefined)
})

test('small physical details still read on later shots without inventing inventory', () => {
  for (const [move, kind] of [
    ['露丝把自己的咖啡杯从那把椅子旁边挪开。', 'cup'],
    ['露丝翻过一张空白登记卡，在背面写下四百二。', 'paper'],
    ['两周后，韦德在车场把工资信封搁到车子的踏板上。', 'envelope'],
    ['她把钱摊在晨报上。', 'cash'],
    ['他在前台摆下两杯咖啡，把椅子拉到妈妈那边。', 'cup'],
  ] as const)
    assert.equal(shotProp(visible([take(move)]), 0).prop, kind, move)
  assert.deepEqual(shotProp(visible([take('电话贴到耳边，另一只手捏着车钥匙。')]), 0), {
    pose: 'call',
    prop: 'phone',
  })
  assert.deepEqual(shotProp(visible([take('露丝举起听筒，又把电话放回原位。')]), 0), { pose: 'speak' })
})

test('other people’s modifiers, negated releases, storage and phone calls stay accurate', () => {
  for (const move of [
    '她看着你递来的信封。',
    '她盯着你手里拿着的咖啡杯。',
    '她扫了一眼玛丽递过来的钥匙。',
    '她把信封塞进公文包。',
    '她把钥匙放进口袋。',
    '她把信封揣回兜里。',
    '她把那张照片收进抽屉。',
    '她把钥匙塞了回去。',
  ]) {
    assert.equal(shotProp(visible([take(move)]), 0).prop, undefined, move)
  }
  for (const move of [
    '她没去接过你递来的信封。',
    '她没有伸手去拿那张照片。',
    '她拒绝去接过旧屋钥匙。',
    '她没再拿过那把钥匙。',
    '她推开你递来的信封。',
    '她挡开你递过来的钥匙。',
  ]) {
    assert.deepEqual(shotProp(visible([take(move)]), 0), { pose: 'refuse' }, move)
  }
  assert.deepEqual(shotProp(visible([take('她端起咖啡杯，却没有放下杯子。')]), 0), {
    pose: 'hold',
    prop: 'cup',
  })
  assert.deepEqual(shotProp(visible([take('露丝举起听筒，听完摇了摇头。')]), 0), {
    pose: 'call',
    prop: 'phone',
  })
  assert.deepEqual(shotProp(visible([take('她接起电话，一直没挂断。')]), 0), {
    pose: 'call',
    prop: 'phone',
  })
  assert.deepEqual(shotProp(visible([take('她接起手机。')]), 0), { pose: 'call', prop: 'phone' })
  assert.deepEqual(shotProp(visible([take('她拨通了银行的电话。')]), 0), { pose: 'call', prop: 'phone' })
  assert.deepEqual(shotProp(visible([take('她把电话贴在耳边。')]), 0), { pose: 'call', prop: 'phone' })
  const received = visible(
    [take('她接过你递来的那件东西。')],
    [key, cup, { ...envelope, owner: 'a' }],
  )
  const hadByPlayer = visible([take('露丝站在柜台前。')], [key, cup, { ...envelope, owner: 'p' }])
  assert.deepEqual(shotProp(received, 0, hadByPlayer), { pose: 'hold', prop: 'envelope' })
  // A previous phone call must not leak a phone into a subsequent transfer shot.
  assert.deepEqual(
    shotProp(visible([take('她接起电话。', { mood: 'phone' }), take('她把那件东西递给你。')], sent), 1, before),
    { pose: 'offer', prop: 'envelope' },
  )
  // An empty shot after holding a prop never borrows the previous actor's prop,
  // and opening a door is not misread as a refusal.
  assert.deepEqual(
    shotProp(visible([take('她举起旧屋钥匙。'), take('门外刮过一阵风。', { who: '' })]), 1),
    { pose: 'listen' },
  )
  assert.deepEqual(shotProp(visible([take('她把直播间的门推开一条缝。')]), 0), { pose: 'speak' })
})
