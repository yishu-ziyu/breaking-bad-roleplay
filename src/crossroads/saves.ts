import { check, object, utf8 } from './data.ts'
import type { Decision, Life } from './life.ts'
import { archiveBytes, begin, branch, current, entry, maxMoments, restore } from './time.ts'
import type { Book } from './time.ts'

const prefix = 'abq.before-dark.v2.'
const storyPrefix = prefix + 'story.'
const storeName = 'volumes'
export type Saved = { id: string; at: number; book: Book }
export type Prefs = { sound: boolean; reduced: boolean; model: string }
export const key = () =>
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(16).slice(2)

const draftPrefix = (id: string) => 'draft.' + id + '.'
export const draftKey = (row: Saved) => draftPrefix(row.id) + row.book.cursor

export function readPrefs(): Prefs {
  const defaults = {
    sound: true,
    reduced: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    model: '',
  }
  try {
    const raw = object(JSON.parse(localStorage.getItem(prefix + 'prefs') || '{}'))
    return {
      sound: typeof raw.sound === 'boolean' ? raw.sound : defaults.sound,
      reduced: typeof raw.reduced === 'boolean' ? raw.reduced : defaults.reduced,
      model: typeof raw.model === 'string' && raw.model.length <= 220 ? raw.model : '',
    }
  } catch {
    return defaults
  }
}
export function writePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(prefix + 'prefs', JSON.stringify(prefs))
  } catch {
    /* Private browsing may block preferences. */
  }
}

export function newSave(life: Life, model: string): Saved {
  return { id: key(), at: Date.now(), book: begin(life, key(), model) }
}
const fits = (s: string) => s.length <= archiveBytes && utf8(s) <= archiveBytes
function encode(book: Book) {
  const data = JSON.stringify(book)
  check(fits(data), '文件太大了。')
  return data
}
export function advanceSave(row: Saved, life: Life, decision: Decision, model: string): Saved {
  const at = Math.max(Date.now(), row.at + 1)
  const id = key()
  if (row.book.nodes.length < maxMoments) {
    const book = branch(row.book, life, id, decision, model)
    if (fits(JSON.stringify(book))) return { ...row, at, book }
  }
  // Continue precisely where play resumed. The old volume and all its other
  // futures stay intact, including the model that authored the fork point.
  const origin = entry(row.book)
  const b = begin(current(row.book), key(), origin.model)
  return { id: key(), at, book: branch(b, life, id, decision, model) }
}
export function importBook(content: string): Saved {
  const book = restore(content)
  // Round-tripping can expand missing optionals and escaped Unicode.
  encode(book)
  return { id: 'copy-' + key(), at: Date.now(), book }
}
export function copySave(row: Saved): Saved {
  const book = restore(encode(row.book))
  let id = key()
  while (id === row.id) id = key()
  return { id, at: row.at, book }
}
export async function downloadBook(book: Book): Promise<void> {
  const data = encode(restore(encode(book)))
  const bridge = (
    window.webkit?.messageHandlers as
      { archive?: { postMessage: (s: string) => Promise<{ saved: boolean }> } } | undefined
  )?.archive
  if (bridge) {
    const result = await bridge.postMessage(data)
    if (!result?.saved) throw new DOMException('已取消导出', 'AbortError')
    return
  }
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  link.href = url
  link.download = 'ABQ-' + new Date().toISOString().slice(0, 10) + '.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}

// No replacement by last-writer-wins. A second window can author its own
// branch, but it cannot erase another or rewrite a shared past.
export function together(stored: Saved, incoming: Saved): Saved {
  check(stored.id === incoming.id && stored.book.nodes[0].id === incoming.book.nodes[0].id)
  const seen = new Map(stored.book.nodes.map((m) => [m.id, m]))
  const additions = incoming.book.nodes.filter((m) => {
    const existing = seen.get(m.id)
    if (!existing) return true
    check(JSON.stringify(existing) === JSON.stringify(m), '两个版本在同一刻留下了不同的记录。')
    return false
  })
  const nodes = [...stored.book.nodes, ...additions]
  check(nodes.length <= maxMoments)
  const book = { ...incoming.book, nodes }
  encode(book)
  return { ...incoming, book }
}

type Stored = { at: number; data: string } | { removed: true }
function read(id: string, value: unknown): Saved | null {
  check(/^[a-z0-9_-]{1,86}$/i.test(id))
  if (value === undefined) return null
  const item = object(value)
  if (item.removed === true) return null
  check(typeof item.at === 'number' && Number.isSafeInteger(item.at) && item.at >= 0 && item.at < 8.64e15)
  check(typeof item.data === 'string')
  return { id, at: item.at, book: restore(item.data) }
}

function reconcile(id: string, value: unknown, candidate: Saved | null, confirmed?: Saved): Stored {
  const previous = read(id, value)
  if (!candidate) {
    check(previous)
    if (confirmed)
      check(
        confirmed.id === id &&
          previous.at === confirmed.at &&
          encode(previous.book) === encode(restore(encode(confirmed.book))),
      )
    // Only a tombstone survives. An in-flight save cannot bring the story back.
    return { removed: true }
  }
  check(previous || value === undefined)
  let result = candidate
  if (previous) {
    result = together(previous, candidate)
    const changed = result.book.nodes.length > previous.book.nodes.length
    // A later trip back in time is intentional even if a different window
    // knows more moments. Never select an older background write over it.
    const behind = previous.at > candidate.at ||
      (previous.at === candidate.at && !changed && previous.book.nodes.length > candidate.book.nodes.length)
    if (behind) result = { id, at: previous.at, book: { ...result.book, cursor: previous.book.cursor } }
  }
  return { at: result.at, data: encode(result.book) }
}
function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(prefix + 'library', 1)
    let blocked = false
    req.onupgradeneeded = () => req.result.createObjectStore(storeName)
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => db.close()
      if (blocked) db.close()
      else resolve(db)
    }
    req.onblocked = () => {
      blocked = true
      reject(new Error('存档正在其他窗口中使用。'))
    }
    req.onerror = () => reject(req.error)
  })
}
async function database(kind: IDBTransactionMode, work: (store: IDBObjectStore) => void) {
  const db = await connect()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, kind, { durability: kind === 'readwrite' ? 'strict' : 'default' })
      tx.onabort = () => reject(tx.error ?? new Error('存档失败。'))
      tx.oncomplete = () => resolve()
      work(tx.objectStore(storeName))
    })
  } finally {
    db.close()
  }
}

