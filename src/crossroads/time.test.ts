import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, branch, forkAt, trail, compareFrom, tips, transfers, type Book } from './time.ts'
import type { Life } from './life.ts'

function choices() {
  const life = { seed: '虚构', title: '只能来一次' } as Life
  let b = begin(life, 'start', '')
  for (const [from, to] of [
    ['start', 'a'],
    ['start', 'b'],
    ['a', 'a1'],
    ['a', 'a2'],
    ['b', 'b1'],
    ['start', 'c'],
  ]) {
    b = branch(forkAt(b, from), life, to, { kind: 'act', text: to }, '')
  }
  return b
}

test('the timeline groups the consequences of each choice even when the player has revisited three different paths', () => {
  const b = choices()
  const drawn = trail(b)
  assert.deepEqual(
    drawn.map((x) => x.step.id),
    ['start', 'a', 'a1', 'a2', 'b', 'b1', 'c'],
  )
  assert.deepEqual(
    drawn.map((x) => x.choices),
    [3, 2, 0, 0, 1, 0, 0],
  )
  assert.equal(drawn[4].column, 1)
  assert.equal(drawn[6].column, 0)
  assert.equal(drawn[3].parentRow, 1)
  assert.deepEqual(
    b.nodes.map((x) => x.id),
    ['start', 'a', 'b', 'a1', 'a2', 'b1', 'c'],
  )
})
test('comparison starts at the closest shared decision, follows a selected future, and can compare old forks', () => {
  const b = choices()
  const compare = (id: string, book: Book = b) => compareFrom(book, id)
  assert.deepEqual(compare('a2'), ['a2', 'a1'])
  assert.deepEqual(compare('a'), ['a2', 'a1'])
  assert.deepEqual(compare('c'), ['c', 'b1'])
  assert.deepEqual(compare('start', forkAt(b, 'b1')), ['b1', 'c'])
  assert.deepEqual(compare('start', { ...b, cursor: 'a', nodes: b.nodes.slice(0, 2) }), null)
  assert.equal(tips(b).length, 4)
})
test('a deep set of alternate lives stays inside a compact track and keeps every moment reachable', () => {
  const w = { seed: '起点' } as Life
  let b = begin(w, 's', '')
  const action = { kind: 'wait', text: '等候' } as const
  for (let i = 0; i < 290; i++) {
    const base = b.cursor
    b = branch(b, w, 'b' + i, action, '')
    b = forkAt(branch(forkAt(b, base), w, 'r' + i, action, ''), 'b' + i)
  }
  const path = trail(b)
  assert.equal(path.length, 581)
  assert.ok(path.every((m) => m.column >= 0 && m.column <= 3))
  assert.deepEqual(compareFrom(b, b.cursor), ['b289', 'r289'])
})

test('an object transfer only appears in history if that player saw both ends of it', () => {
  const w = {
    lead: 'p',
    cast: [
      { id: 'p', name: '阿兰', at: 'diner', status: 'active' },
      { id: 'm', name: '梅', at: 'diner', status: 'active' },
      { id: 's', name: '路人', at: 'school', status: 'active' },
    ],
    props: [{ id: 'x', label: '花园钥匙', owner: 'm', kind: 'keys' }],
  } as Life
  const after = (recipient: string): Life => ({ ...w, props: [{ ...w.props[0], owner: recipient }] })
  const first = begin(w, 'start', '')
  const give = (recipient: string) =>
    branch(first, after(recipient), 'then', { kind: 'act', text: '伸手' }, '')
  assert.deepEqual(transfers(give('p'), give('p').nodes[1]), ['花园钥匙 · 梅 → 阿兰'])
  assert.deepEqual(transfers(give('diner'), give('diner').nodes[1]), ['花园钥匙 · 梅 → 流星餐厅'])
  assert.deepEqual(transfers(give('s'), give('s').nodes[1]), [])
  assert.deepEqual(transfers(give('p'), give('p').nodes[0]), [])
  const hidden = give('diner')
  hidden.nodes[1].life.props[0].known = ['m']
  assert.deepEqual(transfers(hidden, hidden.nodes[1]), [])
})

