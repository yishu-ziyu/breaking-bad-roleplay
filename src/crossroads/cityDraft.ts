import { inputLimit } from './life.ts'
import { safeRead, safeWrite } from './screen.ts'
import { place, places } from './setting.ts'
import type { Site } from './setting.ts'

// Appending to draftKey(row) places these under the same save-and-moment
// namespace as ordinary drafts. saves.forget() already clears that prefix.
const key=(draftID:string,to:Site)=>draftID+'.trip.'+to
export function readTrips(draftID?:string) {
  const notes:Partial<Record<Site,string>>={}
  if(draftID) for(const {id} of places){
    const note=safeRead(key(draftID,id))
    if(note)notes[id]=note
  }
  return notes
}
export function writeTrip(draftID:string|undefined,to:Site,text:string) {
  if(!draftID)return false
  const k=key(draftID,to)
  safeWrite(k,text)
  return safeRead(k)===text
}

const opening=(to:Site)=>'我现在动身前往'+place(to).title+'。'
const after='到达后：'
export const tripLimit=(to:Site)=>inputLimit-opening(to).length-after.length
export function tripText(to:Site,extra?:string) {
  const action=extra?.trim()
  if(!action)return opening(to)
  if(action.length>tripLimit(to))throw new Error('抵达后的行动太长了。请缩短一些，原文已保留。')
  return opening(to)+after+action
}

export function forgetTrip(draftID:string,to:Site,submittedText?:string) {
  const k=key(draftID,to)
  if(submittedText!==undefined){
    const saved=safeRead(k).trim()
    // An older response must not erase a newer draft from another window.
    if(!saved||saved.length>tripLimit(to)||tripText(to,saved)!==submittedText)return
  }
  safeWrite(k,'')
}
