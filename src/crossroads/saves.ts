import { append, decodeBook, maxMoments, newBook, recall } from './story.ts'
import type { Book, State } from './story.ts'

const prefix = 'abq.before-dark.v1.'
export type Saved = { id: string; at: number; book: Book }
export type Prefs = { sound: boolean; reduced: boolean; model: string; mode: 'local' | 'llm' }
export const key = () =>
  crypto.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(16).slice(2)
export function readPrefs(): Prefs {
  const fallback: Prefs = {
    sound: true,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    model: '',
    mode: 'llm',
  }
  try {
    const v = JSON.parse(localStorage.getItem(prefix + 'prefs') || '{}')
    return {
      sound: typeof v.sound === 'boolean' ? v.sound : fallback.sound,
      reduced: typeof v.reduced === 'boolean' ? v.reduced : fallback.reduced,
      model: typeof v.model === 'string' ? v.model : '',
      mode: v.mode === 'local' ? 'local' : 'llm',
    }
  } catch {
    return fallback
  }
}
export function writePrefs(p: Prefs) {
  try {
    localStorage.setItem(prefix + 'prefs', JSON.stringify(p))
  } catch {
    /* private browsing */
  }
}
export function listSaves() {
  const rows: Saved[] = []
  let error = false
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k?.startsWith(prefix + 'story.')) continue
      try {
        const save = JSON.parse(localStorage.getItem(k)!)
        const book = decodeBook(JSON.stringify(save.book))
        if (Number.isFinite(save.at)) rows.push({ book, id: k.slice((prefix + 'story.').length), at: save.at })
      } catch {
        error = true
      }
    }
  } catch {
    error = true
  }
  return { rows: rows.sort((a, b) => b.at - a.at), error }
}
// The same ceiling is used by the archive, import and export. Leave room
// below the native bridge limit for metadata, even when names use multibyte text.
export const archiveBytes = 4_000_000
const fits = (data: string) => new TextEncoder().encode(data).byteLength <= archiveBytes
export function advanceSave(row: Saved, state: State, discovery?: string): Saved {
  const at = Date.now()
  const moment = key()
  if (row.book.nodes.length < maxMoments) {
    const book = append(row.book, state, moment, discovery)
    if (fits(JSON.stringify(book))) return { ...row, at, book }
  }
  // Continue from the exact fork point, retaining the full original in the library.
  const start = newBook(recall(row.book), key())
  return { id: key(), at, book: append(start, state, moment, discovery) }
}
export function storeSave(s: Saved) {
  try {
    if (s.book.nodes.length > maxMoments) return false
    const data = JSON.stringify(s.book)
    if (!fits(data)) return false
    decodeBook(data)
    localStorage.setItem(prefix + 'story.' + s.id, JSON.stringify({ at: s.at, book: s.book }))
    return true
  } catch {
    return false
  }
}
export function forget(id: string) {
  try {
    localStorage.removeItem(prefix + 'story.' + id)
    return true
  } catch {
    return false
  }
}
export function importBook(content: string): Saved {
  if (!fits(content)) throw Error('存档太大，无法在本机读取。')
  const book = decodeBook(content)
  if (!fits(JSON.stringify(book))) throw Error('存档太大，无法在本机读取。')
  return { id: key(), book, at: Date.now() }
}
export function downloadBook(book: Book) {
  const data = JSON.stringify(book)
  const bridge = (window.webkit?.messageHandlers as { archive?: { postMessage: (s: string) => void } } | undefined)
    ?.archive
  if (bridge) {
    bridge.postMessage(data)
    return
  }
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.href = url
  a.download = 'ABQ-' + new Date().toISOString().slice(0, 10) + '.json'
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}
