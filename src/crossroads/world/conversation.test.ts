import {test} from 'node:test'
import assert from 'node:assert/strict'
import { conversation, pairLayout } from './conversation.ts'

const actor = {id:'a',look:2,at:'diner',status:'active'} as const
const self = {id:'p',look:1,at:'diner',status:'active'} as const
const shot = {who:'a',move:'她把衣架扶正。',line:'我给你留了位子。',mood:'still',remote:false} as const
test('only the first face-to-face beat frames the player listening',()=>{
  assert.equal(conversation(self,actor,shot,0),self.look)
  assert.equal(conversation(self,actor,shot,1),undefined)
  assert.equal(conversation(self,actor,{...shot,remote:true},0),undefined)
  assert.equal(conversation(self,{...actor,at:'clinic'},shot,0),undefined)
  assert.equal(conversation(self,{...actor,status:'away'},shot,0),undefined)
  assert.equal(conversation(self,actor,{...shot,who:'',line:''},0),undefined)
  assert.equal(conversation(self,self,{...shot,who:'p'},0),undefined)
})
test('a two-shot keeps both faces clear of the dialogue and the edge of frame',()=>{
  for(const aspect of [1.33,1.42,1.55,1.6,1.78,1.9,2.4]){
    const q=pairLayout(900*aspect,900)!
    assert.ok(q)
    const r=.118/(q.height*aspect)
    assert.ok(q.speaker-r > .52)
    assert.ok(q.listener+r < 1)
    assert.ok((q.listener-q.speaker)*q.height*aspect > .379)
  }
  assert.equal(pairLayout(390,844),null)
  assert.equal(pairLayout(907,672),null)
  assert.equal(pairLayout(1090,944),null)
})

