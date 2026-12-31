import {useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Prologue from './Prologue.tsx'
import Theatre from './Theatre.tsx'
import Timeline from './Timeline.tsx'
import { Preferences, Casting, Help, LifeSheet, EnterHere } from './Backstage.tsx'
import { Failure, Sheet } from './Common.tsx'
import { current, entry, forkAt } from './time.ts'
import { actor, inhabit, inputLimit, through } from './life.ts'
import type { Opening } from './life.ts'
import { blank, combine, safeRead, safeWrite, expose } from './screen.ts'
import type { Engine, Draft, Overlay, Pending, Venue } from './screen.ts'
import { copySave, draftKey, readPrefs, writePrefs, listSaves, storeSave, advanceSave, newSave, downloadBook } from './saves.ts'
import type { Saved, Prefs } from './saves.ts'
import { forgetTrip, tripText } from './cityDraft.ts'
import { catalog, direct, hasGateway, pickModel } from './director.ts'
import type { Model } from './director.ts'
import { isSite } from './setting.ts'
import type { Site } from './setting.ts'
import { Foley } from './sound.ts'
import { Icon } from './marks.tsx'

const describe=(e:unknown)=>e instanceof Error?e.message:'喜鹊暂时没有回应。'
type Problem={message:string;last?:Pending}
type Leave =
  | {kind:'title'}
  | {kind:'open';move:Opening}
  | {kind:'load';next:Saved;rolled?:boolean}
  | {kind:'rollover';next:Saved;before:Saved;move:Pending}

function readDraft(row:Saved):Draft {
  try{
    const data=JSON.parse(safeRead(draftKey(row)))
    if(!data||!['act','aside','call'].includes(data.kind)||typeof data.text!=='string')return blank
    const at=current(row.book)
    if(data.to&&!at.cast.some(c=>c.id===data.to))return blank
    if(data.item&&!through(at).props.some(p=>p.id===data.item))return blank
    return {kind:data.kind,text:data.text.slice(0,inputLimit),...(data.to?{to:data.to}:{}),...(data.item?{item:data.item}:{})}
  }catch{return blank}
}
export default function Game(){
  const [prefs,preferences]=useState(readPrefs)
  const [sound]=useState(()=>new Foley())
  const [engine,setEngine]=useState<Engine>()
  const [row,setRow]=useState<Saved|null>(null)
  const [where,setWhere]=useState<Venue>('title')
  const [overlay,showOverlay]=useState<Overlay>(null)
  const [person,focusPerson]=useState<string>()
  const [pending,setPending]=useState<Pending|null>(null)
  const [failure,setFailure]=useState<Problem>()
  const [renderIssue,report]=useState('')
  const [failedSave,setFailedSave]=useState(false)
  const [leaving,setLeaving]=useState<Leave|null>(null)
  const [copying,setCopying]=useState(false)
  const [copyError,setCopyError]=useState('')
  const [opening,writeOpening]=useState(()=>safeRead('entry').slice(0,inputLimit))
  const [entrant,setEntrant]=useState('')
  const [chosen,pick]=useState<number|null>(null)
  const [draft,setDraft]=useState<Draft>(blank)
  const [selection,select]=useState({index:0,still:false,version:0})
  const [models,setModels]=useState<Model[]>([])
  const [trying,setTrying]=useState(()=>hasGateway())
  const [warning,setWarning]=useState('')
  const [retry,bump]=useState(0)
  const [notice,say]=useState('')
  const [restart,setRestart]=useState(0)
  const ref=useRef<HTMLDivElement>(null)
  const writing=useRef<HTMLTextAreaElement>(null)
  const submission=useRef<AbortController|null>(null)
  const lastSave=useRef(0)
  const saving=useRef<Promise<boolean>>(Promise.resolve(true))
  const unsaved=useRef(false)
  const leavingGate=useRef(false)
  const currentRow=useRef<Saved|null>(null)
  const activeModel=pickModel(models,prefs.model)
  const model=models.find(m=>m.id===activeModel)
  const here=row?entry(row.book):null
  const prev=here?.parent&&row?entry(row.book,here.parent).life:undefined
  const live=where!=='title' && here ? here.life:null
  const [tour,setTour]=useState(false)
  const life=tour?null:live
  const chosenLook=chosen??4
  const exposure=useMemo(()=>expose(life,here?.id+'-'+selection.version,selection.index,chosenLook,pending,prefs.reduced,!!overlay,prev),
    [life,here?.id,selection,chosenLook,pending,prefs.reduced,overlay,prev])
  const support=hasGateway()
  useEffect(()=>{
    const pane=ref.current!
    let closed=false
    let engine:Engine|undefined
    function refresh(){
      engine?.world.resize()
      engine?.cinema.refresh()
    }
    let watcher:ResizeObserver|undefined
    function lost(e:Event) {
      e.preventDefault()
      report('画面暂停了。重新加载画面即可，进度会保留。')
    }
    void import('./world/start.ts').then(({City,district,studio})=>{
      if(closed)return
      const world=district(pane)
      const cinema=studio(world,report)
      engine={world,cinema,City}
      world.renderer.domElement.addEventListener('webglcontextlost',lost)
      watcher=new ResizeObserver(refresh)
      watcher.observe(pane)
      window.addEventListener('resize',refresh)
      setEngine(engine)
    }).catch(()=>{
      if(!closed)report('没能启动三维画面。你仍可以继续写下行动。')
    })
    return ()=>{
      closed=true
      watcher?.disconnect()
      window.removeEventListener('resize',refresh)
      if(engine) {
        engine.world.renderer.domElement.removeEventListener('webglcontextlost',lost)
        engine.cinema.dispose()
        engine.world.dispose()
      }
    }
  },[restart])

  useLayoutEffect(()=>{
    if(engine&&where!=='street')engine.cinema.show(exposure)
  },[engine,exposure,where])
  useEffect(()=>{
    const foreground=()=>sound.foreground(!document.hidden&&document.hasFocus())
    const escape=()=>sound.foreground(false)
    window.addEventListener('focus',foreground)
    window.addEventListener('blur',escape)
    document.addEventListener('visibilitychange',foreground)
    const wake=()=>{
      document.documentElement.classList.toggle('film-asleep',document.hidden)
      engine?.cinema.refresh()
    }
    wake()
    document.addEventListener('visibilitychange',wake)
    return ()=>{
      window.removeEventListener('focus',foreground)
      window.removeEventListener('blur',escape)
      document.removeEventListener('visibilitychange',foreground)
      document.removeEventListener('visibilitychange',wake)
    }
  },[engine,sound])
  useEffect(()=>()=>{sound.dispose();submission.current?.abort()},[sound])
  useEffect(()=>{sound.configure(prefs.sound);writePrefs(prefs)},[sound,prefs])
  useEffect(()=>{sound.scene(life?actor(life).at:'motel',life?.minute??1096)},[sound,life])
  useEffect(()=>{
    if(!support)return
    const ctrl=new AbortController()
    catalog(ctrl.signal).then(rows=>{
      if(ctrl.signal.aborted)return
      setModels(rows);setWarning('');setTrying(false)
    },e=>{
      if(ctrl.signal.aborted)return
      setModels([]);setTrying(false);setWarning(describe(e))
    })
    return ()=>ctrl.abort()
  },[retry,support])
  useEffect(()=>{
    let alive=true
    void listSaves().then(v=>{
      if(alive&&!currentRow.current&&v.rows[0]){setRow(v.rows[0]); currentRow.current=v.rows[0]}
      if(alive&&v.error)say('部分存档暂时无法读取，原文件仍然保留。')
    })
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    if(!notice)return
    const n=window.setTimeout(()=>say(''),4200)
    return ()=>window.clearTimeout(n)
  },[notice])

  useEffect(()=>{
    if(overlay||where!=='stage'||!life||selection.still||pending||prefs.reduced)return
    const cut=life.scene.shots[selection.index]
    if(!cut||selection.index===life.scene.shots.length-1)return
    const time=Math.min(6200,Math.max(2400,650+(cut.move.length+cut.line.length)*103))
    const n=window.setTimeout(()=>select(s=>({...s,index:s.index+1})),time+850)
    return ()=>window.clearTimeout(n)
  },[life,selection,overlay,where,pending,prefs.reduced])
  useEffect(()=>{
    if(!life||where!=='stage'||prefs.reduced)return
    if(exposure.pose==='call')sound.cue('phone')
    else if(exposure.pose==='offer')sound.cue(exposure.prop==='keys'?'keys':'paper')
  },[life,selection.index,where,prefs.reduced,sound,exposure.pose,exposure.prop])
  function persist(next:Saved){
    const term=++lastSave.current
    const task=storeSave(next).then(ok=>{
      if(lastSave.current===term){unsaved.current=!ok;setFailedSave(!ok)}
      return ok
    },()=>{
      if(lastSave.current===term){unsaved.current=true;setFailedSave(true)}
      return false
    })
    saving.current=task
    return task
  }
  async function settleSave(){
    let active=saving.current
    while(active){
      await active
      if(saving.current===active)break
      active=saving.current
    }
    return !unsaved.current
  }
  function clearDraftFor(before:Saved,move:Pending){
    if(move.kind==='join')safeWrite(draftKey(before)+'.join','')
    else if(move.kind==='go'){
      if(move.to&&isSite(move.to))forgetTrip(draftKey(before),move.to,move.text)
    }else if(move.kind!=='wait'&&move.kind!=='later')safeWrite(draftKey(before),'')
  }
  function load(next:Saved){
    if(submission.current)return
    setTour(false)
    setFailure(undefined)
    showOverlay(null)
    setRow(next)
    currentRow.current=next
    setWhere('stage')
    setDraft(readDraft(next))
    select({index:0,still:false,version:0})
    void persist(next)
  }
  async function guardLeave(intent:Leave,proceed:()=>void){
    if(leavingGate.current||copying)return
    const active=currentRow.current
    if(!active||(intent.kind==='load'&&intent.next.id===active.id)){
      proceed()
      return
    }
    leavingGate.current=true
    try{
      const ok=await settleSave()
      if(ok){proceed();return}
      setCopyError('')
      setLeaving(intent)
      showOverlay('confirm')
    }finally{leavingGate.current=false}
  }
  function finishLeave(intent:Leave|null,savedCopy?:Saved){
    if(!intent||intent.kind==='title'){
      if(savedCopy){setRow(savedCopy);currentRow.current=savedCopy}
      setTour(false);setWhere('title');setFailure(undefined);showOverlay(null);sound.cue('rewind')
      return
    }
    if(intent.kind==='open'){
      showOverlay(null)
      void submit(intent.move)
      return
    }
    if(intent.kind==='load'){
      const next=savedCopy?{...intent.next,at:Math.max(Date.now(),intent.next.at,savedCopy.at+1)}:intent.next
      if(intent.rolled){
        if(savedCopy)say('已另存新卷，之前的路全都还在。')
        sound.cue('switch')
      }else sound.cue('rewind')
      load(next)
      return
    }
    clearDraftFor(intent.before,intent.move)
    if(savedCopy)say('已另存新卷，之前的路全都还在。')
    const next=savedCopy?{...intent.next,at:Math.max(Date.now(),intent.next.at,savedCopy.at+1)}:intent.next
    load(next)
    sound.cue('arrive')
  }
  async function saveAsCopyAndContinue(){
    const active=currentRow.current
    if(!active||copying)return
    setCopying(true)
    setCopyError('')
    try{
      const copy=copySave(active)
      const ok=await storeSave(copy)
      if(!ok){
        setCopyError('仍未能写入本机。请先导出进度，或清理空间后再试。')
        return
      }
      lastSave.current++
      saving.current=Promise.resolve(true)
      unsaved.current=false
      setFailedSave(false)
      const action=leaving
      setLeaving(null)
      finishLeave(action,copy)
    }catch{
      setCopyError('仍未能写入本机。请先导出进度，或清理空间后再试。')
    }finally{setCopying(false)}
  }
  function leaveWithoutCopy(){
    if(copying)return
    const action=leaving
    setLeaving(null)
    setCopyError('')
    if(!action||action.kind==='title'){
      setTour(false);setWhere('title');setFailure(undefined);showOverlay(null);sound.cue('rewind')
      return
    }
    lastSave.current++
    saving.current=Promise.resolve(true)
    unsaved.current=false
    setFailedSave(false)
    finishLeave(action)
  }
  function edit(v:Draft) {
    setFailure(undefined)
    setDraft(v)
    if(here&&row)safeWrite(draftKey(row),v.text||v.to||v.item?JSON.stringify(v):'')
  }
  function compose(v:Partial<Draft>) {
    setWhere('stage')
    showOverlay(null)
    edit(combine(draft,v))
    window.requestAnimationFrame(()=>{
      const input=writing.current
      input?.focus()
      input?.setSelectionRange(input.value.length,input.value.length)
    })
    sound.cue(v.kind==='call'?'phone':'take')
  }
  function open(which:Overlay,id?:string) {
    if(submission.current)return
    sound.click()
    focusPerson(id)
    if(which==='join'&&row)setEntrant(safeRead(draftKey(row)+'.join').slice(0,inputLimit))
    showOverlay(which)
  }
  function close() {
    if(copying)return
    sound.click()
    if(overlay==='confirm'){setLeaving(null);setCopyError('')}
    if(overlay==='library'&&where==='title'&&!failedSave) {
      const previous=currentRow.current
      void listSaves().then(data=>{
        if(currentRow.current===previous&&!data.error){
          const last=data.rows[0]||null
          currentRow.current=last;setRow(last)
        }
      })
    }
    showOverlay(null)
  }
  function saveCopy(){
    if(row)void downloadBook(row.book).catch(()=>say('导出未完成，请重新选择保存位置。'))
  }
  function cancel() {
    const op=submission.current
    if(!op)return
    submission.current=null
    op.abort()
    sound.cue('hangup')
    setPending(null)
    setFailure(undefined)
    select(s=>({...s,still:true}))
  }
  async function submit(move:Pending) {
    if(submission.current || (move.kind!=='open' && !move.text.trim()))return
    if(!model) {
      open('settings')
      return
    }
    const before=move.kind==='open'?null:row
    const story=before?current(before.book):null
    const ctrl=new AbortController()
    submission.current=ctrl
    showOverlay(null)
    if(where==='street')setWhere('stage')
    if(move.kind==='open')sound.enter()
    else sound.cue(move.kind==='go'?'door':move.kind==='call'?'phone':move.kind==='later'?'switch':'turn')
    setFailure(undefined)
    setPending(move)
    const timer=window.setTimeout(()=>{
      if(submission.current===ctrl){
        submission.current=null
        ctrl.abort()
        setFailure({message:'这次等得有些久。你的输入还在。',last:move})
        setPending(null)
      }
    },47000)
    try{
      const {life:next,served}=await direct(story,move,model.id,ctrl.signal)
      if(submission.current!==ctrl||ctrl.signal.aborted)return
      const updated=before?advanceSave(before,next,move,served):newSave(next,served)
      if(before&&updated.id!==before.id){
        const ok=await settleSave()
        if(submission.current!==ctrl||ctrl.signal.aborted)return
        if(!ok){
          submission.current=null
          setPending(null)
          setCopyError('')
          setLeaving({kind:'rollover',next:updated,before,move})
          showOverlay('confirm')
          return
        }
        say('已另存新卷，之前的路全都还在。')
      }
      submission.current=null
      if(move.kind==='open'){
        safeWrite('entry','')
        writeOpening('')
      } else if(before) clearDraftFor(before,move)
      setPending(null)
      load(updated)
      sound.cue('arrive')
    }catch(e){
      if(submission.current!==ctrl||ctrl.signal.aborted)return
      submission.current=null
      setPending(null)
      setFailure({message:describe(e),last:move})
    }finally{window.clearTimeout(timer)}
  }
  function begin(){
    if(trying||submission.current)return
    if(!model){open('settings');return}
    const move:Opening={kind:'open',text:opening.trim(),...(chosen!==null?{look:chosen}:{})}
    void guardLeave({kind:'open',move},()=>{void submit(move)})
  }
  function take(id:string) {
    if(!life||!row||pending||submission.current)return
    try{
      const other=inhabit(life,id)
      const move={kind:'switch' as const,to:id,text:'改演'+actor(other).name}
      const next=advanceSave(row,other,move,'')
      if(next.id!==row.id){
        void guardLeave({kind:'load',next,rolled:true},()=>{
          say('已另存新卷，之前的路全都还在。')
          sound.cue('switch')
          load(next)
        })
        return
      }
      sound.cue('switch')
      load(next)
    }catch(e){say(describe(e))}
  }
  function recall(){
    if(!row||!here?.parent||submission.current)return
    sound.cue('rewind')
    load({...row,at:Math.max(row.at+1,Date.now()),book:forkAt(row.book,here.parent)})
  }
  function street(){
    if(pending)return
    engine?.cinema.pause()
    sound.cue('door')
    setTour(where==='title')
    setWhere('street')
    showOverlay(null)
  }
  function exitStreet(){
    setWhere(tour?'title':'stage')
    setTour(false)
    sound.cue('door')
  }
  function go(id:Site,extra?:string){
    if(!life)return
    try{
      void submit({kind:'go',text:tripText(id,extra),to:id})
    }catch(e){say(describe(e))}
  }
  function back(){
    if(pending||submission.current)return
    void guardLeave({kind:'title'},()=>{
      setTour(false);setWhere('title');setFailure(undefined);showOverlay(null);sound.cue('rewind')
    })
  }
  function change(p:Prefs) {
    if(prefs.sound!==p.sound) sound.set(p.sound)
    preferences(p)
  }
  const mute=()=>change({...prefs,sound:!prefs.sound})
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||overlay||e.repeat||where==='street')return
      if(e.key==='Escape'&&pending){cancel();return}
      if(pending||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
      const k=e.key.toLowerCase()
      if(e.target instanceof HTMLButtonElement && e.key===' ')return
      if (k==='m')street()
      else if(k==='?')open('how')
      else if(k==='t')open(life?'history':'library')
      else if(life) {
        if(k==='r')open('people')
        else if(k==='escape')open('settings')
        else if(!life.ended) {
          if(k===' '||k==='/'){e.preventDefault();writing.current?.focus()}
          else if(/^[123]$/.test(k)&&!draft.text&&!draft.to&&!draft.item) {
            if(!document.querySelector('.your-turn .moves'))return
            const text=life.scene.options[Number(k)-1]
            if(text)void submit({kind:'act',text})
          }
        }
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  const failureUI=failure?<Failure issue={failure.message} retry={failure.last?()=>void submit(failure.last!):undefined}
    choose={()=>open('settings')} close={()=>setFailure(undefined)}/>:null
  return <div className={'film '+where+(prefs.reduced?' reduce':'')+(!engine?' no-stage':'')}>
    <div className="screen" ref={ref} aria-hidden="true"/>
    {where!=='street'&&<div className="vignette"/>}
    {where==='title'&&<Prologue text={opening} edit={t=>{setFailure(undefined);writeOpening(t);safeWrite('entry',t)}}
      model={model?.label||''} online={!!model} trying={trying} start={begin}
      recent={here?.life||null} play={()=>{if(row){sound.enter();load(row)}}}
      appearance={chosen??-1} pick={n=>{sound.click();pick(n)}} open={open} busy={!!pending} cancel={cancel}
      sound={prefs.sound} mute={mute} street={street} failure={failureUI}/>}
    {where==='stage'&&row&&here&&life&&<Theatre here={here} cinema={engine?.cinema} open={open} street={street} back={back}
      pending={pending} cancel={cancel} sound={prefs.sound} mute={mute} selected={selection.index}
      focus={index=>{sound.click();select(s=>({index,still:true,version:s.version+1}))}} cutKey={here.id}
      recall={recall} canRecall={!!here.parent} edit={edit} draft={draft} compose={compose} act={submit} writing={writing}
      failure={failureUI} freshNews={!!life.ripple&&life.ripple!==prev?.ripple}
      isFork={row.book.nodes.some(n=>n.parent===here.id)} saveError={failedSave} exportNow={saveCopy}/>}
    {where==='street'&&!engine&&<button className="film-notice" type="button" onClick={exitStreet}>正在打开街区 · 返回</button>}
    {where==='street'&&engine&&<engine.City world={engine.world} look={chosenLook} life={life}
      draftID={life&&row?draftKey(row):undefined} onBack={exitStreet} onPerson={id=>open('people',id)}
      reduced={prefs.reduced} busy={!!pending||!!overlay} sound={sound} onGo={go}/>}
    {overlay==='settings'&&<Preferences prefs={prefs} models={models} trying={trying} served={where==='title'?'':here?.model||''}
      active={activeModel} refresh={()=>{setTrying(true);bump(n=>n+1)}} warning={warning} close={close} change={change}/>}
    {overlay==='join'&&life&&row&&<EnterHere life={life} opening={entrant}
      edit={v=>{setEntrant(v);safeWrite(draftKey(row)+'.join',v)}} close={close}
      submit={()=>void submit({kind:'join',text:entrant.trim()})}/>}
    {overlay==='how'&&<Help close={close}/>}
    {overlay==='casting'&&<Casting choice={chosen??-1} pick={pick} cinema={engine?.cinema} close={close}/>}
    {(overlay==='library'||overlay==='history')&&<Timeline row={where==='title'&&!failedSave?null:row}
      cinema={engine?.cinema} initial={overlay}
      onLoad={save=>void guardLeave({kind:'load',next:save},()=>{sound.cue('rewind');load(save)})} onClose={close}/>}
    {life&&overlay&&['people','contact','self','air','clock','things'].includes(overlay)&&
      <LifeSheet key={overlay} overlay={overlay} life={life} cinema={engine?.cinema} close={close} person={person}
        takeover={take} open={open} compose={compose} submit={submit}/>}
    {overlay==='confirm'&&<Sheet title="先留一份进度" close={close}>
      <p>{leaving?.kind==='rollover'||(leaving?.kind==='load'&&leaving.rolled)
        ?'这一卷已满，需要自动分卷，但原卷未能写入本机。可以先另存一份独立副本，或导出后再继续。'
        :'当前进度未能写入本机。可以先另存一份独立副本，或导出后再离开。'}</p>
      {copyError&&<p className="alert-line" role="alert">{copyError}</p>}
      <button type="button" className="paper-primary" disabled={copying} onClick={()=>void saveAsCopyAndContinue()}>
        {copying?'正在保存副本…':'另存副本并继续'}
      </button>
      <div className="model-box">
        <button type="button" className="paper-link" disabled={copying} onClick={saveCopy}>导出进度</button>
        <button type="button" className="paper-link" disabled={copying} onClick={leaveWithoutCopy}>
          {leaving?.kind==='title'?'回封面，保留这次进度直到下一局':'不保存副本，直接继续'}
        </button>
        <button type="button" className="paper-link" disabled={copying} onClick={close}>取消离开</button>
      </div>
    </Sheet>}
    {renderIssue&&<button type="button" className="render-fix" onClick={()=>{setEngine(undefined);report('');setWhere(life?'stage':'title');setRestart(r=>r+1)}}>
      {renderIssue} <Icon name="rotate" size={17}/> 重载画面</button>}
    {notice&&<div className="film-notice" role="status">{notice}</div>}
  </div>
}
