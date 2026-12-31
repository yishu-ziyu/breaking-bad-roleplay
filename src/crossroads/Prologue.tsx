import { useRef } from 'react'
import { Icon, Seal } from './marks.tsx'
import { Tool, PendingBar } from './Common.tsx'
import { inputLimit, actor } from './life.ts'
import type { Overlay } from './screen.ts'
import type { Life } from './life.ts'
import { looks } from './ensemble.ts'

type Props={
  text:string; edit:(v:string)=>void; start:()=>void; play:()=>void; recent:Life|null; street:()=>void
  open:(o:Overlay)=>void; model:string; trying:boolean; online:boolean; busy:boolean; cancel:()=>void
  sound:boolean; mute:()=>void; appearance:number; pick:(n:number|null)=>void; failure?:React.ReactNode
}
const idea='我替一位患癌的化学老师管理网上捐款。妹妹的手术还差四万二。今天，刚好有人匿名捐了四万二。'
export default function Prologue(p:Props) {
  const ref=useRef<HTMLTextAreaElement>(null)
  const useExample=()=>{p.edit(idea);ref.current?.focus()}
  const canWrite=!!p.text.trim()
  const disabled=p.busy||p.trying
  return <main className="intro">
    <header className="intro-nav">
      <div className="brand"><Seal width={45}/><div>ABQ<small>NEW MEXICO</small></div></div>
      <div className="utilities">
        <button type="button" className={'model-indicator '+(p.online?'online':'')} disabled={disabled}
          onClick={()=>p.open('settings')}><i/>{p.trying?'连接喜鹊':p.online?p.model:'喜鹊未连接'}</button>
        <Tool name="本机存档" mark="archive" disabled={p.busy} onClick={()=>p.open('library')}/>
        <Tool name="玩法" mark="help" disabled={p.busy} onClick={()=>p.open('how')} icon/>
        <Tool icon name={p.sound?'关声音':'开声音'} mark={p.sound?'sound':'mute'} onClick={p.mute}/>
        <Tool icon mark="gear" name="游戏设置" disabled={p.busy} onClick={()=>p.open('settings')}/>
      </div>
    </header>
    <div className="intro-words">
      <section className="title-block">
        <div className="kicker"><span/>《绝命毒师》平行故事</div>
        <h1>日落之前</h1>
        <div className="english" lang="en">BEFORE DARK</div>
      </section>
      <section className="identity">
        <div className="identity-brow">
          <label htmlFor="own-life">你是谁，想改写什么？</label>
          <button type="button" className="soft-link" onClick={canWrite?()=>{p.edit('');ref.current?.focus()}:useExample} disabled={p.busy}>
            {canWrite?'清空':'试试这个身份'}<Icon name={canWrite?'x':'arrow'} size={15}/>
          </button>
        </div>
        <textarea ref={ref} name="own-life" id="own-life" autoCorrect="off"
          aria-label="你的身份和想法" rows={3} spellCheck={false} maxLength={inputLimit}
          placeholder={idea} readOnly={p.busy} value={p.text}
          onChange={e=>p.edit(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&!e.shiftKey){e.preventDefault(); if(!disabled)p.start()}}}/>
        {p.text.length>inputLimit-64&&<span className="remaining">{p.text.length} / {inputLimit}</span>}
        {p.failure}
        {p.busy?<PendingBar busy caption="阿尔伯克基，故事从这里分岔" cancel={p.cancel}/>:
          <div className="entrances">
            {p.recent&&!canWrite&&<button type="button" onClick={p.play} className="main-call pickup">
              <span>继续上次<small>{p.recent.title} · {actor(p.recent).name}</small></span><Icon name="play" size={19}/>
            </button>}
            <button type="button" className={p.recent&&!canWrite?'quiet-call':'main-call'}
              onClick={p.start} disabled={disabled} aria-label={p.online||p.trying?canWrite?'进入故事':'随机入场':'连接喜鹊'}>
              {!canWrite&&p.online&&<Icon name="dice" size={20}/>}
              {p.trying?'连接中':p.online?canWrite?'进入故事':'随机入场':'连接喜鹊'}
              <Icon name="arrow" size={19}/>
            </button>
            {(!p.recent||canWrite)&&<button className="quiet-call" type="button" onClick={p.street} aria-label="逛逛街区">
              <Icon name="map" size={18}/>逛逛街区
            </button>}
          </div>}
      </section>
    </div>
    <div className="role-reel" aria-label="调整主角的外形">
      <Tool icon mark="prev" name="上一个形象" onClick={()=>p.pick(((p.appearance<0?4:p.appearance)+looks.length-1)%looks.length)} disabled={p.busy}/>
      <button className="face-button" type="button" aria-label="挑选形象" onClick={()=>p.open('casting')} disabled={p.busy}>
        <Icon name="person" size={17}/>{p.appearance<0?'随身份选角':'形象 '+String(p.appearance+1).padStart(2,'0')}
      </button>
      <Tool icon mark="next" name="下一个形象" onClick={()=>p.pick(((p.appearance<0?4:p.appearance)+1)%looks.length)} disabled={p.busy}/>
    </div>
    <footer className="edition">
      {p.recent && !canWrite?<button onClick={p.street} aria-label="逛逛街区" disabled={p.busy}><Icon name="map" size={16}/>逛逛街区</button>:
      <span>35°05′ N 106°39′ W  / ALBUQUERQUE</span>}
    </footer>
  </main>
}
