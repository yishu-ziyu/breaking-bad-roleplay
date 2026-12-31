import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, ReactNode } from 'react'
import { actor, moment } from './life.ts'
import type { Life } from './life.ts'
import { Icon } from './marks.tsx'
import { Portrait } from './Common.tsx'
import type { Studio } from './world/studio.ts'
import { downloadBook, forget, importBook, listSaves, storeSave, together } from './saves.ts'
import type { Saved } from './saves.ts'
import {
  archiveBytes,
  commonPast,
  compareFrom,
  current,
  entry,
  forkAt,
  lineage,
  restore,
  tips,
  trail,
  transfers,
} from './time.ts'
import type { Book, Moment } from './time.ts'
import './timeline.css'

type Props = {
  cinema?: Studio
  row: Saved | null
  initial: 'library' | 'history'
  onLoad: (save: Saved) => void
  onClose: () => void
}
type Pair = [string, string]
const revisit = (s: Saved, id: string): Saved => ({
  ...s,
  book: forkAt(s.book, id),
  at: Math.max(Date.now(), s.at + 1),
})
const two = (n: number) => String(n).padStart(2, '0')
const timeStamp = (v: number) => {
  const d = new Date(v)
  return (
    d.getFullYear() +
    '.' +
    two(d.getMonth() + 1) +
    '.' +
    two(d.getDate()) +
    '   ' +
    two(d.getHours()) +
    ':' +
    two(d.getMinutes())
  )
}
const day = (life: Life) => moment(life).day.replaceAll('-', '.')
const short = (s: string, n: number) => ([...s].length <= n ? s : [...s].slice(0, n).join('') + '…')
const label = (step: Moment) => {
  switch (step.decision.kind) {
    case 'open':
      return step.life.turn > 0 ? '上次离开时' : '起点'
    case 'switch':
      return '换人'
    case 'join':
      return '以新身份加入'
    case 'call':
      return '通话'
    case 'aside':
      return '私下交谈'
    case 'go':
      return '抵达'
    case 'wait':
      return '等候'
    case 'later':
      return '后日谈'
    default:
      return '你的选择'
  }
}

