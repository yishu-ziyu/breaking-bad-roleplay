import {
  LIFE_VERSION,
  actions,
  actor,
  inputLimit,
  validateLife,
  checkAction,
  joinInventory,
  inhabit,
  through,
} from './life.ts'
import type { Life, Decision } from './life.ts'
import { isSite, place } from './setting.ts'
import { check, object, words, member, list, utf8 } from './data.ts'

export const maxMoments = 600
export const archiveBytes = 4_000_000
export type Moment = { id: string; parent: string; life: Life; decision: Decision; model: string }
export type Book = { version: 2; cursor: string; nodes: Moment[] }
export function begin(life: Life, id: string, model: string): Book {
  return {
    version: LIFE_VERSION,
    cursor: id,
    nodes: [{ id, parent: '', life, decision: { kind: 'open', text: life.seed }, model }],
  }
}
export function entry(book: Book, id = book.cursor) {
  const e = book.nodes.find((a) => a.id === id)
  check(e, '找不到这一刻。')
  return e
}
export const current = (b: Book) => entry(b).life
export function forkAt(b: Book, id: string): Book {
  entry(b, id)
  return { ...b, cursor: id }
}
export function branch(b: Book, life: Life, id: string, decision: Decision, model: string): Book {
  check(b.nodes.length < maxMoments && !b.nodes.some((n) => n.id === id) && !!id)
  return { ...b, cursor: id, nodes: [...b.nodes, { id, parent: b.cursor, life, decision, model }] }
}
export function lineage(book: Book, id = book.cursor) {
  const path: Moment[] = []
  for (let i = book.nodes.length - 1; i >= 0 && id; i--) {
    const n = book.nodes[i]
    if (n.id === id) {
      path.unshift(n)
      id = n.parent
    }
  }
  check(!id)
  return path
}
export function tips(b: Book) {
  const parents = new Set(b.nodes.map((v) => v.parent))
  return b.nodes.filter((n) => !parents.has(n.id))
}
// Compare what this character actually saw. A private exchange outside the
// scene must not become a spoiler just because we can inspect later events.
export function transfers(book: Book, m: Moment) {
  if (!m.parent || m.decision.kind === 'switch' || m.decision.kind === 'join') return []
  const previous = entry(book, m.parent).life
  const was = through(previous).props
  const now = through(m.life).props
  const owner = (id: string, w: Life) => (isSite(id) ? place(id).title : actor(w, id).name)
  return now.flatMap((prop) => {
    const old = was.find((p) => p.id === prop.id)
    if (!old || old.owner === prop.owner) return []
    return [prop.label + ' · ' + owner(old.owner, previous) + ' → ' + owner(prop.owner, m.life)]
  })
}
export function commonPast(b: Book, other: string) {
  const path = lineage(b),
    alt = lineage(b, other)
  let i = 0
  while (i < path.length && path[i].id === alt[i]?.id) i++
  return { from: path[i - 1], left: path.slice(i), right: alt.slice(i) }
}
function identifier(value: unknown) {
  const id = words(value, 86)
  check(/^[a-z0-9_-]+$/i.test(id))
  return id
}
function readDecision(v: unknown): Decision {
  const d = object(v),
    kind = member(d.kind, ['open', 'switch', ...actions] as const),
    text = words(d.text, inputLimit)
  if (kind === 'open') return { kind, text }
  if (kind === 'switch') return { kind, text, to: identifier(d.to) }
  return {
    kind,
    text,
    ...(d.to ? { to: identifier(d.to) } : {}),
    ...(d.item ? { item: identifier(d.item) } : {}),
  }
}
// Early v2 moments recorded the speaker and addressee but not the audience
// of a scene. Recover metadata only, after validating the unmodified snapshots.
// A turn number alone is ambiguous: another branch may be public at that turn.
function recoverAudiences(nodes: Moment[], byId: Map<string, Life>) {
  const repaired = new Set<string>()
  for (const { life, id, parent, decision } of nodes) {
    const before = byId.get(parent)
    if (!before) continue
    const privateTurn = decision.kind === 'aside' || decision.kind === 'call'
    if (decision.kind === 'switch' && !life.scene.privateFor) life.scene.privateFor = [life.lead]
    const absent = privateTurn && !life.scene.privateFor
    if (!absent && !repaired.has(parent) && !privateTurn) continue
    if (absent && decision.to) {
      const recipient = actor(life, decision.to)
      const previous = actor(before, decision.to)
      // Intending to call someone is not proof they picked up.
      const delivered =
        life.scene.shots.some((s) => s.who === recipient.id && s.line) ||
        life.echo?.some((e) => e.turn === life.turn && e.known.includes(recipient.id)) ||
        recipient.memory.some((m) => m.startsWith('（私下）') && !previous.memory.includes(m))
      life.scene.privateFor = delivered ? [life.lead, recipient.id] : [life.lead]
      repaired.add(id)
    }
    for (const note of life.echo || []) {
      if (note.confidential) continue
      const originated = privateTurn && note.turn === life.turn
      const inherited = before.echo?.some(
        (x) => x.turn === note.turn && x.confidential && x.text === note.text,
      )
      if (originated || inherited) {
        note.confidential = true
        repaired.add(id)
      }
    }
    if (!absent && !repaired.has(parent)) continue
    repaired.add(id)
    for (const c of life.cast) {
      const old = before.cast.find((p) => p.id === c.id)
      if (!old) continue
      const party = absent && life.scene.privateFor?.includes(c.id) ? life.scene.privateFor : undefined
      if (!c.heard && c.memory.some((m) => m.startsWith('（私下）'))) {
        c.heard = c.memory.map((m) => {
          if (!m.startsWith('（私下）')) return []
          const i = old.memory.indexOf(m)
          if (i < 0) return party || [c.id]
          return old.heard?.[i]?.length ? old.heard[i] : [c.id]
        })
      }
      if (c.plan && !c.planFor) {
        const readers = c.plan === old.plan ? old.planFor : party
        if (readers) c.planFor = readers
      }
      if (c.want && !c.wantFor) {
        const readers = c.want === old.want ? old.wantFor : party
        if (readers) c.wantFor = readers
      }
    }
  }
}

