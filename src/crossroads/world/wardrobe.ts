import * as T from 'three'
import { readRig } from './rig.ts'
import { dress } from './people.ts'

const meshes=import.meta.glob<string>('./cast/*.mesh',{query:'?url&inline',import:'default'})
const maps=import.meta.glob<string>('./cast/*.webp',{query:'?inline',import:'default'})
async function unpack(src:string) {
  const comma=src.indexOf(',')
  if(!src.startsWith('data:') || comma<0) throw Error('人物资源没有打包。')
  const raw=atob(src.slice(comma+1))
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i)
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return readRig(await new Response(stream).arrayBuffer())
}
export function wardrobe() {
  const cache=new Map<string,Promise<T.Texture>>()
  const data=new Map<number,ReturnType<typeof unpack>>()
  let closed=false
  function read(index:number) {
    if(!data.has(index))data.set(index,meshes['./cast/'+index+'.mesh']().then(unpack))
    return data.get(index)!
  }
  function mapFor(key:string) {
    if(!cache.has(key)) cache.set(key,new Promise<T.Texture>((resolve,reject)=>{
      const img=new Image()
      img.onload=()=>{
        const tex=new T.Texture(img)
        tex.colorSpace=T.SRGBColorSpace
        tex.anisotropy=4
        tex.needsUpdate=true
        if(closed) tex.dispose()
        resolve(tex)
      }
      img.onerror=()=>reject(Error('服装纹理读取失败。'))
      void maps['./cast/'+key+'.webp']().then(src=>{img.src=src},reject)
    }))
    return cache.get(key)!
  }
  async function make(index:number) {
    const rig=await read(index)
    const parts=await Promise.all(rig.groups.map(g=>g.map?mapFor(g.map):null))
    if(closed)return
    return dress(index,rig,name=>parts[rig.groups.findIndex(g=>g.map===name)]!)
  }
  function dispose() {
    closed=true
    cache.forEach(task=>void task.then(t=>t.dispose(),()=>{}))
    cache.clear()
    data.clear()
  }
  return {make,dispose}
}
