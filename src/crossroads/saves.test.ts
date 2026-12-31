import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createLife, inhabit, live, type Life } from './life.ts'
import {
  begin,
  branch,
  current,
  entry,
  forkAt,
  lineage,
  restore,
  tips,
  commonPast,
  maxMoments,
  archiveBytes,
} from './time.ts'
import {
  advanceSave,
  copySave,
  downloadBook,
  draftKey,
  forget,
  importBook,
  listSaves,
  newSave,
  readPrefs,
  storeSave,
  writePrefs,
} from './saves.ts'

function first() {
  const person = {
    at: 'diner',
    want: '末班车前回家',
    blind: '又舍不得走',
    voice: '总是说一半',
    knows: '院子门没锁',
    plan: '留下来帮忙',
  }
  return createLife(
    { kind: 'open', text: '我替亲戚看一天小店。' },
    {
      title: '黄昏',
      date: '2009-03-12',
      clock: '18:30',
      weather: '镇上提前收市了。',
      cast: [
        { ...person, id: 'p', name: '阿兰', role: '临时店员', look: 0 },
        { ...person, id: 'a', name: '梅', role: '领班', look: 8 },
      ],
      place: '餐厅后门',
      shots: [{ who: 'a', line: '打烊了？' }],
      change: '领班来了。',
      options: ['让她进来', '熄灯'],
    },
  )
}
const wait = { kind: 'wait', text: '等在门口' } as const
function next(w: Life, what = '门锁上了。') {
  return live(w, wait, {
    minutes: 1,
    place: '餐厅后门',
    shots: [{ who: 'a', move: what }],
    change: what,
    options: ['敲门', '坐下'],
  })
}

function memoryStorage() {
  const storage = new Map<string, string>()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let full = false
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      get length() {
        return storage.size
      },
      key: (i: number) => [...storage.keys()][i],
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw Error('full')
        storage.set(k, v)
      },
      removeItem: (k: string) => storage.delete(k),
    },
  })
  return {
    storage,
    fail: () => {
      full = true
    },
    restore: () => {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
      else Reflect.deleteProperty(globalThis, 'localStorage')
    },
  }
}

test('a new decision at an earlier moment adds a second future and survives a round trip', () => {
  const w = first(),
    book = begin(w, 'origin', 'writer')
  const one = branch(book, next(w), 'one', wait, 'writer')
  const two = branch(
    forkAt(one, 'origin'),
    inhabit(w, 'a'),
    'two',
    { kind: 'switch', text: '改演梅', to: 'a' },
    '',
  )
  const alt = branch(two, next(current(two), '天黑了。'), 'third', wait, 'writer')
  const row = importBook(JSON.stringify(alt))
  assert.deepEqual(row.book, alt)
  assert.deepEqual(
    lineage(alt).map((v) => v.id),
    ['origin', 'two', 'third'],
  )
  assert.deepEqual(
    tips(alt).map((v) => v.id),
    ['one', 'third'],
  )
  const paths = commonPast(alt, 'one')
  assert.equal(paths.from.id, 'origin')
  assert.deepEqual(
    paths.left.map((v) => v.id),
    ['two', 'third'],
  )
  assert.deepEqual(
    paths.right.map((v) => v.id),
    ['one'],
  )
  assert.equal(current(forkAt(alt, 'one')).lead, 'p')
  assert.equal(current(row.book).lead, 'a')
  assert.notEqual(row.id, importBook(JSON.stringify(alt)).id)
})

test('rejected imports include incompatible formats, invented role changes and actions with invalid recipients', () => {
  const w = first(),
    book = begin(w, 'origin', 'writer')
  const role = branch(book, inhabit(w, 'a'), 'other', { kind: 'switch', text: '改演梅', to: 'a' }, '')
  const invalid = JSON.parse(JSON.stringify(role)) as typeof role
  invalid.nodes[1].life.cast[0].memory.push('从来没发生过')
  const badCall = branch(book, next(w), 's', { kind: 'call', text: '说句话', to: 'ghost' }, 'writer')
  const badEnd = branch(book, { ...next(w), ended: true }, 'x', wait, 'writer')
  for (const raw of [
    '{',
    JSON.stringify({ version: 1 }),
    JSON.stringify({ ...book, cursor: 'unknown' }),
    JSON.stringify(invalid),
    JSON.stringify(badCall),
    JSON.stringify(badEnd),
    JSON.stringify({ ...book, extra: '新'.repeat(Math.ceil(archiveBytes / 3)) }),
  ]) {
    assert.throws(() => importBook(raw))
  }
})

