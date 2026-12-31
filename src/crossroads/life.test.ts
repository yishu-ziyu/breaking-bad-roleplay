import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLife, live, through, inhabit, validateLife, actor } from './life.ts'
import { promptFor } from './writer.ts'
import { branch, begin, forkAt, lineage, restore, current } from './time.ts'
import { looks } from './ensemble.ts'

const idea = { kind: 'open', text: '我是流动电影院的放映员，攒了七年才买到一台胶片机。' } as const
const sample = {
  title: '加场',
  date: '2009-01-06',
  clock: '18:45',
  weather: '学校本周停了晚自习。',
  cast: [
    {
      id: 'p',
      name: '任越',
      role: '放映员',
      look: 3,
      at: 'diner',
      want: '放完最后一场',
      blind: '开口借钱比破产难',
      voice: '一着急就说起胶片',
      knows: '下个月要交租',
      plan: '问问餐厅能不能挂幕布',
    },
    {
      id: 'a',
      name: '罗瑞',
      role: '妹妹',
      look: 0,
      at: 'diner',
      want: '留住放映车',
      blind: '想让哥哥承认他需要我',
      voice: '只报数不求情',
      knows: '我把车卖给了校董',
      plan: '赶在他签约前叫停',
    },
    {
      id: 'b',
      name: '宝拉',
      role: '领班',
      look: 2,
      at: 'wash',
      want: '加薪',
      blind: '害怕升职',
      voice: '半句话一停',
      knows: '明天交班',
      plan: '下班去餐厅',
    },
  ],
  props: [{ id: 'x', label: '末场的电影票', owner: 'a', kind: 'paper' }],
  place: '餐厅门口',
  shots: [{ who: 'a', move: '她把电影票递到你鼻子底下。', line: '你看背面。', mood: 'wary' }],
  change: '罗瑞带来最后一张票。',
  options: ['把票翻过来', '请她先吃饭'],
}
const birth = () => createLife(idea, sample)
const reply = {
  minutes: 4,
  place: '餐厅门口',
  change: '罗瑞把票塞进我手里。',
  shots: [{ who: 'a', line: '背后写的是你生日。', move: '她松了手。', mood: 'soft' }],
  edits: [
    { id: 'a', plan: '陪哥哥留下' },
    { id: 'b', at: 'station', learned: '同事辞职', plan: '去找帮工' },
  ],
  props: [{ id: 'x', owner: 'p', from: 'a' }],
  options: ['打给买家', '撕票'],
}
const move = { kind: 'aside', to: 'a', text: '俯到她耳边说，椅子底下有只蓝鸟。' } as const
test('custom identities are not mapped to classes. A concrete change is visible but the hidden plan is not', () => {
  const life = birth()
  assert.equal(life.seed, idea.text)
  assert.equal(life.minute, 18 * 60 + 45)
  assert.equal(through(life).self.name, '任越')
  assert.ok(!JSON.stringify(through(life)).includes('校董'))
  assert.equal(through(life).near[0].id, 'a')
  assert.equal(through(life).contacts.find((v) => v.id === 'b')?.at, undefined)
  assert.ok(looks.length >= 8)
  assert.ok(promptFor(null, idea)[1].content.includes(idea.text))
  assert.equal(actor(createLife({ ...idea, look: 7 }, sample)).look, 7)
})
test('wording is preserved. Off-screen decisions and private information stay with their owners', () => {
  const life = birth()
  const other = live(life, move, reply)
  assert.equal(other.minute, life.minute + 4)
  assert.equal(life.props[0].owner, 'a')
  assert.equal(other.props[0].owner, 'p')
  assert.equal(other.cast.find((x) => x.id === 'b')?.at, 'station')
  assert.ok(JSON.stringify(through(inhabit(other, 'a'))).includes('蓝鸟'))
  assert.ok(!JSON.stringify(through(inhabit(other, 'b'))).includes('蓝鸟'))
  assert.ok(JSON.stringify(through(inhabit(other, 'b'))).includes('同事辞职'))
  assert.ok(!JSON.stringify(through(other)).includes('同事辞职'))
  assert.equal(actor(other).id, 'p')
  assert.equal(actor(inhabit(other, 'b')).id, 'b')
  assert.equal(inhabit(other, 'a').minute, other.minute)
  assert.equal(actor(inhabit(other, 'b')).at, 'station')
  assert.ok(promptFor(life, move)[1].content.includes(move.text))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(other))), other)
})
test('the same intervention spoken to two people cannot become global memory', () => {
  const self = birth()
  const call = { kind: 'call', to: 'b', text: '明天早上七点，换咖啡机。' } as const
  const v = live(self, call, {
    ...reply,
    edits: [],
    props: [],
    shots: [{ who: 'b', line: '八点。', move: '电话里一阵零钱响。' }],
  })
  assert.ok(JSON.stringify(through(inhabit(v, 'b'))).includes(call.text))
  assert.ok(!JSON.stringify(through(inhabit(v, 'a'))).includes(call.text))
  assert.throws(() => live(self, { ...call, to: 'n' }, reply))
  assert.throws(() => live(self, { ...move, to: 'b' }, reply))
  assert.throws(() => live(self, move, { ...reply, shots: [{ who: 'b', line: '我不在场。' }] }))
})
test('invalid moves and broken model replies never mutate the last playable moment', () => {
  const w = birth(),
    wire = JSON.stringify(w)
  assert.throws(() => createLife(idea, { ...sample, cast: [sample.cast[0], sample.cast[0]] }))
  assert.throws(() => createLife(idea, { ...sample, shots: [] }))
  assert.throws(() => live(w, move, { ...reply, props: [{ id: 'x', owner: 'p', from: 'b' }] }))
  assert.throws(() => live(w, move, { ...reply, edits: [{ id: 'n', at: 'wash' }] }))
  assert.throws(() => live(w, move, { ...reply, minutes: -1 }))
  assert.throws(() => live(w, move, undefined))
  assert.throws(() => live(w, move, { ...reply, change: sample.change, shots: sample.shots }))
  assert.throws(() => inhabit(w, 'n'))
  assert.equal(wire, JSON.stringify(w))
})
test('divergent choices and taking another role create parallel lives, never overwriting another future', () => {
  const w = birth()
  const first = begin(w, 'A', 'model')
  const a = branch(first, live(w, move, reply), 'B', move, 'model')
  const rewind = forkAt(a, 'A')
  const b = branch(rewind, inhabit(w, 'a'), 'C', { kind: 'switch', text: '改演罗瑞', to: 'a' }, '')
  assert.equal(actor(current(b)).id, 'a')
  assert.equal(current(forkAt(b, 'B')).props[0].owner, 'p')
  assert.equal(current(b).props[0].owner, 'a')
  assert.deepEqual(
    lineage(b).map((n) => n.id),
    ['A', 'C'],
  )
  assert.deepEqual(restore(JSON.stringify(b)), b)
  assert.throws(() => forkAt(b, 'missing'))
  assert.throws(() => restore(JSON.stringify({ ...b, nodes: [...b.nodes, b.nodes[1]] })))
  assert.throws(() =>
    restore(JSON.stringify({ ...b, nodes: [b.nodes[0], { ...b.nodes[1], parent: 'C' }, b.nodes[2]] })),
  )
  assert.throws(() => restore(JSON.stringify({ version: 1, nodes: [] })))
})
test('the clock keeps going beyond one evening. Only a requested coda ends a branch', () => {
  let w = birth()
  for (let i = 0; i < 60; i++) {
    w = live(
      w,
      { kind: 'wait', text: '在这里等到明天' },
      {
        ...reply,
        minutes: 1440,
        change: '第' + i + '次约好了晨场。',
        shots: [{ who: 'a', line: '第' + i + '天，还是老座位？' }],
        props: [],
        edits: [],
      },
    )
    assert.ok(!w.ended)
  }
  assert.ok(w.minute > 80000)
  assert.ok(new TextEncoder().encode(promptFor(w, move)[1].content).length < 22500)
  const later = live(
    w,
    { kind: 'later', text: '看看后来' },
    { ...reply, minutes: 6000, props: [], edits: [] },
  )
  assert.ok(later.ended)
  assert.throws(() => live(later, move, reply))
})

