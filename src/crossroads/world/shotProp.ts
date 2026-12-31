import type { Action, Opening, Shot, through } from '../life.ts'
import type { PropKind } from '../ensemble.ts'
import { intention } from './direction.ts'
import type { Pose } from './direction.ts'

type View = ReturnType<typeof through>
type Visible = View['props'][number]
type Aim = { pose: Pose; prop?: PropKind }
const listening: Aim = { pose: 'listen' }
const call: Aim = { pose: 'call', prop: 'phone' }

// A scene can show a disposable cup or a scrap of paper without making it a
// tradable object. Use only the physical noun on screen; never scan dialogue,
// character knowledge, other branches, or the model's unfiltered inventory.
const shapes: Partial<Record<PropKind, RegExp>> = {
  envelope: /信封|信袋|工资袋|薪水袋|红包/u,
  keys: /钥匙|钥匙串/u,
  phone: /手机|电话|听筒|座机/u,
  photo: /照片|相片|合照|拍立得|相纸|相框/u,
  cash: /现金|现钞|钞票|纸币|美钞|美金|美元|钱款|[沓叠笔]钱|^钱(?=从|一|$)/u,
  cup: /杯子|纸杯|茶杯|酒杯|咖啡杯|咖啡|马克杯|水杯|杯沿/u,
  bag: /公文包|提包|[布皮纸挎书背]包|旅行袋|塑料袋|手袋|纸袋|布袋/u,
  box: /盒子|箱子|纸箱|纸盒|工具箱|礼盒|药盒|铁盒/u,
  paper:
    /纸[片条张页巾]|[张页叠].{0,10}纸(?!箱|袋|杯|盒)|口播纸|登记卡|请假条|旧报纸|信纸|信件|传票|支票|车票|邮票|收据|借据|清单|表格|账单|合同|名单|便条|字条|通知|文件|存折|单据|工资条|汇票|发票|电影票/u,
}
function named(text: string, items: Visible[]) {
  let prop: PropKind | undefined
  let at = Infinity
  for (const item of items) {
    const p = text.indexOf(item.label)
    if (p >= 0 && p < at) {
      prop = item.kind
      at = p
    }
  }
  for (const kind of Object.keys(shapes) as PropKind[]) {
    const p = text.search(shapes[kind]!)
    if (p >= 0 && p < at) {
      prop = kind
      at = p
    }
  }
  return prop
}

const reject =
  /(?:没(?:有)?|不肯|不愿|拒绝|并未|不去|不敢|不再|未曾|不)(?:把.{0,15})?(?:再|肯|愿|去|伸手去?|动手去?)?(?:接|收|拿|碰|递|交|捡|取|给)|拒收|拒接|手缩回|缩回手|摆手|摇了?摇头|挡开|拂开|甩开|躲开|推开(?:你|他|她|对方|那|这)/u
const negatedRelease =
  /(?:没(?:有)?|不肯|不愿|并未|不去|不敢|不再|未曾|不)(?:把.{0,15})?(?:放下|放回|放了?回去|藏回|藏了?回去|搁下|收起|收了?起来|挂断|挂掉|掐断|按掉|塞回|塞了?回去|揣[进回]|插回|扣回|扔进|丢进|松开)/u
const release =
  /放下|放回|放了?回去|藏回|藏了?回去|搁下|收起|收了?起来|挂断|挂掉|掐断|按掉|塞回|塞了?回去|揣[进回]|插回|扣回|(?:塞进|放进|装进|收进|藏进).{0,8}(?:衣袋|内袋|口袋|包里|公文包|废纸箱|垃圾|提包|兜里|外套|抽屉|夹克)|扔进|丢进|松开/u
const contact =
  /接住|接过|接下|收下|拿过|递|交给|交到|还给|退给|塞给|塞到|塞进|推回|推向|推给|推到|推过|送到|递出|端(?:起|着|过|到|在)|捧|拎|拿|握|抓|举|捏|攥|掏出|抽出|取出|摸出|亮出|翻(?:开|过|到)|拆开|展开|摊开|垫在|压在|按在|捡起|放到|放在|搁在|夹着|转着|晃了|拍在|摘下来|搁到|摆下|摊在|挪开/gu
const giving = /^(?:递|交给|交到|还给|退给|塞给|推回|推向|推给|推到|推过|送到)/u
const receiving = /^(?:接|收下|拿过)/u
const reference =
  /^(?:(?:你|我|她|他|对方)?(?:刚才|刚刚)?的?)?(?:它|那[件张串份把个只]|这[件张串份把个只]|东西|手[里上]的)|^(?:过去|给你|给他|给她|过来|到你|回去|出去|你面前|你手里|给你看|$)/u
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

