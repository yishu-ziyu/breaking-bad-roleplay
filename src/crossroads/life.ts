import { updateStreet, streetRecord, traces } from './changes.ts'
import type { Trace } from './changes.ts'
import { looks, moods, kinds, isLook, availableLook } from './ensemble.ts'
import type { Mood, PropKind } from './ensemble.ts'
import { check, object, integer, words, list, member, distinct, clip, type Dict } from './data.ts'
import { isSite, place, places } from './setting.ts'
import type { Site } from './setting.ts'

export const LIFE_VERSION = 2
export const maxCast = 9
export const maxProps = 12
export const inputLimit = 560
export type Opening = { kind: 'open'; text: string; look?: number }
export const actions = ['act', 'call', 'aside', 'go', 'wait', 'later', 'join'] as const
export type Action = { kind: (typeof actions)[number]; text: string; to?: string; item?: string }
export type ChangeRole = { kind: 'switch'; text: string; to: string }
export type Decision = Action | ChangeRole | Opening
export type Actor = {
  id: string
  name: string
  role: string
  look: number
  at: Site
  status: 'active' | 'away' | 'lost'
  want: string
  blind: string
  voice: string
  knows: string
  plan: string
  memory: string[]
  // A mid-story arrival is their own starting point. Items already inside
  // someone else's pocket don't become visible by changing perspectives.
  origin?: string
  unseen?: string[]
  // Separate audiences keep one confidence from leaking into the next encounter.
  heard?: string[][]
  planFor?: string[]
  wantFor?: string[]
}
export type Prop = { id: string; label: string; kind: PropKind; owner: string; known?: string[] }
export type Shot = { who: string; move: string; line: string; mood: Mood; remote: boolean }
export type Scene = { place: string; shots: Shot[]; change: string; options: string[]; privateFor?: string[] }
// A promise can outlast a scene, a change of perspective or a long silence.
// The people who heard it travel with the memory; this isn't a city bulletin.
export type Echo = { turn: number; known: string[]; text: string; implied?: true; confidential?: true }
const maxEcho = 16
const retiredLimit = 60
export type Life = {
  street?: Trace[]
  seed: string
  title: string
  date: string
  minute: number
  lead: string
  weather: string
  cast: Actor[]
  props: Prop[]
  scene: Scene
  past: string[]
  ended: boolean
  turn: number
  ripple?: string
  course?: string
  settled?: string
  echo?: Echo[]
  gone?: string[]
}
const personID = (v: unknown) => {
  const id = words(v, 12)
  check(
    /^[a-z][a-z0-9_]{0,11}$/.test(id) && !isSite(id) && id !== 'gone' && id !== 'scene' && id !== 'new',
    '人物代号不完整。',
  )
  return id
}
function day(v: unknown) {
  const canonical = words(v, 10).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  check(canonical, '日期不成立。')
  const s = canonical[1] + '-' + canonical[2].padStart(2, '0') + '-' + canonical[3].padStart(2, '0')
  const date = new Date(s + 'T00:00:00Z')
  check(
    isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === s &&
      date.getUTCFullYear() >= 1900 &&
      date.getUTCFullYear() < 3000,
    '日期不成立。',
  )
  return s
}
function time(v: unknown) {
  const m = words(v, 8)
    .replace('：', ':')
    .match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  check(m, '当下的时间不完整。')
  return +m[1] * 60 + +m[2]
}
export function moment(w: Pick<Life, 'date' | 'minute'>) {
  const iso = new Date(Date.parse(w.date + 'T00:00:00Z') + 60000 * w.minute).toISOString()
  return { day: iso.slice(0, 10), clock: iso.slice(11, 16) }
}
export function dateText(w: Life) {
  const { day, clock } = moment(w)
  const [y, m, d] = day.split('-')
  return y + ' 年 ' + Number(m) + ' 月 ' + Number(d) + ' 日  ' + clock
}
function site(v: unknown) {
  check(isSite(v), '场景里出现了未知的街区。')
  return v
}
const status = (v: unknown) => member(v, ['active', 'away', 'lost'] as const)
function readers(value: unknown) {
  const group = list(value, maxCast).map(personID)
  distinct(group)
  return group
}
function castMember(v: unknown, saved = false, arrival?: string): Actor {
  const c = object(v)
  const origin = arrival ?? (saved && c.origin !== undefined ? words(c.origin, inputLimit) : undefined)
  const complete = origin === undefined
  const echoed =
    !saved && typeof c.look === 'string' ? c.look.match(/^([0-9]{1,2})[ .、:：-]*[男女]/)?.[1] : undefined
  const look = integer(echoed ?? c.look, 0, looks.length - 1)
  return {
    id: personID(c.id),
    name: words(c.name, 26),
    role: words(c.role, 45),
    look,
    at: site(c.at),
    status: status(saved ? c.status : 'active'),
    want: words(c.want, 114, complete),
    blind: words(c.blind, 116, complete),
    voice: words(c.voice, 85, complete),
    knows: words(c.knows, complete ? 200 : inputLimit, complete) || origin || '',
    plan: words(c.plan, 146, !saved && complete),
    memory: saved ? list(c.memory, 12).map((x) => words(x, 800)) : [],
    ...(origin !== undefined ? { origin } : {}),
    ...(saved && c.unseen !== undefined ? { unseen: list(c.unseen, maxProps).map(propID) } : {}),
    ...(saved && c.heard ? { heard: list(c.heard, 12).map(readers) } : {}),
    ...(saved && c.planFor ? { planFor: readers(c.planFor) } : {}),
    ...(saved && c.wantFor ? { wantFor: readers(c.wantFor) } : {}),
  }
}
function castCheck(cast: Actor[], lead: string) {
  check(cast.length >= 2 && cast.length <= maxCast)
  distinct(cast.map((c) => c.id))
  distinct(cast.map((c) => c.name))
  for (const c of cast) {
    if (c.origin !== undefined) check(c.id !== 'p')
    if (c.unseen) {
      check(c.origin)
      distinct(c.unseen)
    }
    if (c.heard) check(c.heard.length === c.memory.length)
    for (const ids of [...(c.heard || []), c.planFor || [], c.wantFor || []])
      check(ids.every((id) => cast.some((person) => person.id === id)) && (!ids.length || ids.includes(c.id)))
  }
  check(
    cast.some((c) => c.id === lead && c.status === 'active'),
    '找不到正在扮演的人。',
  )
}
export function actor(w: Pick<Life, 'cast' | 'lead'>, id = w.lead) {
  const who = w.cast.find((c) => c.id === id)
  check(who, '没有遇到这个人。')
  return who
}
function owner(v: unknown, cast: Actor[]) {
  check(typeof v === 'string' && (isSite(v) || cast.some((c) => c.id === v)), '东西去了一个没人知道的地方。')
  return v
}
const propID = (v: unknown) => {
  const s = words(v, 20)
  check(/^[a-zA-Z0-9_-]+$/.test(s), '物件标记不完整。')
  return s
}
function handoff(from: string, to: string, before: Life, after: Actor[], item: Dict, minutes: number) {
  // People can leave after handing something over, or meet there on arrival.
  // An explicit delivery is possible too, e.g. a parcel sent across town.
  const locations = (holder: string) =>
    isSite(holder)
      ? [holder]
      : [...before.cast, ...after].filter((c) => c.id === holder && c.status === 'active').map((c) => c.at)
  const a = locations(from),
    b = locations(to)
  check(
    a.length && b.length && (a.some((v) => b.includes(v)) || (minutes > 0 && words(item.via, 100, false))),
    '这件东西是怎么送到的，前后说不通。',
  )
}
function witnesses(v: unknown, cast: Actor[]) {
  const known = list(v, maxCast, 1).map(personID)
  distinct(known)
  check(known.every((id) => cast.some((c) => c.id === id)))
  return known
}
function updateProps(
  old: Prop[],
  updates: unknown,
  cast: Actor[],
  before?: Life,
  minutes = 0,
  privateTo?: string[],
  saved = false,
) {
  let next = old.slice()
  const used: string[] = []
  for (const v of list(updates, maxProps)) {
    const item = object(v),
      id = propID(item.id)
    const was = old.find((p) => p.id === id)
    used.push(id)
    if (was) {
      if (item.owner === was.owner && !item.from && !item.reveal && (!item.label || item.label === was.label))
        continue
      check(item.from === was.owner, '物件原来在谁手里，和前文对不上。')
      if (item.owner === 'gone') next = next.filter((p) => p.id !== id)
      else {
        const dest = owner(item.owner, cast)
        if (before && dest !== was.owner) handoff(was.owner, dest, before, cast, item, minutes)
        next = next.map((p) =>
          p.id === id
            ? {
                id,
                kind: p.kind,
                owner: dest,
                label: words(item.label || p.label, 42),
                ...(p.known && p.owner === dest && item.reveal !== true ? { known: p.known } : {}),
              }
            : p,
        )
      }
    } else {
      check(!before?.gone?.includes(id), '这件东西已经不在了。')
      check(!item.from || item.from === 'new', '这件东西还没出现。')
      const kind =
        typeof item.kind === 'string' && kinds.includes(item.kind as PropKind)
          ? (item.kind as PropKind)
          : 'other'
      const known = saved && item.known != null ? witnesses(item.known, cast) : undefined
      next.push({
        id,
        label: words(item.label, 42),
        owner: owner(item.owner, cast),
        kind,
        ...(known ? { known } : {}),
      })
    }
  }
  distinct(used)
  distinct(next.map((p) => p.label))
  check(next.length <= maxProps)
  if (privateTo) {
    next = next.map((p) =>
      used.includes(p.id)
        ? { ...p, known: [...new Set([...privateTo, ...(isSite(p.owner) ? [] : [p.owner])])] }
        : p,
    )
  }
  return next
}
const textList = (v: unknown, n: number, length: number) => list(v, n).map((l) => words(l, length))
function scene(
  input: unknown,
  cast: Actor[],
  lead: string,
  act?: Action,
  before?: Life,
  saved = false,
): Scene {
  const r = object(input)
  const self = actor({ cast, lead })
  const takes = list(r.shots, 6, 1).map(object)
  // Ignore a model's attempt to put language or a decision in the player's
  // mouth. A silent setting shot need not contain a speaking character.
  const shots = takes.flatMap((s) => {
    let who = !s.who || s.who === '-' || s.who === 'scene' ? '' : personID(s.who)
    if (!saved && who === lead) {
      const description = words(s.move, 220, false)
      if (s.line || takes.length > 1 || description.includes(self.name) || /^[你我]/u.test(description))
        return []
      who = ''
    }
    let move = words(s.move, 220, false)
    let line = words(s.line, 180, false)
    // On arrival the provider may describe a one-off voice without creating
    // a role. Keep its authored words as ambience; never invent a biography
    // or grant this voice ownership, knowledge or a playable persona.
    if (
      !saved &&
      who &&
      move &&
      line &&
      !s.remote &&
      (act?.kind === 'go' || act?.kind === 'later') &&
      !cast.some((c) => c.id === who)
    ) {
      who = ''
      move = words(move + '“' + line + '”', 220)
      line = ''
    }
    const face = who ? actor({ cast, lead }, who) : null
    // A radio bulletin can be audible without adding an anonymous actor.
    if (!saved && !who && line && s.remote === true) {
      move = words((move ? move + '　' : '') + line, 220)
      line = ''
    }
    check(move || line, '这一幕什么都没发生。')
    check(!line || who, '有一句话不知道是谁说的。')
    check(!line || who !== lead, '模型替你说了没有说过的话。')
    const heard =
      !saved &&
      (s.mood === 'phone' ||
        /(?:听筒|免提|电话|手机|对讲机|扬声器|座机|话筒|短信)(?:里|那头|中|另一头|上传来|那边|传出)/u.test(
          move,
        ))
    const remote = !!who && (s.remote === true || heard || (act?.kind === 'call' && act.to === who))
    if (face && !saved) {
      check(!line || face.status !== 'lost', '已经离开的人无法再说话。')
      const wasThere = before && act?.kind !== 'go' && inRoom(before).some((c) => c.id === who)
      const isHere = face.at === self.at && face.status === 'active'
      if (act?.kind === 'join') check(isHere && !remote, '新来的人只能看见此刻就在眼前的人。')
      if (act?.kind === 'aside') check(act.to === who && !remote, '旁人不该听到这次私谈。')
      if (act?.kind === 'call' && who === act.to)
        check(!line || r.delivered !== false, '没接通的电话里不该有回答。')
      if (act?.kind !== 'later')
        check(remote || wasThere || isHere, '对方此刻不在场。可以重试，或主动联系对方。')
    }
    const mood = moods.includes(s.mood as Mood) ? (s.mood as Mood) : 'still'
    return [{ who, move, line, mood, remote }]
  })
  check(shots.length, '对方还没作出反应。')
  const joining = act?.kind === 'join'
  const options =
    act?.kind === 'later'
      ? []
      : saved
        ? textList(r.options, 5, 154)
        : (Array.isArray(r.options) ? r.options : [])
            .filter((s): s is string => typeof s === 'string' && s.length <= 154 && !!s.trim())
            .slice(0, 5)
            .map((s) => s.trim())
  // The history caption is metadata, not a precondition for playing a valid
  // scene. Providers sometimes leave it empty; reuse an actual shot.
  const caption = words(r.change, 148, saved) || clip(shots[0].move || shots[0].line, 148).trimEnd()
  return {
    place: words(r.place, 46, !joining) || place(self.at).title,
    shots,
    change: caption,
    options: [...new Set(options)],
    ...(saved && r.privateFor ? { privateFor: witnesses(r.privateFor, cast) } : {}),
  }
}
function addCast(old: Actor[], incoming: unknown, choice?: number) {
  const cast = old.slice()
  // A player's manual casting choice always wins.
  const extras = list(incoming, maxCast).map((v) => castMember(v))
  if (!old.length) extras.sort((a, b) => Number(b.id === 'p') - Number(a.id === 'p'))
  for (const c of extras) {
    const requested = c.id === 'p' && isLook(choice) ? choice : c.look
    const look = availableLook(
      requested,
      cast.map((a) => a.look),
    )
    cast.push({ ...c, look: look < 0 ? requested : look })
  }
  return cast
}
function fixPlayerName(idea: Opening, cast: Actor[]) {
  const player = cast[0]
  if (!['我', '你', '玩家', '主角', '自己', '你自己', '您'].includes(player.name)) return
  // Some providers use “you” where an actual name was requested. This is
  // only a display repair: never assign a profession, motive, or history.
  const given = idea.text.match(
    /(?:^|[，。！？；\s])(?:我叫|我的名字是)\s*([\p{L}·_-]{1,22})(?=[，。！？；\s]|$)/u,
  )?.[1]
  const names =
    player.look % 2 === 0
      ? ['茱莉亚', '玛拉', '罗莎', '黛比', '爱琳', '妮可', '伊芙', '伊莲', '莉兹']
      : ['卢卡斯', '埃里克', '丹尼', '本尼', '卡洛斯', '莫里斯', '乔', '迪恩', '亚伦']
  const clean = given || names.find((name) => cast.every((p) => p.name !== name))
  check(clean, '还没有取好名字。')
  player.name = clean
  for (const c of cast.slice(1)) {
    for (const key of ['role', 'want', 'blind', 'knows', 'plan', 'voice'] as const) {
      const full = c[key].replace(/你(?!们)/gu, clean)
      if (full.length <= { role: 45, want: 114, blind: 116, knows: 200, plan: 146, voice: 85 }[key])
        c[key] = full
    }
  }
}
function fitGenerations(cast: Actor[], manual?: number) {
  // Correct obvious parent/child age inversions at casting time only. A
  // deliberate appearance from the player still takes precedence.
  const age = (n: number) => '二三四五六'.indexOf(looks[n][2])
  const available = (person: Actor, cap: (age: number) => boolean) => {
    if (person.id === 'p' && isLook(manual)) return
    const proposed = looks.findIndex(
      (label, n) => label[0] === looks[person.look][0] && cap(age(n)) && !cast.some((c) => c.look === n),
    )
    if (proposed >= 0) person.look = proposed
  }
  for (const c of cast) {
    const related = cast.find((p) => p !== c && c.role.startsWith(p.name + '的'))
    if (!related) continue
    const tie = c.role.slice(related.name.length + 1)
    const parent = /^(父亲|母亲|爸爸|妈妈)/.test(tie) ? c : /^(儿子|女儿)/.test(tie) ? related : undefined
    if (!parent) continue
    const child = parent === c ? related : c
    if (age(parent.look) - age(child.look) < 2)
      available(parent, (n) => n >= Math.max(3, age(child.look) + 2))
    if (age(parent.look) - age(child.look) < 2) available(child, (n) => n <= age(parent.look) - 2)
  }
}
function remember(c: Actor, text: string, readers?: string[]) {
  if (!text || c.memory.at(-1) === text) return
  const next = [...c.memory, clip(text, 800).trimEnd()]
  if (c.heard || readers) {
    const groups = [...(c.heard || c.memory.map(() => [])), readers || []]
    c.heard = groups.length <= 12 ? groups : [groups[0], groups[1], ...groups.slice(-10)]
  }
  // Preserve the initial impressions even after a lengthy absence.
  c.memory = next.length <= 12 ? next : [next[0], next[1], ...next.slice(-10)]
}
function appendSign(w: Life, s: string) {
  const all = [...w.past, s]
  return all.length <= 26 ? all : [...all.slice(0, 4), ...all.slice(-22)]
}
function readEcho(v: unknown, turn: number, cast: Actor[]) {
  const entries = list(v, maxEcho).map((value) => {
    const note = object(value)
    const known = witnesses(note.known, cast)
    return {
      turn: integer(note.turn, 0, turn),
      known,
      text: words(note.text, 130),
      ...(note.implied === true ? { implied: true as const } : {}),
      ...(note.confidential === true ? { confidential: true as const } : {}),
    }
  })
  distinct(entries.map((e) => e.turn))
  return entries
}
function keepEcho(w: Life, response: Dict, known: string[], followedBy: string, privateExchange: boolean) {
  const note = words(response.keep, 130, false)
  const pay = response.pay
  const settled = typeof pay === 'number' || (typeof pay === 'string' && /^\d+$/.test(pay)) ? Number(pay) : -1
  const pending = (w.echo || []).filter((e) => e.turn !== settled || !e.known.includes(w.lead))
  if (note && !pending.some((e) => e.text === note))
    pending.push({
      turn: w.turn + 1,
      known,
      text: note,
      ...(privateExchange ? { confidential: true as const } : {}),
    })
  else if (!note && followedBy) {
    // Keep the lead's own wording when another person changed course,
    // without making a private intention common knowledge.
    pending.push({
      turn: w.turn + 1,
      known: [w.lead],
      text: followedBy,
      implied: true,
      ...(privateExchange ? { confidential: true as const } : {}),
    })
  }
  if (pending.length > maxEcho) {
    const incidental = pending.findIndex((e) => e.implied)
    pending.splice(incidental >= 0 ? incidental : 0, 1)
  }
  return pending
}
export function createLife(idea: Opening, response: unknown): Life {
  const opening = object(response)
  const cast = addCast([], opening.cast, idea.look)
  castCheck(cast, 'p')
  fixPlayerName(idea, cast)
  fitGenerations(cast, idea.look)
  distinct(cast.map((c) => c.name))
  const first = scene(opening, cast, 'p')
  const lead = cast[0]
  check(
    cast.some((c) => c.id !== 'p' && c.at === lead.at) || first.shots.some((s) => s.remote),
    '开场缺一位能回应你的人。',
  )
  const known = cast.filter((c) => c.at === lead.at)
  for (const c of known)
    remember(c, c === lead ? first.change : first.change.replace(/你(?!们)/gu, lead.name))
  const keep = words(opening.keep, 130, false)
  const course = words(opening.course, 156, false)
  const echo = keep ? [{ turn: 0, known: known.map((c) => c.id), text: keep }] : []
  return {
    title: words(opening.title, 30),
    seed: words(idea.text, inputLimit),
    date: day(opening.date),
    weather: words(opening.weather, 195),
    lead: 'p',
    minute: time(opening.clock),
    cast,
    props: updateProps([], opening.props, cast),
    scene: first,
    past: [first.change],
    ...traces(updateStreet([], opening.street, 0)),
    ended: false,
    turn: 0,
    echo,
    gone: [],
    ...(course ? { course } : {}),
  }
}
export function inRoom(w: Life) {
  const self = actor(w)
  return w.cast.filter((c) => c.id !== self.id && c.status === 'active' && c.at === self.at)
}
export function canJoin(w: Life) {
  return !w.ended && w.cast.length < maxCast && looks.some((_, i) => !w.cast.some((c) => c.look === i))
}