test('a model that echoes a numbered appearance can be decoded without accepting invalid indices', () => {
  const cast = structuredClone(sample.cast) as Array<Record<string, unknown>>
  cast[0].look = '3男，二十来岁，深色短发，浅色短袖'
  assert.equal(actor(createLife(idea, { ...sample, cast })).look, 3)
  cast[0].look = '999男'
  assert.throws(() => createLife(idea, { ...sample, cast }))
})

test('shifting role never gives a model permission to add dialogue on the player’s behalf', () => {
  const w = inhabit(birth(), 'a')
  const action = { kind: 'act', text: '朝售票处指了指' } as const
  const cuts = [
    { who: 'a', move: '她指向售票处', line: '我现在就背叛你。' },
    { who: 'p', line: '你自己去。' },
  ]
  const response = { ...reply, shots: cuts, edits: [], props: [] }
  const after = live(w, action, response)
  assert.equal(after.scene.shots.length, 1)
  assert.equal(after.scene.shots[0].who, 'p')
  assert.ok(!JSON.stringify(after).includes('我现在就背叛你'))
  assert.throws(() => live(w, action, { ...response, shots: cuts.slice(0, 1) }))
})

test('a missed call gives the intended recipient no memory of what the caller would have said', () => {
  const w = birth()
  const failed = { kind: 'call', to: 'b', text: '明天我把摄影机送给蓝鸟合唱团，别让妹妹知道。' } as const
  const noAnswer = live(w, failed, {
    place: '餐厅门口',
    minutes: 1,
    delivered: false,
    change: '电话一直无人接听。',
    shots: [{ who: '', move: '响过七声，忙音取代了回铃。' }],
    options: ['改发一条短信', '向妹妹坦白'],
  })
  assert.ok(!JSON.stringify(through(inhabit(noAnswer, 'b'))).includes('合唱团'))
  assert.ok(!JSON.stringify(through(inhabit(noAnswer, 'a'))).includes('合唱团'))
  assert.ok(through(noAnswer).self.memory.some((x) => x.includes('合唱团')))
  assert.throws(() =>
    live(w, failed, { ...reply, props: [], delivered: false, shots: [{ who: 'b', line: '收到了。' }] }),
  )
})
test('a nearby bystander never inherits the player’s unstated intent, a private reply or its text via the city bulletin', () => {
  const w = birth()
  const c = { kind: 'call', to: 'b', text: '请替我留一张去圣菲的车票。' } as const
  const next = live(w, c, {
    ...reply,
    props: [],
    edits: [],
    shots: [{ who: 'b', line: '后门有位子给你。', remote: true }],
    change: '宝拉答应留一个座位。',
    keep: '宝拉要替任越留车票。',
    weather: '宝拉要替任越留车票。',
  })
  const stranger = inhabit(next, 'a')
  assert.equal(next.weather, w.weather)
  assert.ok(!JSON.stringify(through(stranger)).includes('圣菲'))
  const privateLater = { kind: 'wait', text: '让我独自在家待一会儿' } as const
  const moved = live(
    stranger,
    { kind: 'go', to: 'home', text: '自己回家' },
    {
      minutes: 12,
      change: '罗瑞独自回家。',
      place: '家门口',
      shots: [{ who: '', move: '家里的窗户亮着。' }],
      options: ['在外面等一等', '开门'],
    },
  )
  const packed = promptFor(moved, privateLater)[1].content
  assert.ok(!packed.includes('圣菲') && !packed.includes('留车票') && !packed.includes('留一个座位'))
  const silent = live(
    w,
    { kind: 'act', text: '假装照镜子，心里想着河边的空位。' },
    {
      ...reply,
      props: [],
      edits: [],
      shots: [{ who: 'a', line: '镜子我替你拿着。' }],
      change: '罗瑞伸手过来。',
    },
  )
  assert.ok(!JSON.stringify(through(inhabit(silent, 'a'))).includes('河边的空位'))
})
test('older choices survive a long absence, pay off in one branch only and survive import', () => {
  const w = birth()
  const promise = live(w, move, { ...reply, keep: '任越答应罗瑞，腊月廿三回家煮面。' })
  const calendar = promise.echo?.at(-1)?.turn
  assert.equal(calendar, 1)
  let a = promise
  const act = { kind: 'wait', text: '等天亮' } as const
  for (let i = 0; i < 35; i++) {
    a = live(a, act, {
      place: '餐厅门口',
      minutes: 1000,
      shots: [{ who: 'a', line: '到了第' + i + '天了。' }],
      change: '在新城多留一天。',
    })
  }
  assert.ok(!actor(a).memory.join('|').includes('腊月'))
  assert.ok(promptFor(a, act)[1].content.includes('腊月'))
  assert.ok(promptFor(inhabit(a, 'a'), act)[1].content.includes('腊月'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(a))), a)
  const b = live(
    a,
    { kind: 'act', text: '回家煮面。' },
    {
      place: '家门口',
      minutes: 30,
      change: '兄妹俩吃上了一碗面。',
      edits: [
        { id: 'p', at: 'home' },
        { id: 'a', at: 'home' },
      ],
      shots: [{ who: 'a', line: '今天我来洗碗。' }],
      pay: 1,
      keep: '罗瑞重新给了哥哥一把家门钥匙。',
    },
  )
  assert.ok(!b.echo?.some((x) => x.turn === calendar))
  assert.ok(a.echo?.some((x) => x.turn === calendar))
  assert.ok(b.echo?.some((x) => x.text.includes('钥匙')))
  assert.throws(() => validateLife({ ...a, echo: [{ turn: 9000, text: '不存在的未来。', known: ['p'] }] }))
  assert.throws(() => validateLife({ ...a, echo: [{ turn: 1, text: '未知的人。', known: ['xxx'] }] }))
})
test('changing role shows this person’s own situation and avoids recycling a different narrator’s first person', () => {
  const next = live(birth(), move, reply)
  const asSister = inhabit(next, 'a')
  const view = through(asSister)
    .scene.shots.map((s) => s.move)
    .join(' ')
  assert.ok(view.includes('校董') || view.includes('陪哥哥留下'))
  assert.ok(!view.includes('塞进我手里'))
  assert.ok(!promptFor(asSister, { kind: 'act', text: '把门推开。' })[1].content.includes('我是流动电影院'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(asSister))), asSister)
})
test('a parting line can be spoken before a departure. An absent person cannot act through walls', () => {
  const w = birth()
  const act = { kind: 'act', text: '我给她让出路' } as const
  const steppedOut = live(w, act, {
    ...reply,
    props: [],
    shots: [{ who: 'a', line: '不用送了。', move: '罗瑞走出门。' }],
    edits: [{ id: 'a', at: 'home' }],
    change: '罗瑞提前回家。',
  })
  assert.equal(actor(steppedOut, 'a').at, 'home')
  assert.throws(() =>
    live(steppedOut, act, { ...reply, props: [], edits: [], shots: [{ who: 'a', move: '罗瑞推开窗子。' }] }),
  )
  assert.throws(() =>
    live(steppedOut, act, { ...reply, edits: [], shots: [{ who: 'a', line: '我在楼上。' }] }),
  )
  const afterCall = {
    ...reply,
    shots: [{ who: 'b', line: '喂？', remote: true }],
    props: [],
    edits: [{ id: 'p', at: 'wash' }],
  }
  assert.throws(() => live(w, { kind: 'call', to: 'b', text: '你几点下班？' }, afterCall))
  assert.throws(() => live(w, { kind: 'wait', text: '在原地等片刻' }, afterCall))
})
test('a prop needs a possible handoff and cannot come back intact after being destroyed', () => {
  const w = birth(),
    act = { kind: 'act', text: '接过票。', item: 'x' } as const
  assert.throws(() => live(w, act, { ...reply, props: [{ id: 'x', from: 'a', owner: 'b' }], edits: [] }))
  const taken = live(w, act, reply)
  const burned = live(
    taken,
    { kind: 'act', text: '把票丢进壁炉。', item: 'x' },
    {
      ...reply,
      edits: [],
      props: [{ id: 'x', from: 'p', owner: 'gone' }],
      change: '末场票烧成了灰。',
    },
  )
  assert.equal(burned.props.length, 0)
  assert.throws(() => live(burned, { kind: 'act', text: '看她的反应。' }, { ...reply, props: sample.props }))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(burned))), burned)
  assert.deepEqual(w.props, sample.props)
})
test('even with the maximum cast, long memories and emoji the exact new decision reaches both bridges', () => {
  const initial = birth()
  const long = (n: number) => '😶'.repeat(n / 2)
  const full = {
    ...initial,
    seed: '隐'.repeat(560),
    cast: Array.from({ length: 9 }, (_, i) => ({
      ...initial.cast[i % 3],
      id: i ? String.fromCharCode(96 + i) : 'p',
      look: i,
      name: '当事人' + i,
      role: '当班的人'.repeat(10),
      knows: '记'.repeat(200),
      voice: '说'.repeat(84),
      blind: '怕'.repeat(116),
      want: '想'.repeat(114),
      plan: '做'.repeat(146),
      memory: Array.from({ length: 12 }, () => long(800)),
    })),
    past: Array.from({ length: 26 }, () => '事'.repeat(260)),
    props: Array.from({ length: 12 }, (_, i) => ({
      id: 'k' + i,
      label: '物'.repeat(36) + i,
      kind: 'box' as const,
      owner: 'p',
    })),
    scene: {
      ...initial.scene,
      shots: Array.from({ length: 6 }, () => ({
        ...initial.scene.shots[0],
        move: '看'.repeat(220),
        line: '听'.repeat(180),
      })),
    },
  }
  const w = validateLife(full)
  const command = { kind: 'act', text: '“她的信”'.repeat(110) } as const
  const messages = promptFor(w, command)
  const len = (x: string) => new TextEncoder().encode(x).length
  assert.equal(JSON.parse(messages[1].content).thisAction.text, command.text)
  assert.ok(len(messages[0].content) < 8500 && len(messages[1].content) < 22500)
  assert.ok(len(JSON.stringify({ action: 'direct', model: 'x'.repeat(220), messages })) <= 32768)
})

