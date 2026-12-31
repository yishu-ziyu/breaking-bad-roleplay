// The model and local archives are data. Only fields that pass these readers reach play.
export type Dict = Record<string, unknown>
export class SceneError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SceneError'
  }
}
export function check(condition: unknown, detail = '这一段没有写完整。'): asserts condition {
  if (!condition) throw new SceneError(detail)
}
export function object(v: unknown) {
  check(v && typeof v === 'object' && !Array.isArray(v))
  return v as Dict
}
export function words(v: unknown, max = 120, required = true) {
  if (!required && v == null) return ''
  check(typeof v === 'string' && v.length <= max && (!required || v.trim()), '这一段有缺字或写得过长。')
  return v.trim()
}
export function list(v: unknown, max = 12, min = 0): unknown[] {
  if (v == null && min === 0) return []
  check(Array.isArray(v) && v.length >= min && v.length <= max, '人数或场景内容不完整。')
  return v
}
export function integer(v: unknown, min: number, max: number) {
  if (typeof v === 'string' && /^\d+$/.test(v)) v = Number(v)
  check(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max, '时间或人物信息有误。')
  return v
}
export function member<T extends string>(v: unknown, xs: readonly T[]): T {
  check(xs.includes(v as T), '出现了无法识别的记录。')
  return v as T
}
export function distinct<T>(values: T[]) {
  check(new Set(values).size === values.length, '同一个人或物件出现了两次。')
}
export function parseReply(raw: string) {
  check(raw.length < 60000)
  const src = raw
    .trim()
    .replace(/^(\s*<think>[\s\S]*?<\/think>\s*)?/i, '')
    .replace(/^```(?:json)?\s*([\s\S]+?)\s*```$/i, '$1')
  try {
    return object(JSON.parse(src))
  } catch {
    throw new SceneError('模型没有返回完整的场景。可以原样重试或换一个模型。')
  }
}
export const utf8 = (s: string) => new TextEncoder().encode(s).byteLength
// Avoid cutting an emoji in half when shortening long memories.
export function clip(value: string, limit: number) {
  if (value.length <= limit) return value
  const last = value.charCodeAt(limit - 1)
  return value.slice(0, last >= 0xd800 && last <= 0xdbff ? limit - 1 : limit)
}
