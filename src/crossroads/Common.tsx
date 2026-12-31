import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Studio } from './world/studio.ts'
import { Icon } from './marks.tsx'
import type { IconName } from './marks.tsx'

export function Tool({mark,name,onClick,small=false,icon=false,active=false,disabled=false,extra='',children}:{
  mark:IconName;name:string;onClick:()=>void;small?:boolean;icon?:boolean;active?:boolean
  disabled?:boolean;extra?:string;children?:ReactNode
}) {
  return <button className={'film-tool '+extra+(small?' small':'')+(icon?' icon-only':'')+(active?' on':'')}
    aria-label={name} title={name} onClick={onClick} disabled={disabled} type="button">
    <Icon name={mark} size={small?16:19}/>{!icon && <span>{children||name}</span>}
  </button>
}

export function Portrait({cinema,look,small=false}:{cinema?:Studio;look:number;small?:boolean}) {
  const [photo,setPhoto]=useState<{look:number;src:string}|null>(null)
  useEffect(()=>{
    if(!cinema)return
    let watch=true
    void cinema.photo(look).then(src=>{if(watch&&src)setPhoto({look,src})},()=>{})
    return ()=>{watch=false}
  },[look,cinema])
  return <span className={'film-photo'+(small?' tiny':'')} data-look={look} aria-hidden="true">
    {photo?.look===look?<img alt="" src={photo.src}/>:<Icon name="person"/>}
  </span>
}

export function Sheet({title,brow,close,style='',children}:{title:string;brow?:string;close:()=>void;style?:string;children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const panel=dialog.current!
    panel.showModal()
    return ()=>panel.close()
  },[])
  return <dialog ref={dialog} aria-label={title} className={'film-sheet '+style}
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section className="sheet-inner">
      <header>
        <div>{brow&&<div className="kicker">{brow}</div>}<h2>{title}</h2></div>
        <Tool mark="x" icon name="关闭" onClick={close}/>
      </header>
      {children}
    </section>
  </dialog>
}
export function PendingBar({cancel,busy,caption}:{cancel:()=>void;busy:boolean;caption:string}) {
  return <div className="whirl" aria-live="polite">
    <i className="pulse-strip" aria-hidden="true"><b/><b/><b/></i>
    <span>{caption}</span>
    {busy&&<button type="button" className="soft-link" onClick={cancel}>取消</button>}
  </div>
}
export function Failure({issue,retry,choose,close}:{issue:string;retry?:()=>void;choose:()=>void;close:()=>void}) {
  return <div className="film-failure" role="alert">
    <span>{issue}</span>
    <div>
      {retry&&<button type="button" onClick={retry}>重试</button>}
      <button type="button" onClick={choose}>模型设置</button>
      <button type="button" onClick={close} aria-label="关掉提示"><Icon name="x" size={16}/></button>
    </div>
  </div>
}