const normalLabel = (v: string) =>
  v
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s“”"'‘’「」]/gu, '')
// The model nominates portable things, never a fixed list of rewards. Preserve
// the player's own wording and check the whole clause so a clipped source
// cannot turn “I wish I had …” into “I had …”.
function broughtAlong(origin: string, label: string, quote: unknown) {
  const text = normalLabel(origin),
    objectName = normalLabel(label)
  if (!objectName || !text.includes(objectName)) return false
  if (quote != null) {
    if (typeof quote !== 'string') return false
    const excerpt = normalLabel(quote)
    if (!text.includes(excerpt) || !excerpt.includes(objectName)) return false
  }
  return text.split(/[。！？!?；;，,\n]/u).some((clause) => {
    const at = clause.indexOf(objectName)
    if (at < 0) return false
    const before = clause.slice(0, at)
    const after = clause.slice(at + objectName.length)
    if (
      /(?:希望|想要|想带|想拿|想买|想找|要是|如果|假如|打算|计划|准备去|等到|渴望|梦想|没有|没带|不带|还没|并未|忘了|忘带|丢了|弄丢|wish|wouldlike|wantto|forgot|without)/u.test(
        before,
      )
    )
      return false
    if (/^(?:还在家|已经丢|不在我|不在身|忘在|落在)/u.test(after)) return false
    const holding =
      /(?:随身|携带|身上|手[里上中]|[带拿提捏背拎挎揣抱藏放攥捧夹握捎佩戴][着了来在有]|[口衣]袋|包[里中]|兜里|怀[里中]|我有|我带|我拿|我正背|ihave|icarry|ibrought|inmypocket)/u.exec(
        clause,
      )
    if (!holding) return false
    if (holding.index > at) return /(?:在我|由我|被我|在自己|inmypocket)/u.test(after)
    const subject = clause.slice(0, holding.index)
    if (/(?:找个|找一|盼着|等着|看见|遇到|别人|[他她]们?)$/u.test(subject)) return false
    return (
      subject.startsWith('我') ||
      subject.startsWith('本人') ||
      /^(?:今天|当时|还|已|已经|刚才|正|又|也|出门时|现在|来时)*$/u.test(subject)
    )
  })
}