// A two-colour New Mexico print, exposed for the actual hour and address.
function Landscape({ life }: { life?: Life }) {
  const hour = life ? (life.minute % 1440) / 60 : 17
  const night = hour < 6 || hour >= 20
  const twilight = hour >= 16 || hour < 8
  const place = life ? actor(life).at : 'mesa'
  const sky = night ? '#46484c' : twilight ? '#e8984c' : '#ceb68c'
  const back = night ? '#35353b' : twilight ? '#b85c37' : '#b57956'
  const front = night ? '#211e1e' : '#653926'
  const sun = night ? '#ffd896' : '#ffebae'
  const accent = night ? '#c07943' : '#d87949'
  const mark = useId()
  const sunX = night ? 142 : Math.min(206, 30 + (hour - 5) * 12)
  const sunY = night ? 30 : Math.max(20, 20 + Math.pow(Math.abs(hour - 13), 1.7))
  return (
    <svg
      aria-hidden="true"
      className="bd-time-print"
      viewBox="0 0 240 106"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={mark} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={night ? '#a45e43' : '#ffe589'} />
        </linearGradient>
      </defs>
      <path d="M0 0H240V106H0Z" fill={'url(#' + mark + ')'} />
      <circle cx={sunX} cy={sunY} r={night ? 9 : 25} fill={sun} />
      <path d="M0 52l17-5 15 1 6-7 34 3 9 9 42 7 29-4 22-4 30-16 8-10 28-1V106H0Z" fill={back} />
      <path d="M0 67l29-7h13v-5h15l14 6 26 5 32 6 25-4 32 2 23-10 31-3v49H0Z" fill={front} opacity=".7" />
      <path
        d="M4 55h35m19 9h8m32 8h19m86-30h27m-52 14h40M120 55h32M22 36h36m-25-3h52"
        fill="none"
        opacity=".43"
        stroke={sun}
      />
      <g fill={front}>
        {place === 'mesa' ? (
          <path d="M57 73V29h6l2 22h6V39h4l1 17-4 3h-8l1 17ZM47 46h3v14l11 2v4l-14-2Z" />
        ) : place === 'motel' || place === 'diner' || place === 'station' || place === 'wash' ? (
          <g>
            <path d="M26 61H111V80H26ZM37 18h4v59h-4zM20 23h53l-9 26H18Z" />
            <path d="M31 31h34l-3 9H30ZM32 67h25v5H32ZM67 67h26v5H67Z" fill={accent} />
            <path d="M18 27L72 24M29 57H118" stroke={front} strokeWidth="3" />
          </g>
        ) : place === 'home' ? (
          <g>
            <path d="M21 61L62 38l40 20 22 2v21H21ZM93 45h6v24h-6Z" />
            <path d="M34 61h18v8H34ZM79 62h16v7H79Z" fill={accent} />
          </g>
        ) : (
          <g>
            <path d="M15 77V46h67v-8h31v45H15Z" />
            {[20, 30, 40, 50, 60, 70].map((x) => (
              <rect key={x} x={x} y={52} width={5} height={9} fill={accent} />
            ))}
            {place === 'clinic' ? (
              <path d="M93 43h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill={sun} />
            ) : (
              <path d="M33 48l5-31h19l5 31zm0-34 14-6 16 6v14H33Z" />
            )}
          </g>
        )}
        <path d="M0 72l36-3 31 6 60-2 34 3 79-7v37H0Z" />
      </g>
      <path
        d="M151 78V44m-6 2h13m17 32V28m-9 4h18m-17 5h16m31 36V7m-10 6h20m-20 6h20"
        stroke={front}
        strokeWidth="2.5"
      />
      <path
        d="M2 31Q106 66 145 46Q158 49 166 32Q191 34 204 13L240 28M182 37Q206 35 224 19L240 23"
        stroke={front}
        fill="none"
        strokeWidth="1"
      />
      <path d="M104 74L49 106H231L124 74ZM238 82h-42l42 4Z" fill={back} />
      <path d="M114 77l4 4h3l-6-4Zm10 9 13 13h7l-16-13Z" fill={sun} />
      <path d="M0 95l57-11-36 12h17L0 102ZM157 83l47 14h-17Z" fill={accent} />
    </svg>
  )
}

type Browse = {
  cinema?: Studio
  book: Book
  selected: string
  preview: (id: string) => void
  resume: (id: string) => void
}

