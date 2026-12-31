import { parseFrame, promptFor } from './story.ts'
import type { Command, Frame, State } from './story.ts'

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
  if (!hasGateway()) throw Error('网页离线版不连接本机模型。请打开 Mac 版。')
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
export async function direct(
  s: State,
  a: Command,
  model: string,
  signal: AbortSignal,
): Promise<{ frame: Frame; served: string }> {
  const payload: GatewayRequest = { action: 'direct', model, messages: promptFor(s, a) }
  const r = await call(payload, signal)
  if (!r.text) throw Error('没有收到完整的下一段剧情。')
  return { frame: parseFrame(r.text), served: r.model || model }
}