test('join inventory survives archive round trips without licensing changes to existing items or owners', async () => {
  const { createLife, live, through } = await import('./life.ts')
  const { restore, current } = await import('./time.ts')
  const a = {
    at: 'motel',
    want: '离开',
    voice: '短句',
    knows: '我在这里值班。',
    plan: '送人去车站。',
    blind: '怕独处',
  }
  const w = createLife(
    { kind: 'open', text: '我是值夜班的服务员。' },
    {
      title: '夜班车',
      date: '2009-02-03',
      clock: '18:00',
      weather: '旅馆刚开张。',
      cast: [
        { ...a, id: 'p', name: '多米', role: '服务员', look: 1 },
        { ...a, id: 'b', name: '玛丽', role: '司机', look: 6 },
      ],
      props: [{ id: 'key', owner: 'p', label: '房门钥匙', kind: 'keys' }],
      shots: [{ who: 'b', line: '出发吗？' }],
      place: '旅馆前厅',
      change: '司机来了。',
    },
  )
  const d = { kind: 'join', text: '我叫露西亚，手里攥着一张当铺的收据。' } as const
  const model = {
    cast: [{ ...a, id: 't', name: '露西亚', role: '旅客', look: 2 }],
    place: '旅馆前厅',
    change: '刚到前厅。',
    shots: [{ who: 'b', line: '你也来坐车？' }],
  }
  const older = begin(w, 'one', '')
  const item = { owner: 't', kind: 'paper', label: '当铺的收据', source: '手里攥着一张当铺的收据' }
  const joined = live(w, d, { ...model, props: [item] })
  const book = branch(older, joined, 'two', d, '')
  const encode = (life: Life) =>
    JSON.stringify({ ...book, nodes: [book.nodes[0], { ...book.nodes[1], life }] })
  assert.equal(current(restore(encode(joined))).props.length, 2)
  assert.deepEqual(
    through(current(restore(encode(joined)))).props.map((p) => p.label),
    [item.label],
  )
  const added = joined.props[1]
  for (const counterfeit of [
    { ...added, label: '不属于新人的机票' },
    { ...added, id: 'key' },
    { ...added, id: 'old' },
    { ...added, owner: 'p' },
    { ...added, known: ['t', 'p'] },
    { ...added, known: undefined },
  ])
    assert.throws(() => restore(encode({ ...joined, props: [w.props[0], counterfeit] })))
  assert.throws(() => restore(encode({ ...joined, props: [{ ...w.props[0], owner: 't' }, added] })))
  assert.throws(() => restore(encode({ ...joined, props: [added] })))
  const noItems = live(w, d, model)
  assert.deepEqual(current(restore(encode(noItems))).props, w.props)
})

