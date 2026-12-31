import { test } from 'node:test'
import assert from 'node:assert/strict'
import { append, boot, decodeBook, newBook, recall, fork, type Book } from './story.ts'
import { roles } from './setting.ts'
import { advanceSave, importBook, storeSave, listSaves } from './saves.ts'

test('step 601 keeps all the old choices and creates a readable continuation at the selected moment', () => {
  const state = boot('salvage', roles[2], 12)
  let book = newBook(state, 'origin')
  for (let i = 1; i < 600; i++) book = append(fork(book, 'origin'), { ...state, seed: i }, String(i))
  book = fork(book, '355')
  const prior = JSON.stringify(book)
  assert.equal(decodeBook(prior).nodes.length, 600)
  assert.throws(() => append(book, state, 'overflow'))
  const next = advanceSave({ book, id: 'old', at: 0 }, { ...state, seed: 49002 }, '密封收据')
  assert.notEqual(next.id, 'old')
  assert.equal(JSON.stringify(book), prior)
  assert.equal(next.book.nodes.length, 2)
  assert.equal(next.book.nodes[0].state.seed, 355)
  assert.equal(next.book.nodes[1].discovery, '密封收据')
  assert.equal(recall(importBook(JSON.stringify(next.book)).book).seed, 49002)
})
test('a reader limit cannot replace a valid save on disk, and Unicode bytes count toward the file limit', () => {
  const state = boot('mask', roles[1], 29)
  const root = newBook(state, 'r')
  const storage = new Map<string, string>()
  const priorStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      get length() {
        return storage.size
      },
      key: (i: number) => [...storage.keys()][i],
      setItem: (k: string, v: string) => storage.set(k, v),
      getItem: (k: string) => storage.get(k),
    },
  })
  try {
    const initial = { book: root, id: 'first', at: 10 }
    assert.equal(storeSave(initial), true)
    const tooMany: Book = {
      ...root,
      nodes: Array.from({ length: 601 }, (_, i) => ({ id: 'e' + i, state, parent: i ? 'e0' : null })),
      cursor: 'e600',
    }
    assert.equal(storeSave({ ...initial, book: tooMany }), false)
    assert.equal(listSaves().rows[0].book.nodes[0].id, 'r')
    const filled = { ...state, legacy: '茶'.repeat(700), facts: Array(17).fill('字'.repeat(420)) }
    const bigBook = {
      ...root,
      nodes: Array.from({ length: 190 }, (_, i) => ({ id: 'g' + i, state: filled, parent: i ? 'g0' : null })),
      cursor: 'g189',
    }
    assert.equal(storeSave({ ...initial, book: bigBook }), false)
    assert.equal(listSaves().rows[0].book.cursor, 'r')
    const branched = advanceSave({ ...initial, book: bigBook }, state)
    assert.notEqual(branched.id, initial.id)
    assert.equal(branched.book.nodes.length, 2)
    assert.equal(storeSave(branched), true)
    assert.equal(listSaves().rows.length, 2)
  } finally {
    if (priorStorage) Object.defineProperty(globalThis, 'localStorage', priorStorage)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
