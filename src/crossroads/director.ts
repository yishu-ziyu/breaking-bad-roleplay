import { parseReply, SceneError } from './data.ts'
import { actor, createLife, live } from './life.ts'
import { chooseForMe, findBeginning } from './beginning.ts'
import { promptFor } from './writer.ts'
import type { Action, Life, Opening } from './life.ts'
export type Model = { id: string; label: string }
type Message = ReturnType<typeof promptFor>[number]
type GatewayRequest =
  { action: 'models' } | { action: 'direct'; model: string; messages: Message[] } | { action: 'cancel' }
type Reply = { models?: Model[]; text?: string; model?: string; error?: string }
type Native = { postMessage: (msg: GatewayRequest) => Promise<Reply> }
declare global {
  interface Window {
    webkit?: { messageHandlers?: { dusk?: Native } }
  }
}
function bridge() {
  return typeof window !== 'undefined' ? window.webkit?.messageHandlers?.dusk : undefined
}
export function hasGateway() {
  return Boolean(bridge() || (import.meta.env?.DEV && location.hostname === '127.0.0.1'))
}
export const isMac = () => !!bridge()
async function call(message: GatewayRequest, signal?: AbortSignal) {
  if (!hasGateway()) throw Error('生成新剧情需要本机喜鹊。请从 Mac 版进入。')
  const native = bridge()
  const oncancel = () => {
    if (native) void native.postMessage({ action: 'cancel' }).catch(() => {})
  }
  signal?.addEventListener('abort', oncancel, { once: true })
  try {
    const r: Reply = native
      ? await native.postMessage(message)
      : await fetch('/__abq/director', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-ABQ-Game': '1' },
          body: JSON.stringify(message),
          signal,
          cache: 'no-store',
        }).then((r) => r.json())
    if (signal?.aborted) throw Error('已取消')
    if (r.error) throw Error(r.error)
    return r
  } finally {
    signal?.removeEventListener('abort', oncancel)
  }
}
export async function catalog(signal?: AbortSignal) {
  const r = await call({ action: 'models' }, signal)
  if (!r.models?.length) throw Error('没有可用的文本模型。')
  return r.models
}
export function pickModel(models: Model[], saved?: string) {
  for (const id of [
    saved,
    'kimi/k3.2-flash',
    'opendesign/deepseek-v4.1-flash-1214',
    'workbuddy/deepseek-v4.1-flash',
    'opendesign/kimi-k3.2-flash-eco',
  ]) {
    if (id && models.some((x) => x.id === id)) return id
  }
  return models[0]?.id || ''
}
export async function direct(w:Life|null, move:Opening|Action, model:string, signal:AbortSignal) {
  if(signal.aborted) throw Error('已取消')
  if(!model) throw Error('请先连接本机喜鹊。')
  if(move.kind!=='open'&&!w) throw Error('找不到正在经历的这一刻。')
  const idea=move.kind==='open'?{...move,text:move.text||chooseForMe}:move
  const messages=idea.kind==='open'?promptFor(null,idea):promptFor(w!,idea)
  const r=await call({action:'direct',model,messages},signal)
  if(!r.text) throw Error('没有收到完整的下文。可以原样重试，或换一个模型。')
  try {
    const result=parseReply(r.text)
    const life=idea.kind==='open'?createLife(idea,result):live(w!,idea,result)
    if(move.kind==='open')life.seed=findBeginning(move.text,actor(life))
    return {life, served:r.model||model}
  } catch(e) {
    if(e instanceof SceneError) throw e
    throw Error('这段情节与前文对不上。可以重试或换一个模型。',{cause:e})
  }
}