test('step 601 carries over the selected snapshot, not the latest one, without dropping the first volume', () => {
  const w = first()
  let b = begin(w, 'origin', 'writer')
  for (let i = 1; i < maxMoments; i++)
    b = branch(forkAt(b, 'origin'), next(w, '第' + i + '位客人。'), 'n' + i, wait, 'writer')
  const source = { id: 'first', at: 0, book: forkAt(b, 'n205') }
  const before = JSON.stringify(source)
  const v = advanceSave(source, next(current(source.book), '最后一位。'), wait, 'writer')
  assert.notEqual(v.id, source.id)
  assert.equal(v.book.nodes.length, 2)
  assert.equal(v.book.nodes[0].life.scene.change, '第205位客人。')
  assert.equal(JSON.stringify(source), before)
  assert.deepEqual(restore(JSON.stringify(v.book)), v.book)
  assert.deepEqual(restore(JSON.stringify(source.book)), source.book)
  assert.throws(() => branch(source.book, next(w), 'overflow', wait, 'writer'))
})

test('a Unicode byte rollover is readable on either side and happens before the count limit', () => {
  const w = first()
  const base = {
    ...w,
    cast: w.cast.map((c) => ({ ...c, memory: Array.from({ length: 12 }, (_, i) => i + '麦'.repeat(680)) })),
  }
  let b = begin(base, 'root', 'writer')
  const state = next(base)
  const size = new TextEncoder().encode(JSON.stringify(state)).byteLength
  const count = Math.floor(archiveBytes / (size + 230)) - 1
  for (let i = 0; i < count; i++) b = branch(forkAt(b, 'root'), state, 'n' + i, wait, 'writer')
  let v = { book: b, id: 'a', at: 1 },
    source = v
  for (let i = 0; i < 8 && v.id === source.id; i++) {
    source = { ...v, book: forkAt(v.book, 'root') }
    v = advanceSave(source, state, wait, 'writer')
  }
  assert.notEqual(source.id, v.id)
  assert.ok(source.book.nodes.length < maxMoments)
  assert.equal(v.book.nodes.length, 2)
  assert.equal(restore(JSON.stringify(source.book)).cursor, 'root')
  assert.equal(current(restore(JSON.stringify(v.book))).minute, state.minute)
})

test('saves survive two overlapping writers, a failed update and a corrupt neighbor. Older versions stay untouched', async () => {
  const mock = memoryStorage()
  try {
    const key = 'abq.before-dark.v1.story.old'
    mock.storage.set(key, 'sentinel')
    writePrefs({ sound: false, reduced: true, model: 'm' })
    assert.deepEqual(readPrefs(), { sound: false, reduced: true, model: 'm' })
    const w = first(),
      initial = newSave(w, 'm')
    assert.equal(await storeSave(initial), true)
    const left = advanceSave(initial, next(w, '车走了。'), wait, 'm')
    const right = advanceSave(initial, next(w, '车来了。'), wait, 'm')
    assert.deepEqual(await Promise.all([storeSave(left), storeSave(right)]), [true, true])
    const { rows, error } = await listSaves()
    assert.equal(error, false)
    assert.equal(rows.length, 1)
    const b = rows[0].book
    assert.equal(entry(b, left.book.cursor).life.scene.change, '车走了。')
    assert.equal(entry(b, right.book.cursor).life.scene.change, '车来了。')
    assert.equal(await storeSave({ ...initial, book: begin({ ...w, title: '另一本' }, 'new', 'm') }), false)
    const corrupt = newSave(w, 'm')
    assert.equal(await storeSave(corrupt), true)
    const corruptKey = [...mock.storage.keys()].find((k) => k.endsWith(corrupt.id))!
    mock.storage.set(corruptKey, 'broken')
    assert.equal(await storeSave(corrupt), false)
    assert.equal(mock.storage.get(corruptKey), 'broken')
    mock.fail()
    const old = JSON.stringify([...mock.storage])
    assert.equal(
      await storeSave(advanceSave(right, next(current(right.book), '车又走了。'), wait, 'm')),
      false,
    )
    const after = await listSaves()
    assert.equal(after.error, true)
    assert.equal(after.rows.length, 1)
    assert.equal(JSON.stringify([...mock.storage]), old)
    assert.equal(mock.storage.get(key), 'sentinel')
  } finally {
    mock.restore()
  }
})

