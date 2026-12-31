import test from 'node:test'
import assert from 'node:assert/strict'
import { episodes, roles, places } from './setting.ts'
import {
  boot,
  legal,
  localFrame,
  settle,
  fork,
  newBook,
  append,
  recall,
  decodeBook,
  reading,
  promptFor,
  parseFrame,
  type Command,
} from './story.ts'

const custom = { job: '失业的手语翻译', aim: '找到我失踪的妹妹', talent: 'people' as const, tint: 1 }
const start = () => boot(episodes[0].id, custom, 451)
test('a personal identity and its intention reach the first scene and future director prompt', () => {
  const s = start()
  const p = JSON.stringify(promptFor(s, { kind: 'open', label: '入场', site: s.site }))
  assert.ok(p.includes(custom.job) && p.includes(custom.aim))
  assert.equal(s.turn, 0)
  assert.ok(legal(s, s.site).length > 1)
  assert.equal(episodes.length, 3)
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
})
test('a remote frame can invent a consequence, witness and novel options, never its own clock', () => {
  const s = start()
  const c: Command = { kind: 'free', label: '把挂号单折成一只纸鹤', site: 'motel' }
  const f = localFrame(s, c)
  const json = {
    ...f,
    headline: '窗台的千纸鹤',
    line: '她把另一张单子压到了玻璃上。',
    fact: '护士留下一张撕开的挂号单',
    actor: '夜班护士',
    site: 'wash',
    minutes: -999,
    options: [
      { label: '查挂号电话', kind: 'search' },
      { label: '把纸鹤寄回去', kind: 'talk' },
    ],
  }
  const parsed = parseFrame(JSON.stringify(json))
  const b = settle(s, c, parsed, 'llm')
  assert.equal(b.scene.actor, '夜班护士')
  assert.equal(b.scene.site, 'wash')
  assert.ok(b.facts.includes(json.fact))
  assert.equal(b.turn, 1)
  assert.ok(b.left < s.left && b.left >= s.left - 12)
  assert.ok(legal(b, 'wash').some((x) => x.label === '把纸鹤寄回去'))
  assert.ok(JSON.stringify(promptFor(b, c)).includes(c.label))
  assert.equal(s.turn, 0)
})
test('malformed model output cannot spend a turn or add an unrestricted outcome', () => {
  const s = start()
  for (const bad of ['{}', 'not JSON', '{"headline":"ok","options":[]}']) assert.throws(() => parseFrame(bad))
  const c: Command = { kind: 'free', label: '随手写个数', site: 'yard' }
  assert.throws(() => parseFrame(JSON.stringify({ ...localFrame(s, c), site: 'not-a-site' })))
  assert.throws(() => settle(s, { ...c, label: '   ' }, localFrame(s, c), 'llm'))
  assert.equal(s.turn, 0)
})
test('save and rewind form two real futures, and never overwrite either sibling', () => {
  const s = start()
  let book = newBook(s, 'main')
  const a = legal(s, s.site)[0],
    b = legal(s, s.site)[1]
  book = append(book, settle(s, a, localFrame(s, a), 'local'), 'choice-a')
  const copy = JSON.stringify(book)
  book = append(fork(book, 'main'), settle(s, b, localFrame(s, b), 'local'), 'choice-b')
  const reloaded = decodeBook(JSON.stringify(book))
  assert.equal(reloaded.nodes.length, 3)
  assert.equal(recall(fork(reloaded, 'choice-a')).history.at(-1)?.action, a.label)
  assert.equal(recall(reloaded).history.at(-1)?.action, b.label)
  assert.equal(decodeBook(copy).nodes.length, 2)
  assert.throws(() => fork(book, 'missing'))
  assert.throws(() => decodeBook('{"nodes":[{}],"version":1}'))
})
test('finite costs, every site works, different goals lead to different worlds', () => {
  const results = new Set()
  for (const ep of episodes)
    for (const role of roles)
      for (const preference of ['protect', 'search', 'reveal', 'hide', 'deal', 'stall']) {
        let s = boot(ep.id, role, 110)
        for (let n = 0; n < 20 && !s.ending; n++) {
          const all = places.flatMap((p) => legal(s, p.id))
          assert.ok(all.length && all.every((a) => a.site))
          const chosen = all.find((a) => a.kind === preference) ?? all[n % all.length]
          const old = s
          s = settle(s, chosen, localFrame(s, chosen), 'local')
          assert.ok(s.left < old.left && s.left >= 0)
          assert.ok(s.history.length === s.turn && s.turn <= 15)
        }
        assert.ok(s.ending)
        assert.ok(reading(s).length)
        results.add(s.ending.title)
        assert.deepEqual(legal(s, s.site), [])
      }
  assert.ok(results.size >= 4)
})