// Shared by live joining and archive verification. Mint ids ourselves; a
// provider cannot repurpose another person's object or revive a retired id.
export function joinInventory(w: Life, who: Actor, candidates: unknown): Prop[] {
  const next = w.props.slice()
  if (!who.origin || !Array.isArray(candidates)) return next
  const taken = new Set([...w.props.map((p) => p.id), ...(w.gone || [])])
  const labels = new Set(w.props.map((p) => normalLabel(p.label)))
  const capacity = Math.min(maxProps, next.length + 2)
  let index = 1
  for (const value of candidates.slice(0, maxProps)) {
    if (next.length >= capacity) break
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    const item = value as Dict
    if (item.owner !== who.id || item.from || typeof item.label !== 'string') continue
    const label = item.label.trim()
    if (
      !label ||
      label.length > 42 ||
      labels.has(normalLabel(label)) ||
      !broughtAlong(who.origin, label, item.source)
    )
      continue
    const kind = kinds.includes(item.kind as PropKind) ? (item.kind as PropKind) : 'other'
    let id: string
    do {
      id = 'carry' + (w.turn + 1).toString(36) + '_' + index++
    } while (taken.has(id))
    labels.add(normalLabel(label))
    next.push({ id, label, owner: who.id, kind, known: [who.id] })
  }
  return next
}