test('legacy private audiences follow the parent branch, not another future at the same turn', async () => {
  const { createLife, live, inhabit, actor } = await import('./life.ts')
  const { promptFor } = await import('./writer.ts')
  const { restore } = await import('./time.ts')
  const base = {
    at: 'motel',
    want: '留宿一晚',
    voice: '语速慢',
    knows: '同一条街',
    plan: '开夜车',
    blind: '困了',
  }
  const w = createLife(
    { kind: 'open', text: '我今天来替班。' },
    {
      title: '前台的夜班',
      date: '2009-06-15',
      clock: '20:00',
      weather: '旅馆今夜客满。',
      cast: [
        { ...base, id: 'p', name: '索菲', role: '前台', look: 0 },
        { ...base, id: 'a', name: '卡洛', role: '司机', look: 1 },
        { ...base, id: 'b', name: '罗莎', role: '旅客', look: 2 },
      ],
      props: [{ id: 'q', label: '纸条', owner: 'p', kind: 'paper' }],
      place: '旅馆',
      shots: [{ who: 'b', line: '还有房间吗？' }],
      change: '前台来了两位客人。',
    },
  )
  const root = begin(w, 'root', 'model')
  const d = { kind: 'aside', to: 'a', text: '暗号是白鹭，别让旁人知道。' } as const
  const next = live(w, d, {
    minutes: 1,
    place: '柜台',
    shots: [{ who: 'a', line: '白鹭，我记下了。' }],
    change: '卡洛知道暗号白鹭。',
    edits: [{ id: 'a', learned: '暗号白鹭。', plan: '去桥头等白鹭的口信。', want: '用白鹭的口信找到母亲。' }],
    keep: '卡洛用白鹭作暗号。',
    props: [{ id: 'q', from: 'p', owner: 'a' }],
  })
  const go = { kind: 'wait', text: '让他们聊一会儿。' } as const
  const quiet = {
    minutes: 1,
    place: '柜台',
    shots: [{ who: 'b', line: '房钱普通班收。' }],
    change: '房费已付。',
  }
  const mo = branch(root, next, 'a', d, 'model')
  const alt = branch(mo, inhabit(next, 'a'), 'sw', { kind: 'switch', to: 'a', text: '改演卡洛' }, '')
  const distant = branch(alt, live(currentLife(alt), go, quiet), 'later', go, 'model')
  function currentLife(x: Book) {
    return x.nodes.at(-1)!.life
  }
  const complete = branch(
    forkAt(distant, 'root'),
    live(w, go, { ...quiet, keep: '所有人都知道了每晚的房钱。' }),
    'public',
    go,
    'model',
  )
  assert.deepEqual(restore(JSON.stringify(complete)), complete)
  const old = structuredClone(complete)
  for (const { life } of old.nodes) {
    delete life.scene.privateFor
    for (const note of life.echo || []) delete note.confidential
    for (const c of life.cast) {
      delete c.heard
      delete c.planFor
      delete c.wantFor
    }
  }
  const data = JSON.stringify(old)
  const restored = restore(data)
  const written = (b: Book) =>
    b.nodes.map(({ decision, life }) => ({
      decision,
      shots: life.scene.shots,
      change: life.scene.change,
      echo: life.echo?.map((e) => e.text),
      cast: life.cast.map((c) => [c.name, c.memory, c.want, c.plan]),
      past: life.past,
      props: life.props,
    }))
  assert.deepEqual(written(restored), written(old))
  assert.equal(JSON.stringify(old), data)
  assert.deepEqual(restore(JSON.stringify(restored)), restored)
  assert.deepEqual(restored.nodes[1].life.scene.privateFor, ['p', 'a'])
  for (const node of restored.nodes.slice(1, 4)) {
    const cmd = { kind: 'aside', to: 'b', text: '请问房价。' } as const
    const ctx = promptFor(node.life, cmd)[1].content
    assert.ok(!ctx.includes('白鹭'), node.id)
    assert.ok(!ctx.includes('纸条'), node.id)
    assert.equal(node.life.echo?.[0].confidential, true)
    assert.ok(actor(node.life, 'a').memory.some((text) => text.includes('白鹭')))
  }
  assert.ok(
    promptFor(restored.nodes[1].life, { kind: 'aside', to: 'a', text: '暗号呢？' })[1].content.includes(
      '白鹭',
    ),
  )
  assert.ok(!restored.nodes[4].life.echo?.[0].confidential)
  assert.equal(restored.nodes[4].life.scene.privateFor, undefined)
  const missed = { kind: 'call', to: 'a', text: '有空帮我喂猫。' } as const
  const unanswered = live(w, missed, {
    minutes: 2,
    place: '旅馆',
    change: '没人接电话。',
    delivered: false,
    shots: [{ who: '', move: '电话无人接听。' }],
  })
  delete unanswered.scene.privateFor
  delete actor(unanswered).heard
  const back = restore(JSON.stringify(branch(root, unanswered, 'no', missed, 'model'))).nodes.at(-1)!.life
  assert.deepEqual(back.scene.privateFor, ['p'])
  assert.ok(!promptFor(back, { kind: 'aside', to: 'a', text: '还睡吗？' })[1].content.includes('喂猫'))
  // A legacy switch right off the root also recovers its single-viewer audience and round-trips cleanly.
  const bareSwitch = branch(root, inhabit(w, 'a'), 'sw0', { kind: 'switch', to: 'a', text: '改演卡洛' }, '')
  const legacySwitch = structuredClone(bareSwitch)
  delete legacySwitch.nodes[1].life.scene.privateFor
  const restoredSwitch = restore(JSON.stringify(legacySwitch))
  assert.deepEqual(restoredSwitch.nodes[1].life.scene.privateFor, ['a'])
  assert.deepEqual(restore(JSON.stringify(restoredSwitch)), restoredSwitch)
})