test('trusted facts are never undone by dialogue and actors cannot return after evacuation', () => {
  const s = { ...start(), safe: true }
  const a = legal(s, s.site)[0]
  const f = { ...localFrame(s, a), actor: '莉娅', story: '莉娅从调度柜拿起一串钥匙，递给你。' }
  assert.throws(() => settle(s, a, f, 'llm'), /离开/)
  assert.doesNotMatch(JSON.stringify(promptFor(s, a)), /莉娅/)
  const b = settle(s, a, { ...f, actor: '工头班尼', story: '班尼翻看旧登记册。' }, 'llm')
  assert.ok(b.safe)
})
test('two different leads of the same type survive even in an already searched building', () => {
  const s = start()
  const a = legal(s, s.site).find((x) => x.kind === 'search')!
  const f = localFrame(s, a)
  f.site = s.site
  f.options = [
    { kind: 'search', label: '查看配电箱上的手写字' },
    { kind: 'search', label: '重放结尾那段口哨' },
  ]
  const next = settle(s, a, f, 'llm')
  const choices = legal(next, next.site)
  for (const o of f.options) assert.ok(choices.some((x) => x.label === o.label))
})
test('the opposing side can create pressure, an extra time cost, and a way out', () => {
  const s = { ...start(), pressure: 4 }
  const stall = legal(s, s.site).find((a) => a.kind === 'stall')!
  const cover = legal(s, s.site).find((a) => a.kind === 'hide')!
  const stalled = settle(s, stall, localFrame(s, stall), 'local')
  const stealth = settle(s, cover, localFrame(s, cover), 'local')
  assert.ok(stalled.left < 50 - 7)
  assert.equal(stealth.left, 45)
  assert.ok(stealth.pressure < 4)
})
test('a playable new story can grow from a specific ending without mutating its parent', async () => {
  const { continuation, chapter } = await import('./story.ts')
  let s = start()
  while (!s.ending) {
    const a = legal(s, s.site)[0]
    s = settle(s, a, localFrame(s, a), 'local')
  }
  const base = localFrame(start(), legal(start(), 'radio')[0])
  const sequel = continuation(s, {
    ...base,
    site: 'radio',
    caseFile: {
      title: '迟到的呼叫',
      original: '一盘磁带会被退回寄件人。',
      target: '采访磁带',
      witness: '芮娜',
      job: '实习生',
      risk: '邮车会开走',
      bad: '邮车带走了录音',
      good: '录音已保管',
      after: '第二天，收件人听到了真相。',
    },
  })
  assert.equal(chapter(sequel).title, '迟到的呼叫')
  assert.equal(sequel.turn, 0)
  assert.equal(sequel.left, 50)
  assert.equal(sequel.identity.job, s.identity.job)
  assert.ok(sequel.legacy?.includes(s.ending!.title))
  assert.ok(s.ending)
  const c = legal(sequel, sequel.site)[0]
  assert.match(JSON.stringify(promptFor(sequel, c)), /采访磁带/)
  const parts = append(newBook(s, 'end'), sequel, 'next')
  assert.equal(recall(decodeBook(JSON.stringify(parts))).site, 'radio')
})