test('city bulletins change only with public history and persist across roles, saves and later scenes', () => {
  const w = birth()
  assert.equal(through(w).ripple, undefined)
  const news = '原定拆掉的旧影院周六会重新开门，今晚电台给义演留整整一小时。'
  const opened = live(
    w,
    { kind: 'act', text: '把影院托给校友会做义演。' },
    {
      ...reply,
      edits: [],
      props: [],
      change: '校友会保住了影院。',
      ripple: news,
    },
  )
  assert.equal(through(opened).ripple, news)
  const whispered = live(opened, move, { ...reply, ripple: '有人说椅子底下有蓝鸟。' })
  assert.equal(through(inhabit(whispered, 'b')).ripple, news)
  assert.ok(promptFor(whispered, { kind: 'wait', text: '等周六。' })[1].content.includes(news))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(whispered))), whispered)
  const ignored = live(w, move, { ...reply, ripple: '一个不应公开的消息。' })
  assert.equal(ignored.ripple, undefined)
  const second = live(
    whispered,
    { kind: 'act', text: '把义演改成露天场。' },
    {
      ...reply,
      edits: [],
      props: [],
      change: '电影在公园上映了。',
      ripple: '因人数激增，本周义演已转至公园。',
    },
  )
  assert.notEqual(second.ripple, news)
  assert.equal(whispered.ripple, news)
})
test('a newly introduced bystander cannot receive a private confession through their hidden notes', () => {
  const w = birth()
  assert.throws(() => live(w, move, { ...reply, edits: [{ id: 'b', learned: move.text }] }))
  assert.throws(() =>
    live(w, move, {
      ...reply,
      shots: [
        { who: 'a', line: '我知道了。' },
        { who: 'b', move: '宝拉看向了桌下。' },
      ],
    }),
  )
})

test('a placeholder pronoun cannot change its owner when the player takes a different part', () => {
  const cast = structuredClone(sample.cast)
  cast[0].name = '你'
  cast[1].knows = '我知道你把车寄给了谁'
  cast[1].plan = '等你签字'
  const start = createLife(idea, { ...sample, cast, change: '罗瑞把票送到你手中。' })
  const old = actor(start).name
  assert.notEqual(old, '你')
  const role = inhabit(start, 'a')
  assert.ok(actor(role).knows.includes(old))
  assert.ok(actor(role).plan.includes(old))
  assert.ok(!actor(role).memory.some((v) => v.includes('送到你手中')))
  const named = createLife({ ...idea, text: '我叫苏琳，在镇上开电影院。' }, { ...sample, cast })
  assert.equal(actor(named).name, '苏琳')
  assert.equal(actor(validateLife(named)).name, '苏琳')
})
test('overheard lines in an opening cannot disclose events on a different end of a call', () => {
  const opened = createLife(idea, {
    ...sample,
    shots: [...sample.shots, { who: 'b', remote: true, line: '明白了。' }],
    change: '妹妹悄悄把票给了任越。',
  })
  assert.ok(!actor(opened, 'b').memory.some((v) => v.includes('悄悄把票')))
  assert.equal(actor(opened).memory[0], '妹妹悄悄把票给了任越。')
})

