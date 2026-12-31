import { useState } from 'react'
import { Icon } from './marks.tsx'
import { Portrait, Sheet } from './Common.tsx'
import type { Studio } from './world/studio.ts'
import { looks } from './ensemble.ts'
import { actor, canJoin, inputLimit, dateText, through } from './life.ts'
import type { Life, Action } from './life.ts'
import type { Model } from './director.ts'
import { hasGateway } from './director.ts'
import type { Prefs } from './saves.ts'
import { objectSymbols } from './screen.ts'
import type { Overlay, Draft } from './screen.ts'
import { place } from './setting.ts'

export function Preferences({prefs,models,refresh,trying,warning,active,close,change,served}:{
  prefs:Prefs;models:Model[];refresh:()=>void;trying:boolean;warning:string;active:string;served:string
  close:()=>void;change:(prefs:Prefs)=>void;
}) {
  const field=(key:'sound'|'reduced',label:string,desc:string)=>
    <button className="option-row" type="button" role="switch" aria-checked={prefs[key]}
      onClick={()=>change({...prefs,[key]:!prefs[key]})}>
      <div>{label}<small>{desc}</small></div><i className="slider"/>
    </button>
  return <Sheet title="游戏设置" brow="BEFORE DARK" close={close}>
    <div className="model-box">
      <div className="inline-pair">
        <label htmlFor="model">用哪个模型续写</label>
        {hasGateway()&&<button type="button" disabled={trying} onClick={refresh} className="soft-link">
          <Icon name="rotate" size={15}/>{trying?'连接中':'刷新喜鹊'}</button>}
      </div>
      {models.length>0&&<select id="model" value={active} onChange={e=>change({...prefs,model:e.target.value})}>
        {models.map(m=><option key={m.id} value={m.id}>{m.label} · {m.id.split('/')[0]}</option>)}
      </select>}
      {warning&&<p className="alert-line">{warning}</p>}
      {!hasGateway()?<p>这个网页可逛街区，也能看导入的时间线。在 Mac 版里可以用喜鹊进入新故事。</p>:
        <p>角色和行动会交给喜鹊中选定的模型。切换只影响这次游戏。存档留在本机。</p>}
      {served&&<small className="served">刚才使用 {served}</small>}
    </div>
    <div className="option-set">
      {field('sound','声音','街头环境声、脚步和动作音效')}
      {field('reduced','减少动态效果','停住自动运镜和人物表演')}
    </div>
    <button type="button" className="paper-primary" onClick={close}>完成</button>
  </Sheet>
}

export function Casting({choice,pick,cinema,close}:{
  choice:number;pick:(n:number|null)=>void;cinema?:Studio;close:()=>void
}) {
  return <Sheet title="挑一张脸" brow="ALBUQUERQUE  /  CAST" style="cast-panel" close={close}>
    <button className={'auto-face'+(choice<0?' selected':'')} onClick={()=>{pick(null);close()}}>
      <Icon name={choice<0?'check':'dice'} />让故事按我的身份选角</button>
    <div className="portrait-grid">{looks.map((look,i)=><button type="button"
      aria-label={'形象 '+(i+1)+'，'+look} title={look} key={i} className={choice===i?'selected':''}
      onClick={()=>{pick(i);close()}}>
      <Portrait cinema={cinema} look={i}/><span>{String(i+1).padStart(2,'0')}</span>
      {choice===i&&<Icon name="check" size={21}/>}
    </button>)}</div>
    <p>选择只决定长相。职业、关系和过去都由你写。</p>
  </Sheet>
}
export function Help({close}:{close:()=>void}) {
  return <Sheet title="你可以改变什么" brow="阿尔伯克基 · 新墨西哥州" close={close}>
    <div className="help-rows">
      <section><Icon name="write"/><h3>写下你是谁</h3>
        <p>一句话就够。也可以带上一个时间、一个人，或者一件你一直想改变的事。留空可随机入场。</p></section>
      <section><Icon name="chat"/><h3>按你的办法来</h3>
        <p>直接写想说的话、想做的事。可以骗过对方、打给不在场的人、递出手里的东西，或者等别人先动。</p></section>
      <section><Icon name="map"/><h3>离开现场</h3><p>打开街区，选一处前往。只在地图上走走不会推进故事。一旦离开，别人也会继续自己的生活。</p></section>
      <section><Icon name="people"/><h3>演另一个人</h3><p>在「人物」里改演认识的人，或写一个新身份中途加入。同一刻，从另一双眼睛看出去。刚才的你也有自己的打算。</p></section>
      <section><Icon name="branch"/><h3>回去试试另一种可能</h3><p>时间线保留走过的每条路。回到任何一刻重新行动，原来的选择仍在。想收尾时在「等一等」里看后日谈。</p></section>
    </div>
    <div className="key-help"><kbd>M</kbd> 街区 <kbd>R</kbd> 人物 <kbd>T</kbd> 时间线 <kbd>1</kbd><kbd>2</kbd> 行动</div>
  </Sheet>
}

