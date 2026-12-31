import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Buffer } from 'node:buffer'

const base = 'http://127.0.0.1:3425/v1/'
const headers = { Authorization: 'Bearer magpie', 'Content-Type': 'application/json' }
type Entry = { id: string; display_name?: string; magpie_label?: string }
function formatError(code: number) {
  if (code === 429) return '模型繁忙或已达到今天的使用上限。可以换一个模型。'
  if (code === 401 || code === 403) return '本机喜鹊未授权此连接。'
  if (code === 404) return '此模型目前不可用，请刷新列表。'
  return '喜鹊暂时无法作答（' + code + '）。'
}
export async function getModels() {
  const response = await fetch(base + 'models', { headers, redirect: 'error', signal: AbortSignal.timeout(4000) })
  if (!response.ok) throw Error(formatError(response.status))
  const json = (await response.json()) as { data: Entry[] }
  return json.data
    .filter((x) => typeof x.id === 'string' && x.id.includes('/'))
    .map((x) => ({ id: x.id, label: x.display_name || x.magpie_label || x.id.split('/').at(-1) }))
}
export async function askModel(model: string, messages: { role: string; content: string }[], signal: AbortSignal) {
  const jsonMode = /^(kimi\/|opendesign\/(deepseek|kimi)-)/.test(model)
  const response = await fetch(base + 'chat/completions', {
    method: 'POST',
    headers,
    redirect: 'error',
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      reasoning_effort: 'low',
      max_tokens: model.startsWith('opendesign/deepseek-') ? 4608 : 3072,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal,
  })
  if (!response.ok) throw Error(formatError(response.status))
  const json = (await response.json()) as {
    model?: string
    choices?: { finish_reason?: string; message?: { content?: string } }[]
  }
  if (json.choices?.[0]?.finish_reason === 'length') return { error: '这个模型没写完，请换一个模型。' }
  return {
    model: response.headers.get('x-magpie-model') || json.model || model,
    text: json.choices?.[0]?.message?.content || '',
  }
}

export function localDirector(): Plugin {
  return {
    name: 'abq-local-director',
    apply: 'serve',
    configureServer(server) {
      let ids = new Set<string>(),
        busy = false
      server.middlewares.use('/__abq/director', async (req: IncomingMessage, res: ServerResponse) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        const reply = (v: unknown) => res.end(JSON.stringify(v))
        const host = '127.0.0.1:' + req.socket.localPort
        if (
          req.method !== 'POST' ||
          req.socket.remoteAddress !== '127.0.0.1' ||
          req.headers.host !== host ||
          req.headers.origin !== 'http://' + host ||
          req.headers['x-abq-game'] !== '1' ||
          req.headers['content-type'] !== 'application/json'
        ) {
          res.statusCode = 403
          reply({ error: '仅限本地游戏。' })
          return
        }
        try {
          let body = ''
          for await (const chunk of req) {
            body += Buffer.from(chunk).toString('binary')
            if (body.length > 32768) {
              res.statusCode = 413
              reply({ error: '内容过长。' })
              return
            }
          }
          const msg = JSON.parse(Buffer.from(body, 'binary').toString('utf8'))
          if (msg.action === 'models') {
            const models = await getModels()
            ids = new Set(models.map((m) => m.id))
            reply({ models })
            return
          }
          if (busy) {
            reply({ error: '还有一幕正在推演。' })
            return
          }
          if (
            msg.action !== 'direct' ||
            !ids.has(msg.model) ||
            !Array.isArray(msg.messages) ||
            msg.messages.length !== 2 ||
            msg.messages[0]?.role !== 'system' ||
            msg.messages[1]?.role !== 'user' ||
            typeof msg.messages[1].content !== 'string' ||
            typeof msg.messages[0].content !== 'string' ||
            !msg.messages[0].content.startsWith('你是中文互动犯罪剧《日落之前》')
          ) {
            res.statusCode = 400
            reply({ error: '无效场景或模型，请重新选择。' })
            return
          }
          busy = true
          const controller = new AbortController()
          res.on('close', () => controller.abort())
          try {
            const msgs = msg.messages.map((x: { role: string; content: string }) => ({
              role: x.role,
              content: x.content,
            }))
            reply(
              await askModel(msg.model, msgs, AbortSignal.any([controller.signal, AbortSignal.timeout(43000)])),
            )
          } finally {
            busy = false
          }
        } catch (e) {
          const readable = e instanceof Error && /^(模型|此模型|本机|喜鹊)/.test(e.message)
          reply({ error: readable ? e.message : '暂时连不上喜鹊。输入已保留，可以重试或换模型。' })
        }
      })
    },
  }
}