test('a local broadcast is a sound in the room, never dialogue put into a player’s mouth', () => {
  const w = birth()
  const next = live(
    w,
    { kind: 'wait', text: '等广播结束。' },
    {
      minutes: 12,
      place: '餐厅',
      shots: [{ who: '', move: '音箱里一阵电流声。', line: '本地电台快讯：公路重新开放。', remote: true }],
      change: '公路已经恢复通行。',
      ripple: '因居民连夜抢修，原本要封闭一周的路已经重开。',
    },
  )
  assert.equal(next.scene.shots[0].who, '')
  assert.equal(next.scene.shots[0].line, '')
  assert.ok(next.scene.shots[0].move.includes('公路重新开放'))
  assert.deepEqual(validateLife(next), next)
  assert.throws(() => live(w, move, { ...reply, shots: [{ who: '', line: '替我签字。' }] }))
})
test('the counterfactual stays hidden and unchanged when a second path is opened', () => {
  const course = '如无人干预，周末的最后一次放映将被取消。'
  const w = createLife(idea, { ...sample, course })
  assert.equal(w.course, course)
  assert.ok(!JSON.stringify(through(w)).includes(course))
  assert.ok(!JSON.stringify(through(inhabit(w, 'b'))).includes(course))
  assert.ok(promptFor(w, move)[1].content.includes(course))
  const next = live(w, move, { ...reply, course: '不能凭空篡改起点' })
  assert.equal(validateLife(next).course, course)
  assert.equal(inhabit(next, 'a').course, course)
})

test('a handoff in private is not in another person’s inventory, prompt or role switch', () => {
  const onsite = structuredClone(sample)
  onsite.cast[2].at = 'diner'
  const w = createLife(idea, onsite)
  const c = { kind: 'aside', text: '暗号是紫风筝。把票藏进口袋。', to: 'a', item: 'x' } as const
  const next = live(w, c, {
    ...reply,
    edits: [{ id: 'a', learned: '暗号是紫风筝。' }],
    keep: '凭紫风筝的暗号领取电影票。',
  })
  const bystander = inhabit(next, 'b')
  assert.equal(through(bystander).props.length, 0)
  assert.equal(through(next).props[0].owner, 'p')
  assert.ok(!('known' in through(next).props[0]))
  assert.throws(() => live(bystander, { kind: 'act', text: '取走', item: 'x' }, reply))
  assert.ok(!promptFor(bystander, { kind: 'act', text: '你们刚才说了什么？' })[1].content.includes('紫风筝'))
  const exposed = live(
    next,
    { kind: 'act', text: '给大家看这张电影票。' },
    {
      ...reply,
      change: '罗瑞把票放到桌面。',
      props: [{ id: 'x', from: 'p', owner: 'diner' }],
      edits: [],
    },
  )
  assert.equal(through(inhabit(exposed, 'b')).props[0].owner, 'diner')
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(next))), next)
})
test('cast an adult parent in a believable generation without replacing a player-picked look', () => {
  const cast = structuredClone(sample.cast)
  cast[0].look = 0
  cast[0].name = '琳达'
  cast[0].role = '旅馆老板'
  cast[1].role = '琳达的儿子'
  cast[1].look = 3
  const start = createLife(idea, { ...sample, cast })
  assert.match(looks[actor(start).look], /^女，[五六]十/)
  assert.equal(actor(createLife({ ...idea, look: 0 }, { ...sample, cast })).look, 0)
  assert.equal(new Set(start.cast.map((c) => c.look)).size, start.cast.length)
})

test('a private recipient remembers what was conveyed, not a stage direction or a concealed motive', () => {
  const w = birth()
  const lie = { ...move, text: '我骗她说车正好没油了，其实是要去矿区。' }
  const next = live(w, lie, {
    ...reply,
    change: '罗瑞答应步行。',
    props: [],
    edits: [{ id: 'a', learned: '任越说车没油了。' }],
  })
  assert.ok(actor(next).memory.some((v) => v.includes('矿区')))
  assert.ok(actor(next, 'a').memory.some((v) => v.includes('车没油')))
  assert.ok(!actor(next, 'a').memory.some((v) => v.includes('矿区')))
  const during = promptFor(inhabit(next, 'a'), { kind: 'act', text: '我决定搭公交。' })[1].content
  assert.ok(!during.includes('矿区'))
})
test('a passerby heard on arrival does not acquire an invented personality or permission to alter inventory', () => {
  const w = birth(),
    go = { kind: 'go', to: 'home', text: '我要去买家的住处。' } as const
  const line = '谁在敲门？'
  const first = {
    minutes: 10,
    place: '前廊',
    shots: [{ who: 'c', line, move: '女人在门后问。' }],
    change: '买家没有开门。',
  }
  const next = live(w, go, first)
  assert.equal(next.cast.length, w.cast.length)
  assert.ok(next.scene.shots[0].move.includes(line))
  assert.equal(next.scene.shots[0].who, '')
  assert.throws(() => live(w, go, { ...first, edits: [{ id: 'c', plan: '开门' }] }))
  assert.throws(() => live(w, go, { ...first, props: [{ id: 'x', owner: 'c', from: 'a' }] }))
  assert.throws(() => live(w, move, first))
  const returned = live(w, go, {
    ...first,
    cast: [{ ...sample.cast[1], id: 'c', name: '蕾拉', role: '买家', at: 'home', look: 6 }],
  })
  assert.equal(actor(inhabit(returned, 'c')).name, '蕾拉')
})

test('when the model omits keep, a concrete sacrifice that changed another person’s plan still matters later', () => {
  let w = birth()
  const command = { kind: 'act', text: '我愿意拿三年的夜班工资还债，只为给失业的人留两间房。' } as const
  w = live(w, command, {
    ...reply,
    edits: [{ id: 'a', plan: '明早接班' }],
    props: [],
    change: '罗瑞答应接班。',
  })
  const minute = w.minute
  for (let i = 0; i < 48; i++) {
    w = live(
      w,
      { kind: 'wait', text: '等上一天' },
      {
        ...reply,
        minutes: 1440,
        edits: [],
        props: [],
        change: '今天这轮到了第' + i + '天。',
      },
    )
  }
  assert.ok(w.minute > minute)
  assert.ok(promptFor(w, { kind: 'later', text: '看看后来' })[1].content.includes('三年的夜班工资'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(w))), w)
})
test('normalised dates and standard JSON envelopes never turn cut-off responses into playable moments', async () => {
  const { parseReply } = await import('./data.ts')
  const raw =
    '<think>omitted</think>\n```json\n' +
    JSON.stringify({ ...sample, date: '2008-2-29', clock: '8：20' }) +
    '\n```'
  const w = createLife(idea, parseReply(raw))
  assert.equal(w.date, '2008-02-29')
  assert.equal(w.minute, 500)
  assert.throws(() => createLife(idea, { ...sample, date: '2009-2-29' }))
  assert.throws(() => parseReply(raw.slice(0, -15)))
  assert.throws(() => parseReply('Here comes a story: {"unexpected":true}'))
})
test('a character cannot quietly tell private information to an outsider by crossing a room or restoring a book', () => {
  const w = birth()
  const replyToBoth = live(w, move, { ...reply, keep: '门里的人认得那只蓝鸟。' })
  const before = replyToBoth.echo?.[0]
  assert.ok(before && !before.known.includes('b'))
  const other = inhabit(replyToBoth, 'b')
  const waited = live(
    other,
    { kind: 'wait', text: '在加油站等到晚上。' },
    {
      ...reply,
      props: [],
      edits: [],
      shots: [{ who: '', move: '公路旁的路灯亮了。' }],
      change: '晚班刚开始。',
      pay: 1,
    },
  )
  assert.deepEqual(waited.echo, replyToBoth.echo)
  const original = JSON.parse(JSON.stringify(waited))
  original.props[0].known = ['fake']
  assert.throws(() => validateLife(original))
})