type LifeSheetProps={
  life:Life;overlay:Overlay;cinema?:Studio;person?:string;close:()=>void;open:(o:Overlay)=>void
  takeover:(id:string)=>void;compose:(target:Partial<Draft>)=>void;submit:(move:Action)=>void
}
export function LifeSheet(p:LifeSheetProps) {
  const {life,overlay,cinema,person,close,open,takeover,submit,compose}=p
  const {self,near,contacts,props}=through(life)
  const chosen=person||''
  const [prop,setProp]=useState(0)
  if(overlay==='people'||overlay==='contact') {
    const call=overlay==='contact'
    const selected=contacts.find(c=>c.id===chosen)
    const others=contacts.slice().sort((a,b)=>Number(b.id===chosen)-Number(a.id===chosen)||Number(!!b.at)-Number(!!a.at))
    return <Sheet title={call?'打给谁':'这条路上的人'} brow={self.name+' / '+self.role} close={close} style="others-sheet">
      {!call&&<p className="aside-tip">从此刻换个人来演。原来的走向会保留在时间线里。</p>}
      <div className="contacts">
        {others.map(c=><article key={c.id} className={selected?.id===c.id?'here':''}>
          <div className="contact-main"><Portrait cinema={cinema} look={c.look}/>
            <div><h3>{c.name}</h3><p>{c.role}</p></div>
            {c.status!=='active'?<small>不在</small>:c.at?<small>在场</small>:null}
          </div>
          {c.status==='active'&&!life.ended&&<div className="contact-buttons">
            {c.at&&!call?<button aria-label={'和'+c.name+'私谈'} onClick={()=>compose({kind:'aside',to:c.id})}><Icon name="chat" size={16}/>私下说</button>:
              <button aria-label={'打给'+c.name} onClick={()=>compose({kind:'call',to:c.id})}><Icon name="phone" size={16}/>打电话</button>}
            {!call&&<button className="transfer" aria-label={'改演'+c.name} onClick={()=>takeover(c.id)}><Icon name="swap" size={16}/>改演{c.name}</button>}
          </div>}
        </article>)}
      </div>
      {!call&&canJoin(life)&&<button className="paper-primary join-call" type="button" onClick={()=>open('join')}>
        <Icon name="plus" size={18}/>以新身份加入
      </button>}
      {life.ended?<p>先回到之前的某一刻，就能改演其他人。</p>:
      <button className="paper-link" type="button" onClick={()=>compose({kind:'act',text:call?'我打电话给':'我去找'})}>
        <Icon name="plus" size={17}/>{call?'拨给其他人':'找其他人'}</button>}
    </Sheet>
  }
  if(overlay==='self')return <Sheet title={self.name} brow="这一次，我是" close={close}>
    <div className="myself"><Portrait cinema={cinema} look={self.look}/><div><h3>{self.role}</h3>
      <span>{place(self.at).title}</span><small>{dateText(life)}</small></div></div>
    <dl className="my-notes">
      <dt>我知道的事</dt><dd>{self.knows}</dd>
      <dt>我想要的</dt><dd>{self.want}</dd>
      {self.plan && <><dt>我原先的打算</dt><dd>{self.plan}</dd></>}
    </dl>
    {self.memory.length>0&&<details className="private"><summary>我的记忆</summary>
      {[...self.memory].reverse().map((v,i)=><p key={i}>{v}</p>)}</details>}
    <button type="button" className="paper-primary" onClick={()=>open('people')}><Icon name="swap" size={18}/>演另一个人</button>
  </Sheet>
  if(overlay==='clock')return <Sheet title="先不插手" brow={dateText(life)} close={close}>
    <p className="aside-tip">你在等的时候，其他人也会行动。</p>
    <div className="clocks">{[
      ['等对方先动','我先不出声，也不离开，看接下来谁先动。'],
      ['一小时后','我留在这里等一个小时，看事情接下来怎么发展。'],
      ['明早见','我决定暂时不插手。时间来到明天早晨。'],
    ].map(([title,text])=><button key={title} type="button" onClick={()=>submit({kind:'wait',text})}>{title}<Icon name="next" size={16}/></button>)}</div>
    <div className="end-choice"><h3>想在这里收尾？</h3><p>看一看这一路的决定怎样影响了往后的人生。你随时能回到今天。</p>
    <button className="paper-primary" type="button" onClick={()=>submit({kind:'later',text:'我不再干预，想看那些决定在日后改变了谁的生活。'})}>看后日谈<Icon name="arrow" size={18}/></button></div>
  </Sheet>
  if(overlay==='air')return <Sheet title="本地新闻" brow="KABQ  /  98.6 FM" close={close} style="news-sheet">
    <div className="broadcast-wave">{Array.from({length:64},(_,i)=><i key={i} style={{height:(11+Math.sin(i*12.3)*7+Math.sin(i*.8)*3)*1.9}}/>)}</div>
    {life.ripple&&life.ripple!==life.weather&&<section><small>后来传出的消息</small><p>{life.ripple}</p></section>}
    <section><small>{dateText(life)}</small><p>{life.weather}</p></section>
    {life.street?.map(t=><section key={t.site+t.effect}><small>{place(t.site).title}</small><p>{t.note}</p></section>)}
    <button className="paper-link" onClick={()=>open('history')}><Icon name="branch"/>回看走过的路</button>
  </Sheet>
  if(overlay==='things') {
    const item=props[prop] || props[0]
    const who=(owner:string)=>owner===self.id?'在我手里':owner===self.at?'就在附近':actor(life,owner).name+'拿着'
    const give=(text:string)=>compose({item:item.id,text})
    return <Sheet title="伸手可及" brow={life.scene.place} close={close} style="things-sheet">
      <div className="object-list">{props.map((v,i)=><button type="button" key={v.id} onClick={()=>setProp(i)} className={v===item?'selected':''}>
        <Icon name={objectSymbols[v.kind]} size={24}/><b>{v.label}</b><small>{who(v.owner)}</small>
      </button>)}</div>
      {item&&!life.ended?<div className="item-uses">
        {item.owner===self.id?<>{near.map(c=><div key={c.id} className="hand-pair">
            <button type="button" onClick={()=>compose({kind:'act',item:item.id,text:'我把'+item.label+'递给'+c.name+'。'})}>递给{c.name}<Icon name="next" size={15}/></button>
            <button type="button" onClick={()=>compose({kind:'aside',item:item.id,to:c.id,text:'我避开旁人，悄悄把'+item.label+'递给'+c.name+'。'})}><Icon name="chat" size={16}/>私下递给{c.name}</button>
          </div>)}
          <button onClick={()=>give('我把'+item.label+'留在这里。')}>留在这里<Icon name="next" size={15}/></button></>:
          <button onClick={()=>give(item.owner===self.at?'我伸手拿起'+item.label+'。':'我请'+actor(life,item.owner).name+'把'+item.label+'交给我。')}>
            {item.owner===self.at?'拿起来':'开口要过来'}<Icon name="next" size={15}/></button>}
        <button onClick={()=>give('我用'+item.label)}>我有别的用法<Icon name="write" size={15}/></button></div>:null}
      {item&&<button type="button" className="paper-link" onClick={()=>compose({item:item.id})}><Icon name="plus" size={16}/>在我写的行动里用它</button>}
      {!item&&<p>现在身边没有特别的东西。</p>}
    </Sheet>
  }
  return null
}

export function EnterHere({life,opening,edit,submit,close}:{
  life:Life;opening:string;edit:(v:string)=>void;submit:()=>void;close:()=>void
}) {
  return <Sheet title="此刻，你也在场" brow={dateText(life)} close={close} style="joining">
    <p>写下一个还没出现过的人。可以在城里另一处，也可以就在他们身边。已发生的事会保留。</p>
    <label htmlFor="extra-identity">你和这件事有什么关系？</label>
    <textarea id="extra-identity" aria-label="新身份和来意" placeholder="我是隔壁的夜班护士，刚下班。今天我没去接父亲，他一定会来找我。" value={opening} onChange={e=>edit(e.target.value)}
      spellCheck={false} rows={4} maxLength={inputLimit} onKeyDown={e=>{
        if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(opening.trim())submit()}
      }}/>
    <button className="paper-primary" type="button" onClick={submit} disabled={!opening.trim()}>用这个身份加入<Icon name="arrow" size={17}/></button>
  </Sheet>
}