function Track({ book, selected, preview }: Omit<Browse, 'resume'>) {
  const items = useMemo(() => trail(book), [book])
  const active = useMemo(() => new Set(lineage(book).map((n) => n.id)), [book])
  const picked = items.findIndex((x) => x.step.id === selected)
  const rail = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const target = rail.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    const box = rail.current?.parentElement
    if (!box || !target) return
    const reveal = () => {
      if (box.scrollWidth > box.clientWidth)
        box.scrollLeft = target.offsetLeft + (target.offsetWidth - box.clientWidth) / 2
      if (
        target.offsetTop < box.scrollTop ||
        target.offsetTop + target.offsetHeight > box.scrollTop + box.clientHeight
      ) {
        box.scrollTop = target.offsetTop + (target.offsetHeight - box.clientHeight) / 2
      }
    }
    const size = new ResizeObserver(reveal)
    size.observe(box)
    const scheduled = requestAnimationFrame(reveal)
    return () => {
      size.disconnect()
      cancelAnimationFrame(scheduled)
    }
  }, [selected, items])
  const goto = (i: number, keyboard = false) => {
    if (!items[i]) return
    preview(items[i].step.id)
    if (keyboard) (rail.current?.children[i] as HTMLElement | undefined)?.focus({ preventScroll: true })
  }
  const keydown = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta: Record<string, number> = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowLeft: -1,
      Home: -picked,
      End: items.length - picked - 1,
    }
    if (!Object.hasOwn(delta, e.key)) return
    e.preventDefault()
    goto(picked + delta[e.key], true)
  }
  return (
    <section className="bd-time-track" aria-label="所有时刻">
      <div className="bd-time-switcher">
        <span>
          {picked + 1} / {items.length}
        </span>
        <button type="button" onClick={() => goto(picked - 1)} disabled={picked === 0} aria-label="上一刻">
          <Icon name="prev" size={17} />
        </button>
        <button
          type="button"
          onClick={() => goto(picked + 1)}
          disabled={picked === items.length - 1}
          aria-label="下一刻"
        >
          <Icon name="next" size={17} />
        </button>
      </div>
      <div className="bd-time-scroll">
        <div className="bd-time-way" ref={rail} onKeyDown={keydown}>
          {items.map(({ step, column, parentRow, choices }) => {
            const { life, id } = step,
              here = book.cursor === id
            const parent = items[parentRow]
            const fork = !!parent && parent.choices > 1
            const switchedDay = parent && moment(parent.step.life).day !== moment(life).day
            const { day: date, clock } = moment(life)
            const name = actor(life).name
            const track = column * 17
            return (
              <button
                key={id}
                type="button"
                className="bd-time-step"
                style={{ paddingInlineStart: 34 + track }}
                onClick={() => preview(id)}
                data-current={here ? '' : undefined}
                data-path={active.has(id) ? '' : undefined}
                tabIndex={selected === id ? 0 : -1}
                aria-current={here ? 'step' : undefined}
                aria-pressed={selected === id}
              >
                <span className="bd-time-dot" style={{ left: 11 + track }} />
                <span className="bd-time-stamp">
                  {switchedDay && <span>{date.slice(5).replace('-', '/')}</span>}
                  <time>{clock}</time>
                  <span>{short(name, 7)}</span>
                  {here ? (
                    <b>当前</b>
                  ) : life.ended ? (
                    <b>后日谈</b>
                  ) : choices > 1 ? (
                    <b>{choices} 种选择</b>
                  ) : fork ? (
                    <b>岔路</b>
                  ) : null}
                </span>
                <span className="bd-time-change">{life.scene.change}</span>
              </button>
            )
          })}
        </div>
        <svg className="bd-time-rails" aria-hidden="true" width="78" height={items.length * 96}>
          {items.map(({ step, column, parentRow }, i) => {
            if (parentRow < 0) return null
            const p = items[parentRow],
              x = 15.5 + p.column * 17,
              y = parentRow * 96 + 25
            const x2 = 15.5 + column * 17,
              y2 = i * 96 + 25
            return (
              <path
                key={step.id}
                d={
                  x === x2
                    ? 'M' + x + ' ' + y + ' V' + y2
                    : 'M' +
                      x +
                      ' ' +
                      y +
                      'V' +
                      (y2 - 42) +
                      ' Q' +
                      x +
                      ' ' +
                      (y2 - 31) +
                      ' ' +
                      (x + x2) * 0.5 +
                      ' ' +
                      (y2 - 25) +
                      ' T' +
                      x2 +
                      ' ' +
                      (y2 - 8) +
                      ' V' +
                      y2
                }
                fill="none"
                stroke={active.has(step.id) ? 'var(--bd-t-gold)' : '#8f7a62'}
                strokeWidth={active.has(step.id) ? 1.7 : 1.3}
              />
            )
          })}
        </svg>
      </div>
    </section>
  )
}

