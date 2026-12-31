import {test} from 'node:test'
import assert from 'node:assert/strict'
import {combine, roomFor, visibleCount} from './screen.ts'

test('a private handoff retains the writer’s words, both recipients and the prop for either gesture order',()=>{
  const p={kind:'act',text:'还记得我们的暗号吗？'} as const
  const a=combine(p,{kind:'aside',to:'s'})
  assert.equal(a.text,p.text)
  const b=combine(a,{item:'x',text:'我把信封悄悄递过去。'})
  assert.deepEqual(b,{kind:'aside',to:'s',item:'x',text:'我把信封悄悄递过去。还记得我们的暗号吗？'})
  const c=combine(combine(p,{item:'x'}),{kind:'aside',to:'s'})
  assert.equal(c.item,'x')
  assert.equal(c.to,'s')
  assert.equal(combine(c,{kind:'call',to:'b'}).item,undefined)
  assert.equal(combine(p,{kind:'aside',item:'x',to:'s',text:'先别说。'}).text,'先别说。还记得我们的暗号吗？')
})
test('interiors match the authored scene, with outdoor qualifiers taking priority',()=>{
  assert.equal(roomFor('KABQ电台直播间外走廊','radio'),'radio')
  assert.equal(roomFor('社区医院住院收费处','clinic'),'clinic')
  assert.equal(roomFor('社区医院停车场','clinic'),undefined)
  assert.equal(roomFor('市政大楼外的台阶','civic'),undefined)
  assert.equal(roomFor('流星餐厅卡座','diner'),'diner')
  assert.equal(roomFor('旅馆的203房间','motel'),'room')
  assert.equal(roomFor('机场运行部','civic'),'airport')
  assert.equal(roomFor('机场停车场','civic'),undefined)
  assert.equal(roomFor('校长办公室','school'),'office')
  assert.equal(roomFor('家中厨房','home'),'kitchen')
  assert.equal(roomFor('旅馆前台','motel'),'motel')
  assert.equal(roomFor('高中化学实验室','school'),'classroom')
  assert.equal(roomFor('酒吧购买车票的顾客身旁','mesa'),undefined)
})
test('screen density never requires a reader to guess that the ending is offscreen',()=>{
  assert.equal(visibleCount(390,730,2,80),1)
  assert.equal(visibleCount(1480,915,2,84),2)
  assert.equal(visibleCount(1480,915,3,177),1)
  assert.equal(visibleCount(780,610,3,80),1)
})

test('a deliberately random start becomes a playable biography without changing a typed one',async()=>{
  const { findBeginning }=await import('./beginning.ts')
  const self={name:'拉莉',role:'校车司机',knows:'我今天没接女儿。'}
  assert.equal(findBeginning('自选身份',self),'自选身份')
  assert.equal(findBeginning('',self),'拉莉 · 校车司机。我今天没接女儿。')
})