test('someone can recall their own reply even if their private note omitted a key detail', () => {
  const w = birth()
  const privateTurn = live(w, move, {
    ...reply,
    edits: [{ id: 'a', learned: '任越把票交给我。' }],
    shots: [{ who: 'a', line: '蓝鸟，知道了。摁两下门铃，别摁三下。' }],
  })
  const asSpeaker = inhabit(privateTurn, 'a')
  assert.ok(actor(asSpeaker).memory.some((m) => m.includes('摁两下门铃')))
  assert.ok(promptFor(asSpeaker, { kind: 'act', text: '去找递花的人。' })[1].content.includes('摁两下门铃'))
  assert.ok(
    !promptFor(inhabit(privateTurn, 'b'), { kind: 'act', text: '这是谁？' })[1].content.includes(
      '摁两下门铃',
    ),
  )
})
test('malformed keep or pay metadata cannot erase an earlier promise', () => {
  const w = live(birth(), move, { ...reply, keep: '过年回家。' })
  const next = live(
    w,
    { kind: 'wait', text: '又过一天。' },
    {
      minutes: 1440,
      place: '餐厅',
      shots: [{ who: 'a', line: '客人来了。' }],
      change: '新的一天。',
      pay: true,
    },
  )
  assert.deepEqual(next.echo, w.echo)
})

test('a destination and a player-authored action after arrival are delivered as one decision', () => {
  const w = birth()
  const trip = {
    kind: 'go',
    to: 'wash',
    text: '我现在动身前往蓝浪洗车行。到达后：趁宝拉休息，邀请她来放电影。',
  } as const
  const [system, user] = promptFor(w, trip)
  assert.match(system.content, /到达后.*同一场/)
  assert.deepEqual(JSON.parse(user.content).thisAction, trip)
  const next = live(w, trip, {
    minutes: 16,
    place: '蓝浪洗车行',
    shots: [{ who: 'b', move: '宝拉关掉水龙头。', line: '散场你送我回家？' }],
    edits: [{ id: 'b', plan: '下班去放映场', learned: '任越邀请我去看电影。' }],
    change: '宝拉接受了邀请。',
  })
  assert.equal(actor(next).at, 'wash')
  assert.equal(next.turn, 1)
  assert.equal(actor(next, 'b').plan, '下班去放映场')
  assert.equal(actor(next, 'a').memory.length, actor(w, 'a').memory.length)
})

test('a life taken over by a player does not wake up repeating a superseded plan', () => {
  const prior = birth()
  const picked = live(
    prior,
    { kind: 'act', text: '请她以后别放电影了。' },
    { ...reply, edits: [], props: [] },
  )
  const again = inhabit(inhabit(picked, 'a'), 'p')
  assert.equal(actor(again).plan, '')
  assert.ok(!again.scene.shots[0].move.includes('能不能挂幕布'))
  assert.ok(!promptFor(again, move)[1].content.includes('问问餐厅能不能挂幕布'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(picked))), picked)
})
test('an explicit destination can carry an entire free action across several spaces', () => {
  const old = birth()
  const next = live(
    old,
    { kind: 'act', text: '我请妹妹照看餐馆，再去洗车行告诉领班。' },
    {
      ...reply,
      props: [],
      edits: [],
      at: 'wash',
      place: '洗车行收费柜台',
      shots: [
        { who: 'a', line: '快去。', move: '她接过围裙。' },
        { who: 'b', line: '这里还要人。', move: '宝拉把你拉到窗口。' },
      ],
    },
  )
  assert.equal(actor(next).at, 'wash')
  assert.equal(inhabit(next, 'b').lead, 'b')
  assert.equal(through(next).near[0].id, 'b')
  assert.equal(actor(old).at, 'diner')
})
test('an unambiguous voice on the receiver is remote even if the provider forgot the flag', () => {
  const next = live(
    birth(),
    { kind: 'act', text: '我打电话问宝拉。' },
    {
      ...reply,
      props: [],
      edits: [],
      shots: [{ who: 'b', move: '听筒里传来吸气声。', line: '谁？' }],
    },
  )
  assert.ok(next.scene.shots[0].remote)
  assert.equal(actor(next, 'b').at, 'wash')
})
test('an interrupted, private or refused act cannot contaminate the other branch’s streets', () => {
  const start = birth()
  const a = { kind: 'act', text: '告诉大家我们要重新开业了。' } as const
  const lit = { site: 'diner', effect: 'open', note: '门上换了新招牌。' }
  const m = live(start, a, { ...reply, street: [lit] })
  assert.ok(!start.street?.length)
  assert.deepEqual(m.street, [lit])
  const alt = live(start, move, { ...reply, street: [lit] })
  assert.ok(!alt.street?.length)
  const w = live(m, a, {
    ...reply,
    change: '关门了。',
    props: [],
    street: [{ site: 'diner', effect: 'clear' }],
  })
  assert.ok(!w.street?.length)
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(m))), m)
  assert.throws(() => validateLife({ ...start, street: [{ site: 'diner', effect: 'other', note: 'fake' }] }))
})

test('once the original course is settled, the premise is history, never tomorrow’s instruction', () => {
  const start = createLife(idea, { ...sample, course: '明天下午五点这家店会关门。' })
  const saved = live(
    start,
    { kind: 'act', text: '让社区买下它。' },
    { ...reply, settled: '放映车已经由合伙人买下。', change: '放映车已经成功转让。', props: [] },
  )
  const wire = JSON.parse(promptFor(inhabit(saved, 'b'), { kind: 'act', text: '第二天我再来。' })[1].content)
  assert.ok(wire.settled?.includes('放映车已经由合伙人买下'))
  assert.ok(!wire.course)
  assert.ok(!wire.originalIdentity)
  assert.ok(!saved.scene.options.includes('明天下午五点这家店会关门。'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(saved))), saved)
  const next = live(
    saved,
    { kind: 'wait', text: '等到明天。' },
    { ...reply, settled: '一切重来。', props: [], change: '已经到了明天。' },
  )
  assert.equal(next.settled, saved.settled)
  const denied = live(start, move, { ...reply, settled: '悄悄说的话', change: '放映车还在。' })
  assert.equal(denied.settled, undefined)
})
test('a newly encountered person can be at the destination without teleporting an established person', () => {
  const hit = { kind: 'act', text: '去车场和里面的陌生人打招呼。' } as const
  const w = birth()
  const someone = { ...sample.cast[1], id: 'w', name: '贝拉', at: 'yard', look: 4 }
  const r = live(w, hit, {
    ...reply,
    props: [],
    edits: [],
    shots: [{ who: 'w', line: '车停外面，行吗？', move: '贝拉把手套摘了。' }],
    cast: [someone],
    place: '西街车场门口',
  })
  assert.equal(actor(r).at, 'yard')
  assert.equal(actor(w).at, 'diner')
  assert.throws(() =>
    live(w, hit, {
      ...reply,
      props: [],
      edits: [],
      shots: [{ who: 'b', line: '我住这边。' }],
      place: '西街车场门口',
    }),
  )
})