test('time, the material footprint and retrieved evidence agree with the clock', async () => {
  const { now } = await import('./story.ts')
  const s = start(),
    a = { kind: 'open' as const, label: '入场', site: s.site }
  const f = { ...localFrame(s, a), story: '磁带四十分钟后送进机器。里面少了七秒。', line: '半小时以后就晚了。' }
  const b = settle(s, a, f, 'llm')
  assert.equal(b.scene.story, '磁带30 分钟后送进机器。里面少了七秒。')
  assert.match(b.scene.line, /30 分钟后/)
  assert.equal(
    now({ ...b, scenario: { ...episodes[0], risk: '三十分钟后房车被压碎，线索消失。' } }),
    '30 分钟后，房车被压碎',
  )
})
test('malformed saves do not reach the renderer, including invalid clothing, missions and forged clues', () => {
  const sample = start()
  const invalid = [
    { pressure: -3 },
    { evidence: [{}] },
    { turn: 0, left: 0 },
    { trust: 9 },
    { identity: { ...custom, tint: 57 } },
    { discoveries: [{ site: 'unknown' }] },
    { ending: { score: 30 } },
    { scene: { ...sample.scene, actor: 7 } },
    { scenario: { target: 'not a whole incident' } },
  ]
  for (const bad of invalid)
    assert.throws(() => decodeBook(JSON.stringify(newBook({ ...sample, ...bad } as State, 'here'))))
})

test('an unexpected action may diverge without pretending to have earned trust', () => {
  const s = start(),
    a: Command = { kind: 'free', label: '把写有节目表的纸飞机放到风里', site: 'motel' }
  const f = { ...localFrame(s, a), intent: 'free' as const, fact: '纸飞机落进一辆灰色轿车' }
  const b = settle(s, a, f, 'llm')
  assert.equal(b.trust, s.trust)
  assert.equal(b.history.at(-1)?.outcome, f.fact)
  assert.ok(b.facts.includes(f.fact))
})
test('the model can deliberately close the material trail early, without rewriting facts retroactively', () => {
  const s = start(),
    a: Command = { kind: 'free', label: '我放弃挽留，让值班员照原定计划继续', site: 'yard' }
  const f = { ...localFrame(s, a), intent: 'release' as const, fact: '房车在原定时间前就消失了' }
  const b = settle(s, a, f, 'llm')
  assert.equal(b.asset, 'lost')
  assert.equal(s.asset, 'pending')
  assert.equal(
    legal(b, 'yard').some((x) => x.kind === 'secure'),
    false,
  )
  assert.equal(
    legal(b, 'yard').some((x) => x.kind === 'stall'),
    false,
  )
})
test('a named clue is put in the right location even when the next speaker is elsewhere', () => {
  const s = start(),
    a = { kind: 'open' as const, label: '入场', site: 'yard' as const }
  const f = {
    ...localFrame(s, a),
    site: 'yard',
    find: { kind: 'photo', title: '旅馆前台的相片', meaning: '相片上的人穿着红雨衣' },
  }
  const b = settle(s, a, parseFrame(JSON.stringify(f)), 'llm')
  assert.equal(b.scene.find?.site, 'motel')
})
test('an expired pledge raises pressure and a trip to its location can fulfill it', () => {
  const s = start(),
    begin = { kind: 'talk' as const, label: '借人情', site: s.site }
  const f = { ...localFrame(s, begin), offer: '交付票根', site: 'radio' as const, fallout: '漏了风声' }
  const b = settle(s, begin, f, 'llm')
  const repay = legal(b, 'radio').find((a) => a.label.includes('交付票根'))!
  const good = settle(b, repay, localFrame(b, repay), 'local')
  assert.equal(good.paid, 1)
  assert.equal(good.pledge, undefined)
  const c = settle(b, begin, localFrame(b, begin), 'local')
  const late = settle(c, begin, localFrame(c, begin), 'local')
  assert.equal(late.strikes, 1)
  assert.ok(late.history.at(-1)?.news.includes('漏了风声'))
})