function Reading({ reading, children }: { reading: boolean; children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const view = area.current!
    const button = more.current!
    const sync = () => {
      const end = view.scrollTop + view.clientHeight >= view.scrollHeight - 3
      view.toggleAttribute('data-fade', !end)
      if (end && document.activeElement === button) view.focus({ preventScroll: true })
      button.hidden = end
    }
    const observer = new ResizeObserver(sync)
    observer.observe(view)
    view.addEventListener('scroll', sync, { passive: true })
    sync()
    return () => {
      observer.disconnect()
      view.removeEventListener('scroll', sync)
    }
  }, [])
  function next() {
    const view = area.current!
    view.scrollBy({
      top: Math.max(40, view.clientHeight - 46),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }
  return (
    <div className="bd-time-prose">
      <div
        ref={area}
        className={reading ? 'bd-time-reading' : 'bd-time-compare-log'}
        tabIndex={reading ? 0 : undefined}
        aria-live={reading ? 'polite' : undefined}
      >
        {children}
      </div>
      <button type="button" ref={more} aria-label="往下看" className="bd-time-more" hidden onClick={next}>
        <Icon name="down" size={18} />
      </button>
    </div>
  )
}

function newConsequence(book: Book, m: Moment) {
  return m.life.ripple && (!m.parent || entry(book, m.parent).life.ripple !== m.life.ripple)
    ? m.life.ripple
    : ''
}
function StoryPaper({ book, selected, preview, resume, cinema }: Browse) {
  const step = entry(book, selected)
  const { life, decision } = step,
    { scene } = life
  const self = actor(life)
  const after = book.nodes.filter((n) => n.parent === selected)
  const future = after.length > 0
  const ripple = newConsequence(book, step)
  const moved = transfers(book, step)
  const previous=step.parent?entry(book,step.parent).life:undefined
  const changed=previous?.cast.find(c=>c.id===self.id&&c.role!==self.role)
  const settled=life.settled&&life.settled!==previous?.settled?life.settled:''
  const recollections = decision.kind === 'switch' ? self.memory.slice(-2) : []
  const prior = (decision.kind === 'switch'||decision.kind==='join') && step.parent ? actor(entry(book, step.parent).life) : null
  const cta = life.ended ? '查看后日谈' : future ? '回到这一刻' : '继续这条路'
  return (
    <article className="bd-time-sheet" aria-label="这时发生了什么">
      <div className="bd-time-paper-top">
        <div>
          <time>
            {day(life)} {moment(life).clock}
          </time>
          <h2>{scene.place}</h2>
          <p>
            {self.name} <span>·</span> {self.role}
          </p>
        </div>
        {cinema && prior ? (
          <div className="bd-time-faces" aria-label={prior.name + '改为' + self.name}>
            <Portrait cinema={cinema} look={prior.look} />
            <Portrait cinema={cinema} look={self.look} />
          </div>
        ) : (
          <Landscape life={life} />
        )}
      </div>
      <Reading key={selected} reading>
        <div className="bd-time-action">
          <span>{label(step)}</span>
          <p>{decision.kind === 'open' && life.turn > 0 ? scene.change : decision.text}</p>
        </div>
        {scene.shots.map((part, i) => (
          <div className="bd-time-shot" key={i}>
            {part.move && <p>{part.move}</p>}
            {part.line && (
              <p className="bd-time-speech">
                <b>
                  {actor(life, part.who).name}
                  {part.remote ? ' · 电话' : ''}
                </b>
                {part.line}
              </p>
            )}
          </div>
        ))}
        {!!recollections.length && (
          <div className="bd-time-recollection">
            <strong>{self.name}记得</strong>
            {recollections.map((fact, i) => (
              <p key={i}>{fact.includes(' → ') ? fact.split(' → ').at(-1) : fact}</p>
            ))}
          </div>
        )}
        {!!moved.length && (
          <div className="bd-time-recollection">
            {moved.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
        )}
        {changed&& <div className="bd-time-recollection"><strong>{self.name}</strong><p>{changed.role} → {self.role}</p></div>}
        {settled && !ripple && <div className="bd-time-recollection"><strong>这件事有了结果</strong><p>{settled}</p></div>}
        {ripple && (
          <div className="bd-time-recollection">
            <strong>城里的变化</strong>
            <p>{ripple}</p>
          </div>
        )}
        {after.length > 1 && (
          <div className="bd-time-recollection">
            <strong>从这里走过的路</strong>
            {after.map((m, i) => (
              <button key={m.id} type="button" onClick={() => preview(m.id)}>
                <span>{two(i + 1)}</span>
                {short(m.decision.text, 62)}
                <Icon name="next" size={16} />
              </button>
            ))}
          </div>
        )}
      </Reading>
      <footer className="bd-time-paper-end">
        {future ? (
          <span>再选一次，原来的路也会保留。</span>
        ) : life.ended ? (
          <span>可回到更早的时刻重新选择。</span>
        ) : (
          <span />
        )}
        <button type="button" className="bd-time-resume" onClick={() => resume(selected)}>
          {cta}
          <Icon name={future ? 'rotate' : 'arrow'} size={17} />
        </button>
      </footer>
    </article>
  )
}

type CompareProps = Omit<Browse, 'selected'> & { pair: Pair; changePair: (pair: Pair) => void }
function Comparison({ book, pair, changePair, preview, resume, cinema }: CompareProps) {
  const { left, right, from } = commonPast(forkAt(book, pair[0]), pair[1])
  const alternatives = tips(book)
  const individuals = left.at(-1)?.life.lead !== right.at(-1)?.life.lead
  const select = (i: number, id: string) => {
    if (id === pair[1 - i]) changePair([pair[1], pair[0]])
    else changePair(i === 0 ? [id, pair[1]] : [pair[0], id])
  }
  return (
    <section className="bd-time-comparison">
      <button type="button" className="bd-time-junction" onClick={() => preview(from.id)}>
        <Icon name="route" size={20} />
        <span>
          <strong>{moment(from.life).clock} 从这里分开</strong>
          <span>{from.life.scene.change}</span>
        </span>
        <Icon name="next" size={18} />
      </button>
      <div className="bd-time-routes">
        {[left, right].map((steps, i) => {
          const last = steps.at(-1)!
          return (
            <article className="bd-time-sheet bd-time-contrast" key={last.id}>
              <div className="bd-time-result">
                {cinema && individuals && <Portrait cinema={cinema} look={actor(last.life).look} />}
                <span>
                  {pair[i] === book.cursor
                    ? '当前走向'
                    : '走向 ' + two(alternatives.findIndex((t) => t.id === pair[i]) + 1)}
                </span>
                {alternatives.length > 2 ? (
                  <label className="bd-time-picker">
                    <select
                      value={pair[i]}
                      onChange={(e) => select(i, e.target.value)}
                      aria-label={i === 0 ? '左边的走向' : '右边的走向'}
                    >
                      {alternatives.map((t, n) => (
                        <option key={t.id} value={t.id}>
                          {two(n + 1)} · {actor(t.life).name} · {moment(t.life).clock} ·{' '}
                          {short(t.life.scene.change, 22)}
                        </option>
                      ))}
                    </select>
                    <Icon name="down" size={16} />
                  </label>
                ) : (
                  <h2>
                    {actor(last.life).name} <small>{moment(last.life).clock}</small>
                  </h2>
                )}
                <p className="bd-time-headline">{last.life.scene.change}</p>
              </div>
              <Reading reading={false}>
                {steps.map((step, j) => (
                  <button
                    type="button"
                    key={step.id}
                    onClick={() => preview(step.id)}
                    aria-label={'回看' + step.life.scene.change}
                  >
                    <strong>
                      {j === 0
                        ? actor(step.life).name +
                          ' · ' +
                          (step.decision.kind === 'act' ? '行动' : label(step))
                        : moment(step.life).clock + ' · ' + actor(step.life).name}
                    </strong>
                    <p>{step.decision.text}</p>
                    <span>
                      {step.decision.kind === 'switch'
                        ? step.life.scene.shots[0].move
                        : last.id===step.id ? '回看这一刻' : step.life.scene.change}
                      <Icon name="next" size={14} />
                    </span>
                    {transfers(book, step).map((item) => (
                      <i key={item}>{item}</i>
                    ))}
                    {newConsequence(book, step) && <i>{step.life.ripple}</i>}
                  </button>
                ))}
              </Reading>
              <footer className="bd-time-paper-end">
                <button type="button" className="bd-time-resume" onClick={() => resume(last.id)}>
                  {last.life.ended ? '查看后日谈' : '继续这条路'}
                  <Icon name="arrow" size={17} />
                </button>
              </footer>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function Volume({
  value,
  playing,
  preview,
  resume,
  download,
  remove,
  pending,
}: {
  value: Saved
  playing: boolean
  preview: () => void
  resume: () => void
  download: () => void
  remove: () => void
  pending: boolean
}) {
  const v = current(value.book)
  const { name } = actor(v)
  const count = tips(value.book).length
  return (
    <article className="bd-time-volume">
      <button
        type="button"
        className="bd-time-open"
        onClick={preview}
        aria-label={'查看《' + v.title + '》的时间线'}
      >
        <Landscape life={v} />
        <span className="bd-time-caption">
          <span>
            {name} · {count} 条走向{value.book.nodes[0].life.turn > 0 ? ' · 续卷' : ''}
            {playing ? <b>当前</b> : value.id.startsWith('copy-') ? <b>导入</b> : null}
          </span>
          <strong>{v.title}</strong>
          <span>{v.scene.change}</span>
        </span>
      </button>
      <div className="bd-time-tools">
        <time>{timeStamp(value.at)}</time>
        <div>
          <button type="button" onClick={preview}>
            回看
          </button>
          <button type="button" disabled={pending} onClick={download}>
            导出
          </button>
          {!playing && (
            <button type="button" disabled={pending} onClick={remove}>
              删除
            </button>
          )}
        </div>
      </div>
      <button type="button" className="bd-time-resume" onClick={resume}>
        {v.ended ? '后日谈' : '继续'}
        <Icon name="arrow" size={17} />
      </button>
    </article>
  )
}

function joinLive(library: Saved[], row: Saved | null) {
  if (!row) return library
  const copy = library.filter((s) => s.id !== row.id)
  const saved = library.find((s) => s.id === row.id)
  if (!saved) return [row, ...copy]
  try {
    return [together(saved, { ...row, book: restore(JSON.stringify(row.book)) }), ...copy]
  } catch {
    // Never offer to overwrite a different file with the same identity.
    return [row, ...copy]
  }
}
export default function Timeline({ row, initial, onLoad, onClose, cinema }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const keep = useRef<HTMLButtonElement>(null)
  const from = useRef<HTMLElement | null>(null)
  const [saved, setSaved] = useState<Saved[] | null>(null)
  const [warn, setWarn] = useState('')
  const [pending, setPending] = useState(false)
  const [chosen, setChosen] = useState(initial === 'history' ? row?.id : undefined)
  const [pick, setPick] = useState(row?.book.cursor ?? '')
  const [pair, setPair] = useState<Pair | null>(null)
  const [removing, setRemoving] = useState<Saved | null>(null)
  const library = useMemo(() => joinLive(saved ?? [], row), [saved, row])
  const selected = library.find((s) => s.id === chosen)
  const book = selected?.book
  const title = pair ? '对照走向' : book ? '时间线' : '本机存档'
  const atStart = !!book && row?.id === chosen && initial === 'history'

  useLayoutEffect(() => {
    const root = dialog.current!
    from.current = document.activeElement as HTMLElement
    root.showModal()
    return () => {
      root.close()
      from.current?.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    const t = removing ? keep : close
    t.current?.focus({ preventScroll: true })
  }, [removing, title])
  useEffect(() => {
    let alive = true
    void listSaves().then(({ rows, error }) => {
      if (!alive) return
      setSaved(rows)
      if (error) setWarn('有存档未能读出。原件仍在本机。')
    })
    return () => {
      alive = false
    }
  }, [])

  function show(value: Saved) {
    setChosen(value.id)
    setPick(value.book.cursor)
    setPair(null)
    setWarn('')
  }
  function back() {
    if (removing) {
      setRemoving(null)
      return
    }
    if (pair) {
      setPair(null)
      return
    }
    setChosen(undefined)
    setWarn('')
  }
  function leave() {
    if (pending) return
    if (removing || pair || (selected && !atStart)) back()
    else onClose()
  }
  function resume(value: Saved, cursor = value.book.cursor) {
    if (!pending) onLoad(revisit(value, cursor))
  }
  function preview(id: string) {
    setPick(id)
    setPair(null)
  }
  async function download(value: Saved) {
    if (pending) return
    setWarn('')
    setPending(true)
    try {
      await downloadBook(value.book)
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setWarn('未能导出，请检查可用空间。')
    } finally {
      setPending(false)
    }
  }
  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || pending) return
    if (file.size > archiveBytes) {
      setWarn('文件超过了 4 MB，请选择本游戏导出的单卷存档。')
      return
    }
    setWarn('')
    setPending(true)
    try {
      const fresh = importBook(await file.text())
      if (!(await storeSave(fresh))) {
        setWarn('这份存档还没存到本机。请检查可用空间后重试。')
        return
      }
      setSaved((old) => [fresh, ...(old ?? [])])
      show(fresh)
    } catch {
      setWarn('没有读出完整的时间线。请选择新版《日落之前》导出的 JSON 存档。')
    } finally {
      setPending(false)
    }
  }
  async function remove(volume: Saved) {
    if (pending || row?.id === volume.id) return
    setPending(true)
    const ok = await forget(volume.id, volume)
    if (ok) setSaved((old) => old?.filter((s) => s.id !== volume.id) ?? [])
    else setWarn('存档可能有新变化，未能删除。请重新打开后确认。')
    setPending(false)
    setRemoving(null)
  }
  return (
    <dialog
      ref={dialog}
      className="bd-time"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        leave()
      }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          leave()
        }
      }}
    >
      <div className="bd-time-wrap" data-view={pair ? 'compare' : book ? 'history' : 'library'}>
        <header className="bd-time-header">
          {selected && (
            <button
              type="button"
              className="bd-time-back"
              aria-label={pair ? '返回时间线' : '全部存档'}
              onClick={back}
            >
              <Icon name="back" size={18} />
              <span>{pair ? '时间线' : '全部存档'}</span>
            </button>
          )}
          <h1>{title}</h1>
          <div className="bd-time-head-actions">
            {selected && book ? (
              <>
                {!pair && tips(book).length > 1 && (
                  <button type="button" onClick={() => setPair(compareFrom(book, pick))}>
                    <Icon name="route" size={19} />
                    对照走向
                  </button>
                )}
                <button type="button" onClick={() => void download(selected)} disabled={pending}>
                  <Icon name="save" size={17} />
                  导出
                </button>
              </>
            ) : (
              <>
                <input hidden ref={upload} type="file" accept=".json,application/json" onChange={loadFile} />
                <button
                  type="button"
                  disabled={pending || saved === null}
                  onClick={() => upload.current?.click()}
                >
                  <Icon name="file" size={18} />
                  导入存档
                </button>
              </>
            )}
            <button
              type="button"
              className="bd-time-close"
              aria-label="关闭"
              ref={close}
              disabled={pending}
              onClick={onClose}
            >
              <Icon name="x" size={21} />
            </button>
          </div>
        </header>
        {warn && (
          <div className="bd-time-warn" role="alert">
            {warn}
            <button type="button" aria-label="收起提示" onClick={() => setWarn('')}>
              <Icon name="x" size={17} />
            </button>
          </div>
        )}
        {selected && book ? (
          pair ? (
            <Comparison
              cinema={cinema}
              book={book}
              pair={pair}
              changePair={setPair}
              preview={preview}
              resume={(id) => resume(selected, id)}
            />
          ) : (
            <div className="bd-time-history">
              <h2>{current(book).title}</h2>
              <Track book={book} selected={pick} preview={preview} />
              <StoryPaper
                cinema={cinema}
                book={book}
                selected={pick}
                preview={preview}
                resume={(id) => resume(selected, id)}
              />
            </div>
          )
        ) : (
          <div className="bd-time-library">
            {library.map((value) => (
              <Volume
                key={value.id}
                value={value}
                pending={pending}
                playing={row?.id === value.id}
                resume={() => resume(value)}
                preview={() => show(value)}
                download={() => void download(value)}
                remove={() => setRemoving(value)}
              />
            ))}
            {!library.length && (
              <section className="bd-time-empty">
                <Landscape />
                <h2>{saved === null ? '正在读取…' : '还没有存档'}</h2>
                <p>做出选择后，游戏会自动记住你走过的路。</p>
                <button type="button" className="bd-time-resume" onClick={onClose}>
                  返回 <Icon name="arrow" size={17} />
                </button>
              </section>
            )}
          </div>
        )}
        {removing && (
          <div
            className="bd-time-remove"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="bd-time-confirm"
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const buttons = e.currentTarget.querySelectorAll('button')
                buttons[document.activeElement === buttons[0] ? 1 : 0]?.focus()
              }
            }}
          >
            <div>
              <h2 id="bd-time-confirm">删除《{current(removing.book).title}》？</h2>
              <p>这份存档里的 {tips(removing.book).length} 条走向会一起从本机删除，无法撤销。</p>
              <div>
                <button type="button" ref={keep} disabled={pending} onClick={() => setRemoving(null)}>
                  保留存档
                </button>
                <button type="button" disabled={pending} onClick={() => void remove(removing)}>
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