test('a private handoff does not introduce the family passphrase to a newcomer across town', () => {
  const w = birth()
  const next = live(w, move, {
    ...reply,
    shots: [{ who: 'a', line: '蓝鸟，明白。' }],
    keep: '到家用蓝鸟来报信。',
    edits: [{ id: 'a', learned: '他说暗号是蓝鸟。', plan: '用蓝鸟的暗号回家。' }],
  })
  const visit = { kind: 'go', text: '去新邻居那里。', to: 'home' } as const
  assert.ok(!promptFor(next, visit)[1].content.includes('蓝鸟'))
  const other = inhabit(next, 'a')
  assert.ok(through(other).self.memory.join('').includes('蓝鸟'))
  assert.ok(!promptFor(other, visit)[1].content.includes('蓝鸟'))
  assert.ok(promptFor(other, { kind: 'aside', to: 'p', text: '暗号还记得吗' })[1].content.includes('蓝鸟'))
  assert.ok(!promptFor(other, { kind: 'call', to: 'b', text: '什么时候过来' })[1].content.includes('蓝鸟'))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(other))), other)
  assert.ok(promptFor(other, { ...visit, text: '我告诉她暗号是蓝鸟。' })[1].content.includes('蓝鸟'))
})
test('after giving away something, returning to that person cannot reinstate their earlier plan', () => {
  const w = birth()
  const next = live(w, move, { ...reply, edits: [{ id: 'a', learned: '我把票给他了。' }] })
  const picker = inhabit(next, 'a')
  assert.equal(actor(picker).plan, '')
  assert.ok(!picker.scene.shots[0].move.includes(actor(w, 'a').plan))
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(picker))), picker)
})

const newcomer = {
  kind: 'join',
  text: '我叫菲尔，在洗车行替我妹妹值一晚班。我想找回她偷卖的第一辆车。',
} as const
const freshFace = {
  ...sample.cast[2],
  id: 'n',
  at: 'wash',
  name: '菲尔',
  look: 1,
  role: '代班的修理工',
  knows: '妹妹把我的车卖了。',
  plan: '问领班她去了哪儿。',
}
const entrance = {
  cast: [freshFace],
  place: '洗车行交班窗',
  change: '宝拉认出了菲尔。',
  shots: [{ who: 'b', move: '宝拉收起了找零箱。', line: '你妹妹来过两次了。' }],
  options: ['问最后一次是什么时候', '替妹妹付清修车的钱'],
}

test('joining adds exactly one person at the current instant and keeps the whole earlier life intact', () => {
  const first = live(
    birth(),
    { kind: 'act', text: '把旧电影院买下来。' },
    {
      ...reply,
      keep: '下周一起看场老电影。',
      ripple: '旧电影院重新营业。',
      street: [{ site: 'diner', effect: 'open', note: '电影在这里开场。' }],
    },
  )
  const old = JSON.stringify(first)
  const arrived = live(first, newcomer, {
    ...entrance,
    cast: [{ ...freshFace, at: 'station' }],
    minutes: 800,
    ripple: '不可能的另一则新闻。',
    edits: [{ id: 'p', role: '新工作的老板' }],
    street: [{ site: 'diner', effect: 'clear' }],
    props: [{ id: 'x', from: 'p', owner: 'n' }],
    settled: '假造历史。',
  })
  assert.equal(JSON.stringify(first), old)
  assert.deepEqual(arrived.cast.slice(0, -1), first.cast)
  assert.equal(arrived.lead, freshFace.id)
  assert.equal(actor(arrived).origin, newcomer.text)
  assert.equal(arrived.turn, first.turn + 1)
  assert.equal(arrived.minute, first.minute)
  assert.deepEqual(arrived.scene.privateFor, [freshFace.id])
  assert.deepEqual(
    { ...arrived, cast: first.cast, lead: first.lead, turn: first.turn, scene: first.scene },
    first,
  )
  assert.equal(through(arrived).near[0].id, 'b')
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(arrived))), arrived)
  assert.ok(promptFor(arrived, { kind: 'act', text: '我再问宝拉一次。' })[1].content.includes(newcomer.text))
  assert.ok(
    !promptFor(inhabit(arrived, 'p'), { kind: 'act', text: '我想回家。' })[1].content.includes(newcomer.text),
  )
})

test('a newcomer gets no old point of view, unrelated private past, hidden possessions, or unearned foreknowledge', () => {
  const first = createLife(idea, { ...sample, course: '如果无人插手，一切都会烧掉。' })
  const old = live(first, move, {
    ...reply,
    keep: '两人说好星期二一起带蓝鸟逃跑。',
    edits: [{ id: 'a', learned: '蓝鸟的暗号。', plan: '给蓝鸟留一袋玉米。' }],
  })
  const [system, input] = promptFor(old, newcomer)
  const data = JSON.parse(input.content)
  assert.ok(new TextEncoder().encode(system.content).length < 8500)
  assert.equal(data.thisAction.text, newcomer.text)
  assert.equal(data.weather, old.weather)
  for (const phrase of [
    '蓝鸟',
    '玉米',
    '胶片机',
    '电影票',
    '校董',
    '下一次约会',
    '烧掉',
    '背后写的是',
    '谁的生日',
  ])
    assert.ok(!input.content.includes(phrase), phrase)
  const joined = live(old, newcomer, {
    ...entrance,
    cast: [{ ...freshFace, at: 'diner', memory: ['不存在的旧事'], origin: '冒名' }],
    shots: [{ who: 'p', line: '这里有人坐了。' }],
    place: '餐厅',
    change: '菲尔走进餐厅。',
  })
  assert.equal(through(joined).props.length, 0)
  assert.ok(!JSON.stringify(through(joined)).includes('蓝鸟'))
  assert.ok(!JSON.stringify(actor(joined)).includes('不存在的旧事'))
  assert.equal(actor(joined).origin, newcomer.text)
  assert.ok(!promptFor(joined, { kind: 'act', text: '请问哪张桌子空着？' })[1].content.includes('蓝鸟'))
  assert.ok(!promptFor(joined, { kind: 'act', text: '有人在吗？' })[1].content.includes('胶片机'))
  assert.ok(actor(inhabit(joined, 'a')).memory.some((v) => v.includes('蓝鸟')))
})

test('an outsider cannot handle an earlier possession until it is shown or handed to them', () => {
  const old = birth(),
    idea = { kind: 'join', text: '我是个不请自来的陌生人。' } as const
  const joined = live(old, idea, {
    ...entrance,
    cast: [{ ...freshFace, at: 'diner' }],
    place: '餐厅门口',
    shots: [{ who: 'a', line: '几位？' }],
  })
  assert.deepEqual(through(joined).props, [])
  assert.ok(
    !promptFor(joined, { kind: 'act', text: '有什么要告诉我的吗？' })[1].content.includes('末场的电影票'),
  )
  assert.throws(() => live(joined, { kind: 'act', text: '拿电影票。', item: 'x' }, reply))
  const discovered = live(
    joined,
    { kind: 'act', text: '请她让我看手里拿的东西。' },
    {
      ...reply,
      edits: [],
      props: [{ id: 'x', from: 'a', owner: 'a', reveal: true }],
    },
  )
  assert.equal(through(discovered).props[0].owner, 'a')
  const handed = live(
    joined,
    { kind: 'act', text: '请她把手里的东西给我。' },
    {
      ...reply,
      edits: [],
      props: [{ id: 'x', from: 'a', owner: 'n' }],
    },
  )
  assert.equal(through(handed).props[0].owner, 'n')
  assert.deepEqual(validateLife(handed), handed)
})