function joinLife(w: Life, command: Action, r: Dict): Life {
  // Project only the newcomer and what they see. No time passes and no
  // generated edit, news item or transfer is allowed to revise this instant.
  const [member] = list(r.cast, 1, 1)
  const origin = words(command.text, inputLimit)
  const newcomer = castMember(member, false, origin)
  fixPlayerName({ kind: 'open', text: origin }, [newcomer])
  const identity = (name: string) => name.normalize('NFKC').replace(/\s+/gu, '').toLowerCase()
  check(
    !w.cast.some((c) => c.id === newcomer.id || identity(c.name) === identity(newcomer.name)),
    '这位人物已经在故事里了。可以直接改演，或换个名字加入。',
  )
  const taken = w.cast.map((c) => c.look)
  const appearance = availableLook(newcomer.look, taken)
  newcomer.look = appearance < 0 ? looks.findIndex((_, i) => !taken.includes(i)) : appearance
  const unseen = w.props.filter((p) => !isSite(p.owner)).map((p) => p.id)
  if (unseen.length) newcomer.unseen = unseen
  const cast = [...w.cast, newcomer]
  castCheck(cast, newcomer.id)
  const first = scene(r, cast, newcomer.id, command)
  first.privateFor = [newcomer.id]
  remember(newcomer, first.change, [newcomer.id])
  const props = joinInventory(w, newcomer, r.props)
  return { ...w, lead: newcomer.id, turn: w.turn + 1, cast, props, scene: first }
}