test('a visual direction persists across turns and is scoped to a timeline', () => {
  const s = start(),
    a: Command = { kind: 'free', site: 'motel', label: '在旅馆搭起临时露天放映棚' }
  const direction = { kind: 'screen', site: 'motel', tone: 'cool', caption: '今晚放映' }
  const f = parseFrame(JSON.stringify({ ...localFrame(s, a), staging: direction }))
  const b = settle(s, a, f, 'llm')
  assert.deepEqual(b.sets?.motel, direction)
  const c = settle(b, a, { ...f, staging: undefined }, 'llm')
  assert.deepEqual(c.sets?.motel, direction)
  const d = settle(c, a, { ...f, staging: { ...direction, kind: 'clear', site: 'motel', tone: 'cool' } }, 'llm')
  assert.equal(d.sets?.motel, undefined)
  assert.deepEqual(b.sets?.motel, direction)
  assert.equal(s.sets, undefined)
  assert.match(JSON.stringify(promptFor(b, a)), /今晚放映/)
})
test('unknown kinds of scenery and unbounded strings never get passed to the renderer', () => {
  const s = start(),
    a = legal(s, s.site)[0]
  const bad = parseFrame(
    JSON.stringify({ ...localFrame(s, a), staging: { kind: 'run', caption: 'no', site: 'yard' } }),
  )
  assert.equal(bad.staging, undefined)
  const safe = parseFrame(
    JSON.stringify({ ...localFrame(s, a), staging: { kind: 'sign', caption: 'x'.repeat(200), site: 'yard' } }),
  )
  assert.ok(safe.staging!.caption.length <= 16)
})

test('projection described in a valid model narrative still reaches the street if markup is absent', () => {
  const s = start(),
    a: Command = { kind: 'free', site: 'diner', label: '我架起放映机，播放《来自北方》的胶片。' }
  const f = { ...localFrame(s, a), story: '银幕亮了，围观者渐渐安静下来。', intent: 'free' as const }
  const b = settle(s, a, f, 'llm')
  assert.equal(b.sets?.diner?.kind, 'screen')
  assert.equal(b.sets?.diner?.pattern, 'film')
  assert.equal(b.sets?.diner?.caption, '来自北方')
  assert.equal(settle(s, a, { ...f, story: '放映机没有启动，大家各自回家了。' }, 'llm').sets?.diner, undefined)
})

test('ending comparison names the first different decision instead of the most recent one', async () => {
  const { comparePaths } = await import('./story.ts')
  const s = start()
  const a = legal(s, s.site)[0],
    b = legal(s, s.site)[1]
  const ma = settle(s, a, localFrame(s, a), 'local'),
    mb = settle(s, b, localFrame(s, b), 'local')
  let book = append(newBook(s, 'root'), ma, 'a')
  const aa = legal(ma, ma.site)[0]
  book = append(book, settle(ma, aa, localFrame(ma, aa), 'local'), 'aa')
  book = append(fork(book, 'root'), mb, 'b')
  const result = comparePaths(book, 'aa', 'b')
  assert.equal(result.at.id, 'root')
  assert.equal(result.left, a.label)
  assert.equal(result.right, b.label)
})
test('public evidence comes from actual items found; a contradictory AI guess cannot change it', () => {
  const s = { ...start(), left: 6, evidence: ['讲座门票', '重叠的脚印'] }
  const c: Command = { kind: 'reveal', site: 'radio', label: '把线索公开' }
  const n = settle(s, c, localFrame(s, c), 'local')
  assert.match(n.ending!.body, /讲座门票.*重叠的脚印/)
  assert.doesNotMatch(n.ending!.body, /报案时间/)
})
test('existing signs keep their wording until someone actually changes them', () => {
  const s = start()
  const a: Command = { kind: 'free', site: 'motel', label: '我挂起新招牌' }
  const f = {
    ...localFrame(s, a),
    staging: { kind: 'sign' as const, site: a.site, tone: 'warm' as const, caption: '热饭' },
  }
  const b = settle(s, a, f, 'llm')
  const g = { ...f, story: '司机给家里打了一通电话。', staging: { ...f.staging, caption: '电话' } }
  const next = settle(b, { ...a, label: '拨电话' }, g, 'llm')
  assert.equal(next.sets?.motel?.caption, '热饭')
  assert.equal(settle(next, { ...a, label: '把招牌换成电话两个字' }, g, 'llm').sets?.motel?.caption, '电话')
})