test('a single new identity can enter an empty neighborhood but cannot speak for the former player across town', async () => {
  const { canJoin, maxCast } = await import('./life.ts')
  const w = birth()
  assert.ok(canJoin(w))
  const empty = {
    ...entrance,
    cast: [{ ...freshFace, at: 'home', look: 3 }],
    place: '棉白杨街',
    shots: [{ who: '', move: '一张露天电影的海报贴在门上。' }],
  }
  const joined = live(w, newcomer, empty)
  assert.notEqual(actor(joined).look, 3)
  assert.deepEqual(through(joined).near, [])
  assert.deepEqual(validateLife(joined), joined)
  assert.throws(() => live(w, newcomer, { ...empty, shots: [{ who: 'a', line: '我偷偷跟过来了。' }] }))
  assert.throws(() =>
    live(w, newcomer, { ...empty, shots: [{ who: 'b', line: '我都知道了。', remote: true }] }),
  )
  assert.throws(() => live(w, newcomer, { ...empty, shots: [{ who: 'n', line: '我现在就签字。' }] }))
  assert.throws(() => live(w, newcomer, { ...empty, cast: [{ ...freshFace, id: 'p' }] }))
  assert.throws(() => live(w, newcomer, { ...empty, cast: [{ ...freshFace, name: '罗瑞' }] }))
  assert.throws(() => live(w, newcomer, { ...empty, cast: [freshFace, { ...freshFace, id: 't' }] }))
  assert.throws(() => live(w, { ...newcomer, to: 'a' }, empty))
  assert.throws(() => promptFor(w, { ...newcomer, item: 'x' }))
  assert.equal(canJoin({ ...w, ended: true }), false)
  assert.throws(() => promptFor({ ...w, ended: true }, newcomer))
  let filled = w
  for (let i = filled.cast.length; i < maxCast; i++) {
    filled = live(
      filled,
      { kind: 'join', text: '第' + i + '个新来的人。' },
      { ...empty, cast: [{ ...freshFace, at: 'home', id: 'a' + i, name: '阿西' + i }] },
    )
  }
  assert.equal(new Set(filled.cast.map((c) => c.look)).size, maxCast)
  assert.equal(canJoin(filled), false)
  assert.throws(() => promptFor(filled, newcomer))
  assert.throws(() => live(filled, newcomer, entrance))
})

test('an actual public change of occupation survives switching and does not restore the old job or plan', () => {
  const w = birth()
  const month = live(
    w,
    { kind: 'act', text: '我把车卖给了校方，去餐厅工作。一个月后……' },
    {
      ...reply,
      minutes: 43200,
      props: [],
      change: '放映员改做了夜班前台。',
      edits: [
        { id: 'p', role: '夜班前台', plan: '把明早叫醒服务的名单排好。' },
        { id: 'a', role: '放映员', plan: actor(w, 'a').plan, learned: '哥哥已经不再管放映车。' },
      ],
    },
  )
  assert.equal(actor(month).role, '夜班前台')
  assert.equal(actor(month).plan, '把明早叫醒服务的名单排好。')
  assert.equal(actor(inhabit(month, 'a')).role, '放映员')
  assert.equal(actor(month, 'a').plan, '')
  assert.equal(actor(month, 'b').plan, '')
  assert.equal(actor(w).role, '放映员')
  assert.deepEqual(validateLife(month), month)
  const secret = live(w, move, { ...reply, edits: [{ id: 'p', role: '我只是嘴上说自己是老板' }] })
  assert.equal(actor(secret).role, '放映员')
  assert.throws(() =>
    live(w, { kind: 'act', text: '交班。' }, { ...reply, edits: [{ id: 'p', role: '人'.repeat(46) }] }),
  )
  for (const kind of ['act', 'go', 'call', 'aside', 'wait', 'later'] as const) {
    const [system] = promptFor(w, {
      kind,
      text: '看看后来。',
      ...(kind === 'go' ? { to: 'home' } : kind === 'call' || kind === 'aside' ? { to: 'a' } : {}),
    })
    assert.ok(new TextEncoder().encode(system.content).length < 8500)
    assert.match(system.content, /role.*公开/)
    assert.match(system.content, /跨月/)
  }
})

test('the first reply as a newcomer can respond to what was actually just said, without old firsthand memories', () => {
  const w = birth()
  const visit = live(w, newcomer, entrance)
  const response = JSON.parse(promptFor(visit, { kind: 'act', text: '第二次是几点？' })[1].content)
  assert.equal(response.last.shots[0]?.line, entrance.shots[0].line)
  assert.ok(!JSON.stringify(response).includes('明天交班'))
  assert.ok(!JSON.stringify(response).includes('校董'))
  assert.ok(!JSON.stringify(through(visit)).includes('unseen'))
  const reentered = live(
    visit,
    { kind: 'act', text: '给我妹妹留个位置。' },
    {
      minutes: 1,
      place: '洗车行',
      shots: [{ who: 'b', line: '好。' }],
      change: '宝拉答应了。',
      options: ['给妹妹打电话', '先做完手里的活'],
    },
  )
  assert.equal(actor(reentered).origin, newcomer.text)
  const visitor2 = live(
    reentered,
    { kind: 'join', text: '我是当班的晚报送报员。' },
    {
      ...entrance,
      cast: [{ ...freshFace, id: 'r', name: '玛雅', look: 4, role: '晚报送报员' }],
    },
  )
  assert.ok(!promptFor(visitor2, { kind: 'wait', text: '等一等' })[1].content.includes(newcomer.text))
  assert.deepEqual(validateLife(visitor2), visitor2)
})

test('an arrival with empty change reuses its actual opening shot, with no invented plans or padding', () => {
  const w = birth()
  const v = live(w, newcomer, {
    ...entrance,
    change: '',
    options: ['', '问清来意', null],
    cast: [{ ...freshFace, want: '', blind: null, voice: '', plan: '', knows: '' }],
  })
  assert.ok(v.scene.change.includes(entrance.shots[0].move))
  assert.deepEqual(v.scene.shots[0].line, entrance.shots[0].line)
  assert.deepEqual(v.scene.options, ['问清来意'])
  assert.equal(actor(v).plan, '')
  assert.equal(actor(v).blind, '')
  assert.equal(actor(v).want, '')
  assert.equal(actor(v).knows, newcomer.text)
  assert.deepEqual(validateLife(v), v)
  const minimal = live(w, newcomer, { cast: [freshFace], shots: [{ who: 'b', line: '几点了？' }] })
  assert.ok(minimal.scene.change.includes('几点了？'))
  assert.deepEqual(minimal.scene.options, [])
  assert.throws(() => live(w, newcomer, { cast: [freshFace], change: '', shots: [] }))
  assert.throws(() =>
    live(w, newcomer, { cast: [freshFace], change: '', shots: [{ who: 'n', line: '我现在就付款。' }] }),
  )
})
test('a new arrival is not told an expired prediction or an unannounced settlement as current news', () => {
  const w = {
    ...birth(),
    weather: '银行明早就要收走影院。',
    settled: '有人私下用抵押自家住房的办法保住了影院。',
  }
  const wire = promptFor(w, newcomer)[1].content
  assert.ok(!wire.includes('银行明早') && !wire.includes('抵押自家住房'))
  const next = JSON.parse(promptFor(w, { kind: 'act', text: '检查影院的钥匙。' })[1].content)
  assert.ok(!next.weather?.includes('银行明早'))
  assert.equal(next.settled, w.settled)
  const publicNotice = '影院由社区接管，今晚正常放映。'
  const open = promptFor({ ...w, ripple: publicNotice }, newcomer)
  assert.ok(open[1].content.includes(publicNotice))
})