export function checkAction(w: Life, command: Action) {
  check(!w.ended, '这条人生已写到尾声。可从之前的任一刻重新出发。')
  member(command.kind, actions)
  words(command.text, inputLimit)
  if (command.kind === 'join') {
    check(command.item === undefined && command.to === undefined, '新身份需要独立的自述。')
    check(canJoin(w), '这条人生的角色已满，可以改演已有的人。')
    return
  }
  if (command.kind === 'aside' || command.kind === 'call') {
    const other = actor(w, command.to || 'missing')
    check(other.id !== w.lead && other.status === 'active', '他现在不在。')
    if (command.kind === 'aside') check(inRoom(w).includes(other), '只有在场的人才能听见悄悄话。')
  } else if (command.kind === 'go') site(command.to)
  if (command.item)
    check(
      through(w).props.some((p) => p.id === command.item),
      '这件东西已经不在这里了。',
    )
}
export function live(w: Life, command: Action, response: unknown): Life {
  checkAction(w, command)
  const r = object(response)
  if (command.kind === 'join') return joinLife(w, command, r)
  const cast = addCast(
    w.cast.map((c) => ({ ...c, memory: [...c.memory] })),
    r.cast,
  )
  const priv = command.kind === 'call' || command.kind === 'aside'
  if (priv && r.delivered != null) check(typeof r.delivered === 'boolean')
  const delivered = priv && r.delivered !== false
  const confidential = priv ? (delivered ? [w.lead, command.to!] : [w.lead]) : undefined
  const self = actor({ cast, lead: w.lead })
  // Acting disposes of our tentative plan. Don't resurrect it when another
  // player takes this character back. Only a newly authored intention can replace it.
  self.plan = ''
  delete self.planFor
  if (command.kind === 'go') self.at = site(command.to)
  else if (command.kind === 'act') {
    if (isSite(r.at)) self.at = r.at
    else if (typeof r.place === 'string') {
      // A freeform turn can arrive somewhere new midway through a sentence.
      // Use a named destination in the returned location only when the cast
      // independently confirms that someone is physically there.
      const siteName = words(r.place, 46).replaceAll(' ', '')
      const confirmed = places.filter(
        (u) =>
          siteName.includes(u.title.replaceAll(' ', '')) &&
          cast.some(
            (person) =>
              person.at === u.id &&
              person.id !== w.lead &&
              person.status === 'active' &&
              list(r.shots, 6, 1).some(
                (take) => object(take).who === person.id && object(take).remote !== true,
              ),
          ),
      )
      if (confirmed.length === 1) self.at = confirmed[0].id
    }
  }
  const edited: string[] = []
  const told = new Set<string>()
  for (const x of list(r.edits, maxCast)) {
    const part = object(x)
    const id = personID(part.id)
    edited.push(id)
    const c = actor({ cast, lead: w.lead }, id)
    check(c.status !== 'lost', '不能改写已经结束的人生。')
    if (part.at) c.at = site(part.at)
    if (part.status) c.status = status(part.status)
    if (!priv && part.role != null && part.role !== '') c.role = words(part.role, 45)
    if (part.plan) {
      const fresh = words(part.plan, 146)
      if (id !== w.lead || fresh !== actor(w).plan) {
        c.plan = fresh
        if (confidential?.includes(id)) c.planFor = confidential
        else delete c.planFor
      }
    }
    if (part.want) {
      c.want = words(part.want, 114)
      if (confidential?.includes(id)) c.wantFor = confidential
      else delete c.wantFor
    }
    if (part.learned) {
      const learned = words(part.learned, 230)
      if (priv && id !== w.lead && (!delivered || id !== command.to)) {
        // Independent events may happen during a call. A third party cannot
        // acquire a verbatim copy of the private message as a side effect.
        check(!learned.includes(command.text.trim()), '有人听到了不该听到的私话。')
        if (id === command.to) continue
      }
      told.add(id)
      remember(
        c,
        confidential?.includes(id) ? '（私下）' + learned : learned,
        confidential?.includes(id) ? confidential : undefined,
      )
    }
  }
  distinct(edited)
  castCheck(cast, w.lead)
  if (command.kind === 'go') check(self.at === command.to, '实际到达的位置与选择不符。')
  if (command.kind === 'wait' || priv) check(self.at === actor(w).at, '这次行动不需要换地方。')
  const minutes = integer(r.minutes, ['wait', 'go', 'later'].includes(command.kind) ? 1 : 0, 5259600)
  const minute = w.minute + minutes
  check(minute < 400000000)
  const frame = scene(r, cast, w.lead, command, w)
  if (confidential) frame.privateFor = confidential
  check(
    frame.change !== w.scene.change || JSON.stringify(frame.shots) !== JSON.stringify(w.scene.shots),
    '这一幕原样重复了。',
  )
  const known = new Set([self.id])
  if (delivered) known.add(command.to!)
  if (!priv) {
    for (const shot of frame.shots) if (shot.who) known.add(shot.who)
  }
  // Memorise what happened, not what the player was thinking of doing.
  // A receiver's account of words spoken comes before the raw command:
  // “I lie to her” is not part of the sentence that the other person heard.
  for (const id of known) {
    const c = actor({ cast, lead: w.lead }, id)
    if (id !== self.id && told.has(id)) {
      const said = frame.shots
        .filter((s) => s.who === id && s.line)
        .map((s) => s.line)
        .join(' ')
      if (said) {
        const i = c.memory.length - 1
        c.memory[i] = clip(c.memory[i] + '　' + c.name + '：“' + said + '”', 800).trimEnd()
      }
      continue
    }
    if (id === self.id || delivered) {
      const sender = priv ? '（私下）' + self.name + '对' + actor(w, command.to).name : self.name
      remember(c, sender + '：' + command.text + ' → ' + frame.change, confidential)
    } else if (!frame.shots.some((s) => s.who === id && s.remote))
      remember(c, frame.change.replace(/你(?!们)/gu, self.name))
  }
  const props = updateProps(w.props, r.props, cast, w, minutes, priv ? [...known] : undefined)
  const shown = new Set(
    list(r.props, maxProps)
      .map(object)
      .filter((item) => item.reveal === true)
      .map((item) => item.id),
  )
  for (const old of w.cast) {
    const now = actor({ cast, lead: w.lead }, old.id)
    if (now.unseen) {
      const stillHidden = now.unseen.filter((id) => {
        const prop = props.find((p) => p.id === id)
        if (!prop || prop.owner === now.id) return false
        if (priv && !confidential?.includes(now.id)) return true
        return !shown.has(id) && prop.owner === w.props.find((p) => p.id === id)?.owner
      })
      if (stillHidden.length) now.unseen = stillHidden
      else delete now.unseen
    }
    if (!now.plan || (now.plan !== old.plan && now.status !== 'lost')) continue
    const changedHands =
      w.props.some((p) => p.owner === now.id && props.find((x) => x.id === p.id)?.owner !== now.id) ||
      props.some((p) => p.owner === now.id && w.props.find((x) => x.id === p.id)?.owner !== now.id)
    if (
      changedHands ||
      now.role !== old.role ||
      now.status !== old.status ||
      now.status === 'lost' ||
      minutes >= 1440 ||
      (!w.settled && !priv && (r.settled || r.ripple))
    ) {
      now.plan = ''
      delete now.planFor
    }
  }
  const disposed = w.props.filter((p) => !props.some((v) => v.id === p.id)).map((p) => p.id)
  const gone = [...(w.gone || []), ...disposed].slice(-retiredLimit)
  const ended = command.kind === 'later'
  // Private messages cannot issue a public bulletin. A public consequence
  // may surface on a later turn once somebody actually makes it known.
  const weather = (!priv && words(r.weather, 195, false)) || w.weather
  const ripple = (!priv && words(r.ripple, 132, false)) || w.ripple
  // An outcome belongs to this branch only. Once it is established, do
  // not keep presenting the original hypothetical event as a future plan.
  const settled = w.settled || (!priv && words(r.settled, 195, false)) || ripple
  const altered =
    command.kind !== 'wait' &&
    !ended &&
    (w.props.some((p) => props.find((n) => n.id === p.id)?.owner !== p.owner) ||
      w.cast.some((c) => {
        const after = actor({ lead: w.lead, cast }, c.id)
        return (
          c.id !== w.lead && (after.plan !== c.plan || after.status !== c.status || after.want !== c.want)
        )
      }))
  const consequence = altered
    ? clip(self.name + '：' + command.text, 78) + ' → ' + clip(frame.change, 48).trimEnd()
    : ''
  const echo = keepEcho(w, r, [...known], consequence, priv)
  const carried = { ...w }
  delete carried.street
  return {
    ...carried,
    ...traces(updateStreet(w.street, priv ? undefined : r.street, minutes)),
    weather,
    cast,
    props,
    minute,
    ended,
    turn: w.turn + 1,
    scene: frame,
    echo,
    gone,
    ...(ripple ? { ripple } : {}),
    ...(settled ? { settled } : {}),
    past: priv ? w.past : appendSign(w, frame.change),
  }
}