type Continuity = { outgoing?: Visible[]; incoming?: Visible[]; carried?: PropKind; pending?: Visible }
function motion(shot: Shot, view: View, continuity: Continuity = {}): Aim {
  const { who } = shot
  if (shot.remote || shot.mood === 'phone') return call
  const text = shot.move.replace(/“[^”]*”|「[^」]*」|"[^"]*"/gu, '')
  const fallback = intention('', shot.mood, false)
  let aim: Aim | undefined
  const people = [view.self, ...view.contacts].filter((c) => c.id !== who)
  const others = [
    ...(who === view.self.id ? ['对方', '别人', '旁人'] : ['你', '我', '对方', '别人', '旁人']),
    ...people.map((c) => escapeRe(c.name)),
  ].join('|')
  // Strip another person's participial modifier ("你递来的信封" -> "你的信封")
  // so looking at or pushing away someone else's offered prop is never misread
  // as the speaker offering or holding it.
  const otherModifier = new RegExp(
    `((?:${others})(?:刚才|刚刚)?(?:手里|手上)?)(?:递|交给|交到|还给|退给|推|塞|给|拿|握|攥|端|举)(?:过?[来去]|出|起)?(?:着|了)?的`,
    'gu',
  )
  for (const part of text.split(/[，。；！？,;!?\n]/u)) {
    const cut = part.trim()
    if (!cut || (who !== view.self.id && /^(?:你|我)/u.test(cut)) || people.some((c) => cut.startsWith(c.name)))
      continue
    if (
      /(?:请|让|催|要|要求|劝)(?:你|我|她|他|对方)|(?:命令|吩咐|提醒|打算|想要|本来要|准备让|请).{0,12}(?:拿|递|给|交)/u.test(
        cut,
      )
    )
      continue
    if (release.test(cut) && !negatedRelease.test(cut)) {
      aim = fallback
      continue
    }
    if (aim?.pose === 'call') continue
    if (reject.test(cut)) {
      aim = { pose: 'refuse' }
      continue
    }
    if (
      /(?:接起|接听|接通|拨通|拨打|拨)(?:了)?[^，。；！？]{0,6}(?:电话|手机|号码)|(?:举起|拿起)听筒|贴[到在]耳|(?:听筒|手机|电话).{0,6}耳|(?:电话|手机).{0,6}(?:接听|接通)/u.test(
        cut,
      )
    ) {
      aim = call
      continue
    }
    const own = cut.replace(otherModifier, '$1的')
    const hands = [...own.matchAll(contact)]
    const hit = own.includes('把') || own.includes('将') ? hands.at(-1) : hands[0]
    if (!hit) {
      const movement = intention(own, shot.mood, false)
      if (movement.pose !== 'speak' && movement.pose !== 'listen') aim = movement
      continue
    }
    const verb = hit[0],
      start = own.slice(0, hit.index),
      end = own.slice(hit.index + verb.length)
    // In “把信封垫在杯底” the cup is a destination. In “从信封里抽出照片”
    // the envelope is a container. Neither belongs in the actor's hand.
    const object = start.match(/[把将](.+)$/u)?.[1] || end
    const take = receiving.test(verb)
    const transfer = (take ? continuity.incoming : continuity.outgoing) || []
    const explicit = named(object, view.props)
    const unique = transfer.length === 1 ? transfer[0].kind : undefined
    const prop =
      explicit ||
      (reference.test(object) ? continuity.pending?.kind || aim?.prop || continuity.carried || unique : undefined)
    const shown = prop && transfer.some((item) => item.kind === prop)
    const offer = !take && (giving.test(verb) || shown || /(?:塞进|放到|塞到).{0,8}手/u.test(own))
    if (prop) aim = { pose: offer ? 'offer' : 'hold', prop }
    else if (offer) aim = { pose: 'offer' }
  }
  return aim || fallback
}

export function shotProp(
  view: View,
  selected: number,
  before?: View | null,
  waiting?: Opening | Action | null,
): Aim {
  if (waiting) {
    if (waiting.kind === 'call') return call
    if (waiting.kind !== 'act' && waiting.kind !== 'aside') return listening
    const item = view.props.find((p) => p.id === waiting.item && p.owner === view.self.id)
    if (waiting.item && !item) return { pose: 'speak' }
    const aim = motion(
      { move: waiting.text, who: view.self.id, line: '', mood: 'resolve', remote: false },
      view,
      { pending: item },
    )
    if (
      aim.prop &&
      aim.pose !== 'call' &&
      !view.props.some((p) => p.owner === view.self.id && p.kind === aim.prop)
    )
      return { pose: 'speak' }
    return aim
  }
  const shots = view.scene.shots
  const index = Math.min(selected, shots.length - 1)
  const current = shots[index]
  if (!current?.who || current.who === view.self.id) return listening
  const who = current.who
  const outgoing: Visible[] = [],
    incoming: Visible[] = []
  if (before?.self.id === view.self.id) {
    for (const now of view.props) {
      const was = before.props.find((p) => p.id === now.id)
      if (!was || was.owner === now.owner) continue
      if (was.owner === who) outgoing.push(now)
      if (now.owner === who) incoming.push(now)
    }
  }
  const prev = shots[index - 1]
  const prevAim = prev?.who === who && !prev.remote && prev.mood !== 'phone' ? motion(prev, view) : undefined
  const carried = prevAim && prevAim.pose !== 'call' ? prevAim.prop : undefined
  return motion(current, view, { outgoing, incoming, carried })
}