test('a history caption can come from an authored shot, but never from a missing scene', () => {
  const w = createLife(idea, { ...sample, change: '', options: [] })
  assert.equal(w.scene.change, sample.shots[0].move)
  assert.deepEqual(w.scene.options, [])
  const next = live(w, move, { ...reply, change: null, options: null })
  assert.equal(next.scene.change, reply.shots[0].move)
  assert.deepEqual(next.scene.shots[0].line, reply.shots[0].line)
  assert.deepEqual(validateLife(next), next)
  assert.throws(() => live(w, move, { ...reply, change: '', shots: [] }))
  assert.throws(() => validateLife({ ...w, scene: { ...w.scene, change: '' } }))
})

test('a failed private call by a newcomer cannot reopen their single-person arrival permissions', () => {
  const arrived = live(birth(), newcomer, entrance)
  const alone = live(
    arrived,
    { kind: 'call', to: 'a', text: '约好的红帽子先别拿了。' },
    {
      minutes: 1,
      place: '洗车行交班窗',
      delivered: false,
      shots: [{ who: '', move: '手机屏幕上没发出的那条短信以红帽子开头。' }],
      change: '菲尔没能接通电话。',
    },
  )
  const next = promptFor(alone, { kind: 'act', text: '我回去跟宝拉说话。' })[1].content
  assert.ok(!next.includes('红帽子'))
})

const carryIdentity = {
  kind: 'join',
  text: '我叫菲尔，来找宝拉。我带着老东家的录用信，口袋里还有一支旧钢笔。我想要工人宿舍的备用钥匙。',
} as const
const letter = { owner: 'n', label: '老东家的录用信', kind: 'paper', source: '我带着老东家的录用信' }
const pen = { owner: 'n', label: '旧钢笔', kind: 'other', source: '口袋里还有一支旧钢笔' }
test('a person can bring their own things. No one else sees held items until an actual handoff', () => {
  const source = birth()
  const response = {
    ...entrance,
    cast: [{ ...freshFace, knows: '我带着老东家的录用信', plan: '撕掉老东家的录用信' }],
    props: [letter, pen],
  }
  const start = live(source, carryIdentity, response)
  assert.equal(through(start).props.length, 2)
  assert.deepEqual(start.props.slice(0, source.props.length), source.props)
  assert.deepEqual(start.cast.slice(0, source.cast.length), source.cast)
  const carried = through(start).props[0]
  assert.equal(carried.owner, 'n')
  assert.equal(carried.label, letter.label)
  assert.equal(carried.kind, 'paper')
  assert.ok(!source.props.some((p) => p.id === carried.id))
  const observer = inhabit(start, 'b')
  assert.deepEqual(through(observer).props, [])
  assert.ok(!JSON.stringify(through(observer)).includes('旧钢笔'))
  const ask = { kind: 'act', text: '你是来上班的？' } as const
  assert.ok(!promptFor(observer, ask)[1].content.includes(letter.label))
  assert.throws(() => live(observer, { kind: 'act', text: '拿走那件东西', item: carried.id }, reply))
  const action = { kind: 'aside', to: 'b', text: '我悄悄把录用信交给宝拉。', item: carried.id } as const
  const handed = live(start, action, {
    place: '洗车行',
    minutes: 2,
    shots: [{ who: 'b', move: '宝拉收好信封。' }],
    change: '宝拉收下了信。',
    props: [{ id: carried.id, from: 'n', owner: 'b' }],
  })
  assert.deepEqual(
    through(inhabit(handed, 'b')).props.map((p) => p.label),
    [letter.label],
  )
  assert.deepEqual(through(inhabit(handed, 'p')).props, through(source).props)
  assert.equal(through(start).props[0].owner, 'n')
  assert.deepEqual(validateLife(JSON.parse(JSON.stringify(handed))), handed)
  assert.match(promptFor(source, carryIdentity)[0].content, /props.*source/)
})
test('a wish, a negation or a proposed change to an existing prop does not grant anything on arrival', () => {
  const old = birth()
  const rejected = [
    [carryIdentity.text, { owner: 'n', label: '备用钥匙', kind: 'keys', source: '我想要工人宿舍的备用钥匙' }],
    ['我弄丢了那支旧钢笔。', { ...pen, source: '我弄丢了那支旧钢笔' }],
    ['我希望拿到旧钢笔。', { ...pen, source: '拿到旧钢笔' }],
    ['我想带着旧钢笔去修理厂。', { ...pen, source: '带着旧钢笔' }],
    ['我来找她。她带着旧钢笔。', { ...pen, source: '她带着旧钢笔' }],
    ['我来找宝拉。宝拉手里攥着旧钢笔。', { ...pen, source: '宝拉手里攥着旧钢笔' }],
    ['我想找个手里拿着旧钢笔的人。', { ...pen, source: '手里拿着旧钢笔' }],
    ['我没带旧钢笔，准备借一支。', { ...pen, source: '我没带旧钢笔' }],
    [carryIdentity.text, { ...letter, owner: 'a' }],
    [carryIdentity.text, { ...letter, owner: 'motel' }],
    [carryIdentity.text, { ...letter, from: 'p' }],
    [carryIdentity.text, { ...letter, id: 'x', label: '末场的电影票' }],
    [
      '我带着末场的电影票。',
      { owner: 'n', label: '末场的电影票', kind: 'paper', source: '我带着末场的电影票' },
    ],
    [carryIdentity.text, { ...letter, source: '别人给我的一张假支票' }],
  ] as const
  for (const [text, prop] of rejected) {
    const result = live(old, { kind: 'join', text }, { ...entrance, props: [prop] })
    assert.deepEqual(result.props, old.props, text + ' / ' + prop.label)
  }
  assert.deepEqual(live(old, carryIdentity, entrance).props, old.props)
})
test('the game owns fresh prop ids, respects capacity and keeps optional model props separate from history', () => {
  const w = birth()
  const given = live(w, carryIdentity, { ...entrance, props: [letter] })
  const localId = given.props.at(-1)!.id
  assert.equal(given.props.at(-1)?.owner, 'n')
  const collision = live({ ...w, gone: [localId] }, carryIdentity, {
    ...entrance,
    props: [letter, letter, pen],
  })
  assert.ok(!collision.props.some((p) => p.id === localId))
  assert.equal(collision.props.length, w.props.length + 2)
  assert.equal(new Set(collision.props.map((p) => p.id)).size, collision.props.length)
  const full = {
    ...w,
    props: Array.from({ length: 12 }, (_, i) => ({ ...w.props[0], id: 'o' + i, label: '纪念币' + i })),
  }
  assert.deepEqual(live(full, carryIdentity, { ...entrance, props: [letter] }).props, full.props)
})

test('rejecting offstage dialogue never pinpoints where that actor secretly went', () => {
  const w = birth()
  assert.equal(through(w).contacts.find((p) => p.id === 'b')?.at, undefined)
  assert.throws(
    () =>
      live(
        w,
        { kind: 'act', text: '我转身招呼大家。' },
        { ...reply, edits: [], props: [], shots: [{ who: 'b', line: '怎么了？' }] },
      ),
    (error: unknown) =>
      error instanceof Error && /不在场/.test(error.message) && !/洗车行|wash/.test(error.message),
  )
})