// File-only viewers with no IndexedDB can still use localStorage. Once
// IndexedDB exists we never silently switch stores after a failed write.
async function update(id: string, candidate: Saved | null, confirmed?: Saved): Promise<boolean> {
  try {
    if (!/^[a-z0-9_-]{1,86}$/i.test(id)) return false
    if (typeof indexedDB === 'undefined') {
      const apply = () => {
        const raw = localStorage.getItem(storyPrefix + id)
        const result = reconcile(id, raw == null ? undefined : JSON.parse(raw), candidate, confirmed)
        localStorage.setItem(storyPrefix + id, JSON.stringify(result))
        return true
      }
      if (globalThis.navigator?.locks) return await navigator.locks.request(storyPrefix + id, apply)
      return apply()
    }
    await database('readwrite', (store) => {
      const request = store.get(id)
      request.onsuccess = () => {
        try {
          store.put(reconcile(id, request.result, candidate, confirmed), id)
        } catch {
          store.transaction.abort()
        }
      }
    })
    return true
  } catch {
    return false
  }
}
export async function storeSave(row: Saved): Promise<boolean> {
  try {
    const verified = read(row.id, { at: row.at, data: encode(row.book) })
    if (!verified) return false
    return await update(verified.id, verified)
  } catch {
    return false
  }
}
export async function forget(id: string, confirmed?: Saved) {
  const deleted = await update(id, null, confirmed)
  if (!deleted) return false
  try {
    const start = prefix + 'notebook.' + draftPrefix(id)
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (k?.startsWith(start)) localStorage.removeItem(k)
    }
  } catch {
    /* Storage for unsent drafts may be disabled independently. */
  }
  return true
}

export async function listSaves() {
  const rows: Saved[] = []
  let error = false
  const add = (id: string, raw: unknown) => {
    try {
      const row = read(id, raw)
      if (row) rows.push(row)
    } catch {
      error = true
    }
  }
  try {
    if (typeof indexedDB === 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (!k?.startsWith(storyPrefix)) continue
        try {
          add(k.slice(storyPrefix.length), JSON.parse(localStorage.getItem(k) ?? ''))
        } catch {
          error = true
        }
      }
    } else {
      await database('readonly', (store) => {
        const cursor = store.openCursor()
        cursor.onsuccess = () => {
          if (!cursor.result) return
          add(String(cursor.result.primaryKey), cursor.result.value)
          cursor.result.continue()
        }
      })
    }
  } catch {
    error = true
  }
  rows.sort((a, b) => b.at - a.at)
  return { rows, error }
}
