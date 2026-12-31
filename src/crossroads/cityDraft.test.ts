import test from 'node:test'
import assert from 'node:assert/strict'
import { createLife, inputLimit } from './life.ts'
import { places } from './setting.ts'
import { safeRead, safeWrite } from './screen.ts'
import { draftKey, forget, newSave, storeSave } from './saves.ts'
import { forgetTrip, readTrips, tripLimit, tripText, writeTrip } from './cityDraft.ts'

// Exercise the same local notebook and deletion logic as the game, in an
// isolated store. No current player data or provider connections are used.
async function sandbox(run:(storage:Map<string,string>,deny:()=>void)=>void|Promise<void>) {
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const storage=new Map<string,string>()
  let blocked=false
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    get length(){return storage.size},
    key:(i:number)=>[...storage.keys()][i]??null,
    getItem:(k:string)=>storage.get(k)??null,
    setItem:(k:string,v:string)=>{if(blocked)throw new Error('full');storage.set(k,v)},
    removeItem:(k:string)=>storage.delete(k),
  }})
  try{await run(storage,()=>{blocked=true})}
  finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage')}
}
const id='draft.case-A.moment-1'
const other='draft.case-B.moment-1'
const later='draft.case-A.moment-2'
const line='我想亲手还给遗孀，一句多余的话都不说。'

test('drafts survive a canceled request and a fresh read, without leaking into another trip or the ordinary action',()=>sandbox(storage=>{
  safeWrite(id,'main')
  safeWrite(id+'.join','new role')
  writeTrip(id,'home',line+'\n保留这个空行。\n')
  writeTrip(id,'clinic','找护士。')
  writeTrip(later,'home','去取钥匙。')
  writeTrip(other,'home','回家看看。')
  const ready=readTrips(id)
  assert.equal(ready.home,line+'\n保留这个空行。\n')
  assert.equal(ready.clinic,'找护士。')
  assert.equal(ready.diner,undefined)
  assert.match(tripText('home',ready.home),/亲手还给遗孀/)
  assert.deepEqual(readTrips(id),ready)
  forgetTrip(id,'home',tripText('home',ready.home))
  assert.deepEqual(readTrips(id),{clinic:'找护士。'})
  assert.equal(readTrips(later).home,'去取钥匙。')
  assert.equal(readTrips(other).home,'回家看看。')
  assert.equal(safeRead(id),'main')
  assert.equal(safeRead(id+'.join'),'new role')
  assert.equal(storage.size,5)
}))

test('emptying a destination, travelling without a folded note or finishing an older request never discards another draft',()=>sandbox(()=>{
  writeTrip(id,'home',line)
  forgetTrip(id,'home',tripText('home'))
  assert.equal(readTrips(id).home,line)
  const sent=tripText('home',line)
  writeTrip(id,'home',line+'我改主意了。')
  forgetTrip(id,'home',sent)
  assert.equal(readTrips(id).home,line+'我改主意了。')
  writeTrip(id,'home','')
  assert.deepEqual(readTrips(id),{})
  writeTrip(id,'yard','换车。')
  forgetTrip(id,'yard')
  assert.deepEqual(readTrips(id),{})
}))

test('all eleven destinations reserve their own prefix and preserve the final characters including emoji',()=>sandbox(()=>{
  for(const {id:site,title} of places){
    const n=tripLimit(site)
    const full='做'.repeat(n-3)+'🔑终'
    const text=tripText(site,full)
    assert.ok(text.endsWith(full))
    assert.ok(text.includes(title))
    assert.equal(text.length,inputLimit)
    assert.throws(()=>tripText(site,full+'。'))
    assert.ok(writeTrip(id,site,full+'。'))
    assert.equal(readTrips(id)[site],full+'。')
  }
}))

test('a walk from the title page creates no trip keys and unavailable storage is detectable',()=>sandbox((storage,deny)=>{
  writeTrip(undefined,'home','不保存')
  assert.deepEqual(readTrips(undefined),{})
  assert.equal(storage.size,0)
  deny()
  assert.equal(writeTrip(id,'home',line),false)
  assert.deepEqual(readTrips(id),{})
}))

test('only an actual successful archive deletion removes every trip at all its moments',()=>sandbox(async()=>{
  const actor={at:'home',want:'听电话',blind:'怕欠情',voice:'慢',knows:'已回家',plan:'坐下'}
  const life=createLife({kind:'open',text:'我是刚搬来的邻居。'},{
    title:'家门', date:'2008-09-01', clock:'12:34',weather:'家里换了锁。',place:'家门口',
    cast:[{...actor,id:'p',name:'欧文',role:'邻居',look:3},{...actor,id:'a',name:'乔',role:'房东',look:1}],
    shots:[{who:'a',line:'钥匙还给谁？'}],change:'邻居见到房东。',options:['叫他进来','开门'],
  })
  const saved=newSave(life,'local')
  assert.equal(await storeSave(saved),true)
  const origin=draftKey(saved)
  const second=draftKey({...saved,book:{...saved.book,cursor:'other-moment'}})
  writeTrip(origin,'home',line)
  writeTrip(second,'diner','午餐')
  writeTrip(other,'yard','扳手')
  assert.equal(await forget(saved.id,{...saved,at:saved.at-1}),false)
  assert.equal(readTrips(origin).home,line)
  assert.equal(await forget(saved.id,saved),true)
  assert.deepEqual(readTrips(origin),{})
  assert.deepEqual(readTrips(second),{})
  assert.equal(readTrips(other).yard,'扳手')
}))
