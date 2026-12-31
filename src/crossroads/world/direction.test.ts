import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hourOf, blocking, intention, cameraAngles } from './direction.ts'
import { places } from '../setting.ts'

test('a time jump really changes the light on a new day, with no remaining life counter',()=>{
  assert.equal(hourOf(0).night,1)
  assert.equal(hourOf(720).night,0)
  assert.equal(hourOf(1275).night,1)
  assert.deepEqual(hourOf(124+1440*4),hourOf(124))
  assert.ok(hourOf(1100).gold>hourOf(730).gold)
})
test('both dialogue and casting have room for a face at narrow phone, laptop and panoramic sizes',()=>{
  for(const [w,h] of [[375,712],[400,560],[1360,820],[1600,1000],[2200,870]]) for(const cover of [true,false]){
    const q=blocking(w,h,cover,false)
    assert.ok(q.eyeY*h - .145*h/q.height > 8)
    assert.ok(q.eyeY<.52)
    assert.ok(q.eyeX*w + .125*h/q.height < w)
    if(w>1100) assert.ok(q.eyeX>.57)
    if(h>w*1.12) assert.ok(q.eyeY<.33)
  }
  for(const p of places) assert.ok(cameraAngles[p.id])
})
test('a caller holds a phone and an offer has its visible object, even during an unexpected reply',()=>{
  assert.deepEqual(intention('她在拨电话','wary',true,'keys'),{pose:'call',prop:'phone'})
  assert.deepEqual(intention('她把车钥匙递到你面前。','soft',false,'keys'),{pose:'offer',prop:'keys'})
  assert.equal(intention('她摇了摇头。','anger',false).pose,'refuse')
})
