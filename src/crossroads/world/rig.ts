import * as T from 'three'

export type Group = {kind:'skin'|'eyes'|'hair'|'brows'|'lashes'|'outfit'|'footwear'|'teeth';map:string;start:number;count:number}
type Joint = [string,number,number,number,number]
type Header = {
  version:1; n:number; indices:number; joints:Joint[]; groups:Group[]; morphs:Record<string,number>
}
export type Rig=ReturnType<typeof readRig>

// Little-endian, with a JSON header, indexed geometry, four bone influences
// per vertex and sparse expression displacements. Scales keep facial detail.
export function readRig(data:ArrayBuffer) {
  const bytes=new DataView(data).getUint32(0,true)
  const h=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,bytes))) as Header
  if (h.version!==1 || h.n>65535 || !h.groups.length || h.joints.length>255) throw Error('人物资源不完整')
  let ptr=bytes+4
  function take(size:number) {
    const prev=ptr
    ptr+=size
    return prev
  }
  const n=h.n
  const position=new Int16Array(data,take(n*6),n*3)
  const uv=new Uint16Array(data,take(n*4),n*2)
  const normal=new Int8Array(data,take(n*3),n*3)
  const ao=new Uint8Array(data,take(n),n)
  const bones=new Uint8Array(data,take(n*4),n*4)
  const weights=new Uint8Array(data,take(n*4),n*4)
  const index=new Uint16Array(data,take(h.indices*2),h.indices)
  const morphs:Record<string,Int16Array>={}
  for(const [name,len] of Object.entries(h.morphs)) morphs[name]=new Int16Array(data,take(len*8),len*4)
  if(ptr!==data.byteLength) throw Error('人物资源读取失败')
  return {...h,morphs,position,normal,uv,ao,bones,weights,index}
}

export function geometry(r:Rig) {
  const shape=new T.BufferGeometry()
  const points=Float32Array.from(r.position,n=>n/15000)
  shape.setAttribute('position',new T.BufferAttribute(points,3))
  shape.setAttribute('normal',new T.BufferAttribute(r.normal,3,true))
  shape.setAttribute('uv',new T.BufferAttribute(r.uv,2,true))
  shape.setAttribute('skinIndex',new T.BufferAttribute(r.bones,4))
  shape.setAttribute('skinWeight',new T.BufferAttribute(r.weights,4,true))
  const colors=new Uint8Array(r.n*3)
  for(let i=0;i<r.n;i++) colors.fill(r.ao[i],3*i,3*i+3)
  shape.setAttribute('color',new T.BufferAttribute(colors,3,true))
  shape.setIndex(new T.BufferAttribute(r.index,1))
  r.groups.forEach((g,i)=>shape.addGroup(g.start,g.count,i))
  shape.morphTargetsRelative=true
  shape.morphAttributes.position=Object.entries(r.morphs).map(([name,offsets])=>{
    const values=new Float32Array(r.n*3)
    for(let i=0;i<offsets.length;i+=4) {
      const target=(offsets[i]&65535)*3
      values[target]=offsets[i+1]/500000
      values[target+1]=offsets[i+2]/500000
      values[target+2]=offsets[i+3]/500000
    }
    const attr=new T.BufferAttribute(values,3)
    attr.name=name
    return attr
  })
  return shape
}