test('an explicitly deleted volume cannot be resurrected by a late writer', async () => {
  const mock = memoryStorage()
  try {
    const w = first(),
      s = newSave(w, 'm')
    await storeSave(s)
    assert.equal(await forget(s.id), true)
    assert.equal(await storeSave(advanceSave(s, next(w), wait, 'm')), false)
    assert.deepEqual(await listSaves(), { rows: [], error: false })
  } finally {
    mock.restore()
  }
})

test('Mac export crosses the native bridge only with a validated archive, and reports a cancelled save', async () => {
  const w = first(),
    book = begin(w, 'root', 'm'),
    sent: string[] = []
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window')
  let ok = false
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      webkit: {
        messageHandlers: {
          archive: {
            async postMessage(s: string) {
              sent.push(s)
              return { saved: ok }
            },
          },
        },
      },
    },
  })
  try {
    await assert.rejects(downloadBook(book), { name: 'AbortError' })
    ok = true
    await downloadBook(book)
    await assert.rejects(downloadBook({ ...book, cursor: 'orphan' }))
    assert.equal(sent.length, 2)
    assert.deepEqual(restore(sent[1]), book)
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

test('confirmation cannot discard a different snapshot that appeared in another window', async () => {
  const mock = memoryStorage()
  try {
    const w = first(),
      s = newSave(w, 'm')
    await storeSave(s)
    const latest = advanceSave(s, next(w), wait, 'm')
    assert.equal(await storeSave(latest), true)
    assert.equal(await forget(s.id, s), false)
    assert.equal((await listSaves()).rows[0].book.cursor, latest.book.cursor)
    assert.equal(await forget(s.id, latest), true)
    assert.equal((await listSaves()).rows.length, 0)
  } finally {
    mock.restore()
  }
})
test('newer wording of a switch does not invalidate a previously recorded scene', () => {
  const w = first()
  const old = inhabit(w, 'a')
  const previous = { ...old, scene: { ...old.scene, change: '原先的说法。' } }
  const b = branch(begin(w, 'day', 'm'), previous, 'other', { kind: 'switch', text: '改演梅', to: 'a' }, '')
  const restored = restore(JSON.stringify(b))
  assert.equal(current(restored).scene.change, '原先的说法。')
  assert.equal(current(restored).lead, 'a')
})

test('imported copies never see an unsent draft. Deletion clears just that volume’s drafts, after confirmation.', async () => {
  const mock = memoryStorage()
  try {
    const w = first(),
      s = newSave(w, 'm')
    const later = advanceSave(s, next(w), wait, 'm')
    const other = importBook(JSON.stringify(later.book))
    const path = (x: typeof s) => 'abq.before-dark.v2.notebook.' + draftKey(x)
    const entry = 'abq.before-dark.v2.notebook.entry'
    assert.notEqual(path(later), path(other))
    assert.notEqual(path(later), path(s))
    assert.equal(await storeSave(later), true)
    assert.equal(await storeSave(other), true)
    for (const name of [path(s), path(later), path(other), entry]) mock.storage.set(name, 'unfinished')
    assert.equal(await forget(s.id, s), false)
    assert.equal(mock.storage.get(path(s)), 'unfinished')
    assert.equal(await forget(later.id, later), true)
    assert.equal(mock.storage.get(path(s)), undefined)
    assert.equal(mock.storage.get(path(later)), undefined)
    assert.equal(mock.storage.get(path(other)), 'unfinished')
    assert.equal(mock.storage.get(entry), 'unfinished')
  } finally {
    mock.restore()
  }
})

test('an imported continuation cannot redefine the branch baseline', () => {
  const w = { ...first(), course: '原定周三搬走' }
  const different = { ...next(w), course: '原定周五搬走' }
  const b = branch(begin(w, 'here', 'm'), different, 'there', wait, 'm')
  assert.throws(() => restore(JSON.stringify(b)))
})

test('entering a previously unseen role keeps both the moment and the previous actors unchanged on reload',()=>{
  const w=first()
  const b=begin(w,'birth','model')
  const text='我是隔壁的水电工，今天来送工钱。'
  const fresh={...w.cast[0],id:'t',name:'弗雷德',role:'水电工',look:1,origin:text,knows:'老板少给了我一块钱。',memory:[]}
  const later={...w,lead:'t',turn:w.turn+1,cast:[...w.cast,fresh],scene:{...w.scene,privateFor:['t']}}
  const moved=branch(b,later,'take',{kind:'join',text},'model')
  const after=restore(JSON.stringify(moved))
  assert.equal(current(after).lead,'t')
  assert.equal(current(after).cast.at(-1)?.origin,text)
  assert.equal(current(after).minute,w.minute)
  assert.equal(current(forkAt(after,'birth')).cast.length,2)
  const editLast=(v:Partial<Life>)=>JSON.stringify({...after,nodes:[after.nodes[0],{...after.nodes[1],life:{...later,...v}}]})
  assert.throws(()=>restore(editLast({minute:later.minute+1})))
  assert.throws(()=>restore(editLast({lead:'p'})))
  assert.throws(()=>restore(editLast({cast:[{...later.cast[0],knows:'过去从未发生过的事'},...later.cast.slice(1)]})))
  assert.throws(()=>restore(editLast({props:[{id:'up',label:'不该出现',owner:'a',kind:'keys'}]})))
})
test('a changed career is remembered after reload without rewriting an earlier identity',()=>{
  const w=first(), b=begin(w,'birth','model'),newDay=next(w)
  const altered={...newDay,cast:newDay.cast.map((c,i)=>i?c:{...c,role:'店主'})}
  const later=restore(JSON.stringify(branch(b,altered,'shop',wait,'model')))
  assert.equal(current(later).cast[0].role,'店主')
  assert.equal(current(forkAt(later,'birth')).cast[0].role,'临时店员')
})

test('a later explicit rewind from another window keeps every newer branch and selects the requested moment', async()=>{
  const mock=memoryStorage()
  try{
    const w=first()
    const root=newSave(w,'m')
    const link=advanceSave(root,next(w),wait,'m')
    const arrived=advanceSave(link,next(current(link.book),'来了两个人。'),wait,'m')
    assert.ok(await storeSave(arrived))
    const rewind={...link,book:forkAt(link.book,root.book.cursor),at:arrived.at+1}
    assert.ok(await storeSave(rewind))
    const after=(await listSaves()).rows[0].book
    assert.equal(after.cursor,root.book.cursor)
    assert.deepEqual(after.nodes.map(n=>n.id),arrived.book.nodes.map(n=>n.id))
    assert.ok(await storeSave(arrived))
    assert.equal((await listSaves()).rows[0].book.cursor,root.book.cursor)
    // A late older branch write arriving after an explicit rewind still preserves both the branch and the rewind cursor.
    const root2=newSave(w,'m')
    const base2=advanceSave(root2,next(w,'先退一步。'),wait,'m')
    assert.ok(await storeSave(base2))
    const slowBranch=advanceSave(base2,next(current(base2.book),'另一窗的岔路。'),wait,'m')
    const laterRewind={...base2,book:forkAt(base2.book,root2.book.cursor),at:slowBranch.at+5}
    assert.ok(await storeSave(laterRewind))
    assert.ok(await storeSave(slowBranch))
    const merged=(await listSaves()).rows.find(r=>r.id===root2.id)!.book
    assert.equal(merged.cursor,root2.book.cursor)
    assert.ok(merged.nodes.some(n=>n.id===slowBranch.book.cursor))
  } finally {mock.restore()}
})

test('saving an independent copy rescues an unsaved branch without resurrecting a deleted volume', async()=>{
  const mock=memoryStorage()
  try{
    const w=first()
    const kept=newSave(w,'m')
    const doomed=newSave(w,'m')
    assert.equal(await storeSave(kept),true)
    assert.equal(await storeSave(doomed),true)
    assert.equal(await forget(doomed.id),true)
    const branched=advanceSave(doomed,inhabit(w,'a'),{kind:'switch',text:'改演梅',to:'a'},'')
    assert.equal(await storeSave(branched),false)
    const rescued=copySave(branched)
    assert.notEqual(rescued.id,branched.id)
    assert.ok(!rescued.id.startsWith('copy-'))
    assert.equal(rescued.at,branched.at)
    assert.deepEqual(rescued.book,branched.book)
    assert.equal(await storeSave(rescued),true)
    // The original deleted volume stays tombstoned and cannot be revived.
    assert.equal(await storeSave(branched),false)
    const {rows,error}=await listSaves()
    assert.equal(error,false)
    assert.equal(rows.length,2)
    assert.ok(rows.some(r=>r.id===rescued.id&&current(r.book).lead==='a'))
    assert.ok(rows.some(r=>r.id===kept.id))
    mock.fail()
    assert.equal(await storeSave(copySave(branched)),false)
  } finally {mock.restore()}
})