// A point of view is a new decision at the same instant. It never re-rolls the world.
export function inhabit(w: Life, id: string): Life {
  const self = actor(w, id)
  check(self.id !== w.lead && self.status === 'active' && !w.ended, '这一刻不能改演这个人。')
  // The last player's account may use “I”. Give the new lead a playable
  // recollection in their own voice instead of reusing the old narration.
  const thought = self.knows.replace(/[。！？]$/u, '')
  const plan = self.plan.replace(/^[我你](?:本来|原本)?(?:打算|准备|想|要)?/u, '').replace(/[。！？]$/u, '')
  const latest = thought + '。' + (plan ? '我本来打算' + plan + '。' : '')
  const here = place(self.at).title
  return {
    ...w,
    lead: id,
    scene: {
      place: here,
      change: '你现在是' + self.name + '。',
      privateFor: [self.id],
      shots: [{ who: id, move: clip(latest, 220).trimEnd(), line: '', mood: 'still', remote: false }],
      options: [],
    },
  }
}
export function through(w: Life) {
  const self = actor(w)
  const card = (p: Actor) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    look: p.look,
    status: p.status,
    at: p.status === 'active' && p.at === self.at ? p.at : undefined,
  })
  const near = inRoom(w).map(card)
  const contacts = w.cast.filter((p) => p.id !== w.lead).map(card)
  const props = w.props
    .filter(
      (p) =>
        p.owner === self.id ||
        (!self.unseen?.includes(p.id) &&
          (!p.known || p.known.includes(self.id)) &&
          (p.owner === self.at || near.some((c) => c.id === p.owner))),
    )
    .map(({ id, owner, kind, label }) => ({ id, owner, kind, label }))
  const own = { ...self }
  delete own.unseen
  return {
    self: own,
    near,
    contacts,
    props,
    scene: w.scene,
    weather: w.weather,
    ripple: w.ripple,
    street: w.street || [],
    minute: w.minute,
    day: w.date,
    ended: w.ended,
  }
}
export function validateLife(data: unknown): Life {
  const v = object(data)
  const cast = list(v.cast, maxCast, 2).map((c) => castMember(c, true))
  const lead = personID(v.lead)
  castCheck(cast, lead)
  check(typeof v.ended === 'boolean')
  const props = updateProps([], v.props, cast, undefined, 0, undefined, true)
  for (const c of cast)
    if (c.unseen) check(c.unseen.every((id) => props.some((p) => p.id === id && p.owner !== c.id)))
  const view = scene(v.scene, cast, lead, undefined, undefined, true)
  const turn = integer(v.turn, 0, 10000000)
  const echo = readEcho(v.echo, turn, cast)
  const gone = list(v.gone, retiredLimit).map(propID)
  distinct([...gone, ...props.map((p) => p.id)])
  const ripple = words(v.ripple, 132, false)
  const street = streetRecord(v.street)
  const course = words(v.course, 156, false)
  const settled = words(v.settled, 195, false)
  return {
    seed: words(v.seed, inputLimit),
    title: words(v.title, 30),
    date: day(v.date),
    minute: integer(v.minute, 0, 399999999),
    turn,
    lead,
    weather: words(v.weather, 195),
    cast,
    props,
    echo,
    gone,
    ...(ripple ? { ripple } : {}),
    ...(course ? { course } : {}),
    ...(settled ? { settled } : {}),
    scene: view,
    past: textList(v.past, 26, 260),
    ...traces(street),
    ended: v.ended,
  }
}
