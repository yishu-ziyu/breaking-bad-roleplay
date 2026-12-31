import assert from 'node:assert/strict'
import test from 'node:test'
import { route, walkable } from './path.ts'
import { places, roles } from '../setting.ts'
import { boot, discover, append, recall, decodeBook, newBook, promptFor } from '../story.ts'
import { cluePoint, activeFind } from './clue.ts'

test('all the diegetic evidence positions can be approached and collected only once', () => {
  for (const p of places)
    for (let i = 0; i < 6; i++) {
      const s = boot('salvage', roles[2], 17831 + i)
      s.scene.find = {
        kind: 'key',
        title: '十四号柜铜钥匙',
        site: p.id,
        meaning: '把胶片交给晚班司机的人是唐娜。',
      }
      const goal = cluePoint(s)!
      assert.ok(walkable(goal))
      assert.ok(route(p, goal).length)
      const a = discover(s)
      assert.equal(activeFind(a), undefined)
      assert.equal(a.left, s.left)
      assert.equal(a.evidence.length, 1)
      assert.throws(() => discover(a))
      const restored = recall(decodeBook(JSON.stringify(append(newBook(s, 'a'), a, 'b', a.evidence[0]))))
      assert.match(JSON.stringify(promptFor(restored, { kind: 'free', label: '问胶片', site: p.id })), /唐娜/)
      assert.equal(s.evidence.length, 0)
    }
})