export function restore(data: string): Book {
  check(data.length <= archiveBytes && utf8(data) <= archiveBytes, '时间线文件过大。')
  const raw = object(JSON.parse(data))
  check(raw.version === LIFE_VERSION, '请选择新版《日落之前》导出的时间线。')
  const seen = new Map<string, Life>()
  const nodes = list(raw.nodes, maxMoments, 1).map((item, index) => {
    const m = object(item)
    const id = identifier(m.id),
      parent = words(m.parent, 86, false)
    const life = validateLife(m.life),
      decision = readDecision(m.decision)
    check(!seen.has(id) && life.cast.some((c) => c.id === 'p'))
    if (index === 0) check(!parent && decision.kind === 'open' && decision.text === life.seed)
    else {
      const earlier = seen.get(parent)
      check(
        earlier &&
          !earlier.ended &&
          earlier.date === life.date &&
          earlier.seed === life.seed &&
          earlier.course === life.course &&
          (!earlier.settled || earlier.settled === life.settled) &&
          earlier.title === life.title,
      )
      check(decision.kind !== 'open' && earlier.minute <= life.minute)
      if (decision.kind === 'switch') {
        check(
          decision.to === life.lead &&
            earlier.lead !== life.lead &&
            earlier.minute === life.minute &&
            earlier.turn === life.turn,
        )
        // Preserve the original cut's wording as long as the underlying world is unchanged.
        const expected = { ...inhabit(earlier, decision.to), scene: life.scene }
        check(JSON.stringify(expected) === JSON.stringify(life), '换人时不能改写此前的经历。')
      } else if (decision.kind === 'join') {
        checkAction(earlier, decision)
        const invited = life.cast.at(-1)
        check(
          invited &&
            invited.id === life.lead &&
            invited.origin === decision.text &&
            invited.status === 'active',
        )
        check(life.scene.privateFor?.length === 1 && life.scene.privateFor[0] === invited.id)
        const props = joinInventory(earlier, invited, life.props.slice(earlier.props.length))
        const expected = {
          ...earlier,
          lead: invited.id,
          turn: earlier.turn + 1,
          cast: [...earlier.cast, invited],
          props,
          scene: life.scene,
        }
        check(JSON.stringify(expected) === JSON.stringify(life), '加入新人不能改变此前的事。')
      } else {
        checkAction(earlier, decision)
        check(earlier.lead === life.lead && life.turn === earlier.turn + 1)
        check(life.ended === (decision.kind === 'later'))
        if (decision.kind === 'go') check(actor(life).at === decision.to)
        for (const before of earlier.cast) {
          const after = actor(life, before.id)
          check(after.name === before.name && after.look === before.look && after.origin === before.origin)
          if (before.status === 'lost') check(after.status === 'lost')
        }
      }
    }
    seen.set(id, life)
    return { id, parent, life, decision, model: words(m.model, 220, false) }
  })
  const cursor = identifier(raw.cursor)
  check(seen.has(cursor))
  recoverAudiences(nodes, seen)
  return { version: LIFE_VERSION, cursor, nodes }
}

type Track = { step: Moment; column: number; parentRow: number; choices: number }

// Keep the descendants of each decision together even when a player has
// repeatedly jumped between futures. The last path carries the main rail.
function childrenOf(book: Book) {
  const children = new Map<string, Moment[]>()
  for (const step of book.nodes) {
    if (!children.has(step.parent)) children.set(step.parent, [])
    children.get(step.parent)!.push(step)
  }
  return children
}
export function trail(book: Book) {
  const children = childrenOf(book)
  const track: Track[] = []
  function add(step: Moment, parentRow: number, column: number) {
    const next = children.get(step.id) ?? []
    const row = track.length
    track.push({ step, column, parentRow, choices: next.length })
    next.forEach((m, index) => add(m, row, Math.min(3, column + Number(index !== next.length - 1))))
  }
  add(book.nodes[0], -1, 0)
  return track
}
export function compareFrom(book: Book, id: string): [string, string] | null {
  const children = childrenOf(book)
  const active = lineage(book)
  const path = lineage(book, id)
  function newest(origin: string): string {
    let candidate = origin
    while (children.has(candidate)) candidate = children.get(candidate)!.at(-1)!.id
    return candidate
  }
  const from = active.some((n) => n.id === id) ? book.cursor : id
  const left = newest(from)
  const line = lineage(book, left)
  const choose = (i: number) => {
    const other = (children.get(line[i].id) ?? []).findLast((child) => child.id !== line[i + 1]?.id)
    return other ? newest(other.id) : ''
  }
  // For an explicit fork inspect it first. Otherwise compare the last divergence.
  const at = path.length - 1
  const chosen = choose(at)
  if (chosen) return [left, chosen]
  for (let i = line.length - 2; i >= 0; i--) {
    const alternative = choose(i)
    if (alternative) return [left, alternative]
  }
  return null
}
