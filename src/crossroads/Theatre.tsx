import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Icon } from './marks.tsx'
import { Tool, Portrait, PendingBar } from './Common.tsx'
import type { Studio } from './world/studio.ts'
import { actor, inputLimit, moment, through } from './life.ts'
import type { Action } from './life.ts'
import type { Moment } from './time.ts'
import type { Draft, Overlay, Pending } from './screen.ts'
import { objectSymbols, visibleCount } from './screen.ts'

type Props={
  here:Moment; cinema?:Studio; open:(o:Overlay,person?:string)=>void
  street:()=>void; back:()=>void; cancel:()=>void; sound:boolean; mute:()=>void
  selected:number; focus:(index:number)=>void; cutKey:string; recall:()=>void; canRecall:boolean
  draft:Draft;edit:(v:Draft)=>void; compose:(v:Partial<Draft>)=>void; act:(action:Action)=>void; 
  writing:RefObject<HTMLTextAreaElement|null>;pending:Pending|null
  failure?:ReactNode; freshNews:boolean; isFork:boolean; saveError:boolean; exportNow:()=>void
}
const plain=(v:string)=>v.trim().replace(/^[“「](.*)[”」]$/,'$1')
export default function Theatre({writing,...p}:Props) {
  const {open,draft,pending,here,selected,focus}=p
  const w=here.life, {self,scene,props:objects}=through(w), {day,clock}=moment(w)
  const reader=useRef<HTMLDivElement>(null)
  const current=scene.shots[selected]||scene.shots[0]
  const other=current.who?actor(w,current.who):null
  const busy=!!pending
  const switched=here.decision.kind==='switch'
  const assigned=draft.to?actor(w,draft.to):null
  const item=objects.find(o=>o.id===draft.item)
  const branches=!w.ended&&p.isFork
  const count=scene.shots.length
  const [viewport,setViewport]=useState(()=>[innerWidth,innerHeight])
  useEffect(()=>{
    const resize=()=>setViewport([innerWidth,innerHeight])
    window.addEventListener('resize',resize)
    return ()=>window.removeEventListener('resize',resize)
  },[])
  const [unfold,expand]=useState('')
  const letters=scene.shots.reduce((n,c)=>n+c.line.length+c.move.length,0)
  const one=count>visibleCount(viewport[0],viewport[1],count,letters)&&unfold!==here.id
  const choicesShown=!one||selected===count-1
  const intro=!switched&&(here.decision.kind==='open'||here.decision.kind==='join')&&!w.ended
  const receipt=()=>{const last=self.memory.at(-1)||'';return last.includes(' → ')?last.split(' → ').at(-1):last}
  const voice=other && !busy?other:self
  const direct=()=>{if(draft.text.trim()&&!busy)p.act({...draft,text:draft.text.trim()})}
  useLayoutEffect(()=>{
    const box=reader.current
    if(!box)return
    if(selected===0 || one) {
      box.scrollTop=0
      return
    }
    const cut=box.querySelector<HTMLElement>('.shot.playing')
    if(!cut || box.clientHeight>=box.scrollHeight)return
    const b=box.getBoundingClientRect(),s=cut.getBoundingClientRect()
    const delta=s.top<b.top?s.top-b.top:Math.max(0,s.bottom-b.bottom+12)
    if(delta)box.scrollBy({top:delta,behavior:'auto'})
  },[selected,here.id,one,viewport])
  return <main className={'theatre'+(busy?' working':'')+(w.ended?' last-scene':'')} data-moment={here.id}>
    <header className="play-nav">
      <div className="nav-near">
        <Tool mark="home" name="回封面" icon onClick={p.back} disabled={busy}/>
        <span className="edge"/>
        <div className="film-title"><small>日落之前</small><strong>{w.title}</strong></div>
      </div>
      <div className="play-links">
        <Tool mark="map" name="街区" onClick={p.street} disabled={busy}/>
        <Tool mark="people" name="人物" onClick={()=>open('people')} disabled={busy}/>
        <Tool mark="branch" name="时间线" onClick={()=>open('history')} disabled={busy} extra={branches?'has-fork':''}/>
        <span className="edge"/>
        <Tool mark={p.sound?'sound':'mute'} name={p.sound?'关声音':'开声音'} onClick={p.mute} icon extra="nav-sound"/>
        <Tool mark="gear" name="游戏设置" onClick={()=>open('settings')} icon disabled={busy}/>
      </div>
    </header>
    <section className="stage-side" data-closed={w.ended}>
      <div className="where">
        <span className="scene-place"><Icon name={w.ended?'nextDay':'pin'} size={16}/>{w.ended?'后日谈':scene.place}</span>
        {!w.ended&&<time dateTime={day+'T'+clock}>{day.replaceAll('-','.')} <b>{clock}</b></time>}
        {p.canRecall&&!busy&&<button aria-label="回到上一步" title="回到上一步，原来的选择会保留" className="rewind" onClick={p.recall}><Icon name="nextDay" size={17}/></button>}
      </div>
      {pending?<div className="live-intent">
        <div className="cue"><span/>{pending.kind==='join'?'同一刻，另一边':self.name} <small>{pending.kind==='join'?'':self.role}</small></div>
        <p>{pending.text}</p>
        <PendingBar busy caption={pending.kind==='later'?'日子一天天过去':pending.kind==='call'?'听筒里传来响声':pending.kind==='wait'?'时间往前走':pending.kind==='go'?'在路上':'片刻之后'} cancel={p.cancel}/>
      </div>:
      <div className="reading-column" key={p.cutKey} ref={reader}>
        {intro&&<button className="first-life" type="button" onClick={()=>open('self')}><strong>{self.name} · {self.role}</strong>{self.knows}<Icon name="next" size={14}/></button>}
        {switched?<div className="switch-scene">
          <span className="arrival">换一双眼睛</span>
          <h2>你现在是{self.name}</h2>
          <p>{self.knows}</p>
          {self.plan&&<><small>你原先的打算</small><p>{self.plan}</p></>}
          {receipt()&&receipt()!==self.knows&&<div className="latest-memory"><label>你记得</label> {receipt()}</div>}
          {objects.some(v=>v.owner===self.id)&&<button className="soft-link" onClick={()=>open('things')}>
            <Icon name="bag" size={16}/>{objects.filter(v=>v.owner===self.id).map(v=>v.label).join('、')}</button>}
        </div>:<div className={'scene-lines'+(one?' one-shot':'')}>
          {scene.shots.map((s,i)=>{
            if(one&&i!==selected)return null
            const who=s.who?actor(w,s.who):null
            return <button key={i} type="button" className={'shot'+(selected===i?' playing':'')+(!s.line?' only-action':'')}
              onClick={()=>focus(i)} aria-pressed={selected===i} aria-label={'重看'+(who?.name||'现场')+'的反应'}>
              {who && s.line && <div className="cue"><i/>{who.name}{s.remote&&<span><Icon name="phone" size={13}/>电话里</span>}</div>}
              {s.move&&<span className="cue-action">{s.move}</span>}
              {s.line&&<q>{plain(s.line)}</q>}
            </button>
          })}
        </div>}
        {!switched&&count>1&&<div className="cut-trigger">
          <button type="button" aria-label="上一段" title="上一段" disabled={selected===0} onClick={()=>focus(selected-1)}><Icon name="prev" size={15}/></button>
          <span>{selected+1} / {count}</span>
          <button type="button" aria-label="下一段" title="下一段" disabled={selected===count-1} onClick={()=>focus(selected+1)}>{one&&selected<count-1?'看下句':''}<Icon name="next" size={15}/></button>
          {count>visibleCount(viewport[0],viewport[1],count,letters)&&<button type="button" onClick={()=>{expand(one?here.id:'');focus(selected)}}>{one?'看完整段':'逐句看'}</button>}
        </div>}
      </div>}
      {p.saveError&&<button onClick={p.exportNow} className="safety-copy">本机未能写入，点这里导出进度<Icon name="save" size={16}/></button>}
      {p.failure}
      {w.ended?<div className="afterwards">
        <button type="button" className="main-call" onClick={()=>p.open('history')}>回去试另一种选择 <Icon name="branch" size={18}/></button>
        <button type="button" className="quiet-call" onClick={p.back}>另起一段人生 <Icon name="arrow" size={18}/></button>
      </div>:!busy&&<div className="your-turn">
        {branches&&<div className="film-aside">从这里行动会多一条路，原来的选择会保留。</div>}
        <div className="composer">
          {assigned&&<div className="to-label"><Icon name={draft.kind==='call'?'phone':'chat'} size={15}/>
            {draft.kind==='call'?'打给':'私下告诉'}{assigned.name}
            <button type="button" onClick={()=>p.edit({kind:'act',text:draft.text,item:draft.item})} aria-label="移除对象"><Icon name="x" size={14}/></button>
          </div>}
          {item&&<div className="to-label"><Icon name={objectSymbols[item.kind]} size={15}/>{item.label}
            <button type="button" onClick={()=>p.edit({...draft,item:undefined})} aria-label="移除物件"><Icon name="x" size={14}/></button>
          </div>}
          <div className="write-area"><Icon name="write" size={18}/>
            <textarea ref={writing} name="move" value={draft.text} maxLength={inputLimit} rows={draft.text.length>29?3:draft.text?2:1}
              placeholder={assigned?'想对'+assigned.name+'说什么？':'直接写你的做法，或说一句话…'} spellCheck={false}
              aria-label="下一步行动" onChange={e=>p.edit({...draft,text:e.target.value})}
              onKeyDown={e=>{
                if(e.key==='Escape'&&!e.nativeEvent.isComposing)e.currentTarget.blur()
                if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();direct()}
              }}/>
            {draft.text&&<button type="button" className="wipe-move" aria-label="清空行动" onClick={()=>p.edit({...draft,text:''})}><Icon name="x" size={16}/></button>}
            <button type="button" className="send-move" aria-label="执行行动" title="执行行动（Enter）" disabled={!draft.text.trim()} onClick={direct}><Icon name="arrow" size={21}/></button>
          </div>
          {draft.text.length>inputLimit-65&&<span className="remaining">{draft.text.length} / {inputLimit}</span>}
        </div>
        {choicesShown&&!draft.to&&!item&&!draft.text&&scene.options.length>0&&<div className="moves">
          {scene.options.slice(0,3).map((s,i)=><div className="suggestion" key={s}>
            <button className="decide" type="button" title="执行这项行动" onClick={()=>p.act({kind:'act',text:s})}>
              <span>{i+1}</span><b>{s}</b>
            </button>
            <button type="button" className="amend" aria-label={'改写行动 '+(i+1)} title="改写这句话" onClick={()=>p.compose({text:s})}>
              <Icon name="write" size={17}/>
            </button>
          </div>)}
        </div>}
        <div className="move-tools">
          <Tool small mark="phone" name="打电话" onClick={()=>open('contact')}/>
          {objects.length>0&&<Tool small mark="bag" name="物件" onClick={()=>open('things')}>物件 <i>{objects.length}</i></Tool>}
          <Tool small mark="clock" name="等一等" onClick={()=>open('clock')}/>
          <Tool small mark="tower" name="本地新闻" onClick={()=>open('air')} extra={p.freshNews?'new-report':''}/>
        </div>
      </div>}
    </section>
    {!busy&&voice.id!==w.lead && <div className="on-screen">
      <button className="person-chip" type="button" onClick={()=>open(voice.id===w.lead?'self':'people',voice.id)}
        aria-label={'查看'+voice.name}>
        <span>{voice.name}</span><small>{voice.role}</small><Icon name="next" size={14}/>
      </button>
      
    </div>}
    <aside className="self-strip">
      <button type="button" onClick={()=>open('self')} disabled={busy} aria-label="我的身份和记忆">
        <Portrait look={self.look} cinema={p.cinema} small/><div><small>我 · {self.role}</small><b>{self.name}</b></div>
        <Icon name="next" size={15}/>
      </button>
      {p.freshNews?<button className="news-flash" type="button" onClick={()=>open('air')} disabled={busy}>
        <Icon name="tower" size={16}/>{w.ripple}</button>:null}
    </aside>
  </main>
}
