import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { clock, place, places } from './setting.ts'
import type { Site } from './setting.ts'
import { chapter, comparePaths, lineage, now, reading, recall } from './story.ts'
import type { Book, BookNode } from './story.ts'
import type { Model } from './director.ts'
import { hasGateway } from './director.ts'
import { archiveBytes, downloadBook, importBook } from './saves.ts'
import type { Prefs, Saved } from './saves.ts'
import { Icon } from './marks.tsx'
import { Badge } from './Play.tsx'

export function Dialog({
  children,
  title,
  dismiss,
  wide = false,
  floating = false,
}: {
  children: ReactNode
  title: string
  dismiss: () => void
  wide?: boolean
  floating?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      className={'dialog' + (wide ? ' wide' : '') + (floating ? ' floating' : '')}
      onClick={(e) => {
        if (!floating && e.target === ref.current) dismiss()
      }}
    >
      <div className="dialog-paper">
        {!floating && (
          <div className="sheet-title">
            <h2>{title}</h2>
            <button aria-label="关闭" className="bare close" onClick={dismiss}>
              <Icon name="x" />
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}
type SettingsProps = {
  models: Model[]
  prefs: Prefs
  onChange: (p: Partial<Prefs>) => void
  reload: () => void
  connection: string
  served: string
  home: () => void
  canHome: boolean
  quit: () => void
}
export function Settings({
  prefs: p,
  models,
  onChange,
  reload,
  connection,
  served,
  home,
  canHome,
  quit,
}: SettingsProps) {
  const providers = [...new Set(models.map((m) => m.id.split('/')[0]))]
  return (
    <div className="settings">
      <h3>AI 设置</h3>
      <div className="mode-row">
        <button
          aria-pressed={p.mode === 'llm'}
          onClick={() => {
            onChange({ mode: 'llm' })
            if (!models.length) reload()
          }}
          disabled={!hasGateway()}
        >
          <Icon name="star" size={16} /> 喜鹊模型
        </button>
        <button aria-pressed={p.mode === 'local'} onClick={() => onChange({ mode: 'local' })}>
          本地推演
        </button>
      </div>
      {p.mode === 'llm' && hasGateway() ? (
        <>
          <div className="model-box">
            <label>
              每一幕由哪个模型续写
              <select name="model" value={p.model} onChange={(e) => onChange({ model: e.target.value })}>
                {!models.length && <option>暂未连接</option>}
                {providers.map((group) => (
                  <optgroup key={group} label={group}>
                    {models
                      .filter((m) => m.id.split('/')[0] === group)
                      .map((m) => (
                        <option value={m.id} key={m.id}>
                          {m.id}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div>
              <span className={models.length ? 'ok' : ''}>
                {connection || '已连接 · ' + models.length + ' 个模型'}
              </span>
              <button className="link" onClick={reload}>
                <Icon name="rotate" size={14} /> 刷新列表
              </button>
            </div>
          </div>
          {served && <div className="served">上次作答 {served}</div>}
          <p>
            每次入场、抉择和续章都会把本局身份、行动和剧情交给选中的模型处理，计入该模型的套餐用量。请勿填写私人信息。失败后由你决定是否重试。
          </p>
        </>
      ) : (
        <p>
          {!hasGateway()
            ? '此文件是独立离线版。打开 Mac 版即可连接本机喜鹊。'
            : '不调用大模型。人物根据已有线索和优先级行动，自由输入只能识别部分意图。'}
        </p>
      )}
      <div className="switches">
        <label>
          环境音与交互音效
          <input type="checkbox" checked={p.sound} onChange={(e) => onChange({ sound: e.target.checked })} />
        </label>
        <label>
          减少动态效果
          <input type="checkbox" checked={p.reduced} onChange={(e) => onChange({ reduced: e.target.checked })} />
        </label>
      </div>
      <p>进度保存在此设备。选择「我的时间线」可以导出备份或导入之前的存档。</p>
      <div className="settings-actions">
        {canHome && (
          <button className="link" onClick={home}>
            <Icon name="home" size={17} />
            回主菜单
          </button>
        )}
        <button className="primary" onClick={quit}>
          完成 <Icon name="check" size={18} />
        </button>
      </div>
    </div>
  )
}

function NodeRow({
  node,
  indent,
  selected,
  choose,
  other,
}: {
  node: BookNode
  indent: number
  selected: boolean
  choose: () => void
  other: boolean
}) {
  const s = node.state,
    e = s.history.at(-1)
  return (
    <button
      className={'node-row' + (selected ? ' chosen' : '') + (other ? ' parallel' : '')}
      onClick={choose}
      style={{ '--indent': Math.min(3, indent) } as CSSProperties}
      aria-current={selected ? 'step' : undefined}
    >
      <span className="node-time">{clock(s.left)}</span>
      <span className="node-dot" />
      <span className="node-body">
        <b>
          {node.discovery
            ? '找到物证 · ' + node.discovery
            : e?.action || (s.volume ? '续章 · ' + chapter(s).title : '踏入' + place(s.site).title)}
        </b>
        <small>
          {node.discovery
            ? '现场搜寻 · 未推进时间'
            : s.ending
              ? '结局 · ' + s.ending.title
              : e?.outcome || s.scene.headline}
        </small>
        {!node.discovery && e?.news && <em>{e.news}</em>}
        {selected && <em>当前所在</em>}
      </span>
      {!selected && <Icon name="rotate" size={16} />}
    </button>
  )
}
export function Log({
  book,
  recallAt,
  go,
  openSaves,
}: {
  book: Book
  recallAt: (id: string) => void
  go: (id: Site) => void
  openSaves: () => void
}) {
  const s = recall(book),
    ep = chapter(s)
  const [tab, setTab] = useState(s.ending ? 1 : 0)
  const [target, select] = useState<BookNode>()
  const endings = book.nodes.filter((n) => !!n.state.ending)
  const path = lineage(book)
  const children = (id: string | null) => book.nodes.filter((n) => n.parent === id)
  const nodes: { node: BookNode; indent: number }[] = []
  function walk(id: string | null, level: number) {
    children(id).forEach((node, index) => {
      const indent = level + Number(index > 0)
      nodes.push({ node, indent })
      walk(node.id, indent)
    })
  }
  walk(null, 0)
  return (
    <section className="log">
      <div className="log-tabs">
        {['现状', '时间线', '去处', ...(endings.length > 1 ? ['结局对比'] : [])].map((t, i) => (
          <button
            key={i}
            onClick={() => {
              setTab(i)
              select(undefined)
            }}
            aria-pressed={tab === i}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <b className="stamp">
            {ep.tag} / {s.identity.job}
          </b>
          <h3>{s.identity.aim}</h3>
          {s.goal && <p className="personal">{s.goal}</p>}
          <p>{reading(s)}</p>
          <div className="ledger">
            <div>
              证人 · {ep.witness}
              <b>{s.safe ? '已安全离开' : ['心存戒备', '愿意交谈', '信任你', '与你共进退'][s.trust]}</b>
            </div>
            <div>
              外界压力<b>{['平静', '有人留意', '风声渐紧', '有人跟踪', '调查临近', '被盯上了'][s.pressure]}</b>
            </div>
            <div>
              原定事件<b>{now(s)}</b>
            </div>
            <div>
              证据去向<b>{s.public ? '已经公开' : s.hidden ? '保持沉默' : '尚未公开'}</b>
            </div>
          </div>
          <h4>旁证 · {s.evidence.length} 份</h4>
          {s.evidence.length ? (
            <ol>
              {s.evidence.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          ) : (
            <p>在街区内取证。拿到一份可要求保全，拿到两份能去电台公开。</p>
          )}
          {s.facts.length > 0 && (
            <>
              <h4>记住的事</h4>
              <ol>
                {s.facts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            </>
          )}
          {s.legacy && (
            <>
              <h4>之前的故事</h4>
              <p>{s.legacy}</p>
            </>
          )}
          {s.sets && Object.keys(s.sets).length > 0 && (
            <>
              <h4>街区的变化</h4>
              <ol>
                {Object.values(s.sets).map(
                  (c) =>
                    c && (
                      <li key={c.site}>
                        {place(c.site).title} · {c.caption || '现场已改变'}
                      </li>
                    ),
                )}
              </ol>
            </>
          )}
          <h4>{s.volume ? '如果你不插手' : '原来的走向'}</h4>
          <p>{ep.original}</p>
        </>
      )}
      {tab === 1 && (
        <>
          <p>选中任何时刻都可以回去重走。原有选择和结局都会保留。</p>
          <div className="branches">
            {nodes.map(({ node, indent }) => (
              <NodeRow
                key={node.id}
                node={node}
                indent={indent}
                other={!path.includes(node)}
                selected={node.id === book.cursor}
                choose={() => select(node)}
              />
            ))}
          </div>
          {target && (
            <div className="go-back">
              <small>
                {clock(target.state.left)} · {target.state.scene.actor}
              </small>
              <p>{target.state.scene.story}</p>
              <button className="primary" onClick={() => recallAt(target.id)}>
                {target.id === book.cursor ? '回到游戏' : target.state.ending ? '查看这个结局' : '从这里改写'}{' '}
                <Icon name="route" size={17} />
              </button>
            </div>
          )}
        </>
      )}
      {tab === 2 && (
        <div className="place-list">
          {places.map((p) => (
            <button key={p.id} onClick={() => go(p.id)} disabled={!!s.ending}>
              <Badge site={p.id} />
              <small>
                {p.owner} · {s.checked.includes(p.id) ? '已搜查' : p.clue}
              </small>
              <Icon name="next" size={17} />
            </button>
          ))}
        </div>
      )}
      {tab === 3 && <Comparison book={book} endings={endings} choose={recallAt} />}
      <button className="link log-library" onClick={openSaves}>
        <Icon name="save" size={17} />
        我的时间线与备份
      </button>
    </section>
  )
}

function Comparison({ book, endings, choose }: { book: Book; endings: BookNode[]; choose: (id: string) => void }) {
  const [indices, setPair] = useState([endings.length - 2, endings.length - 1])
  const pair = indices.map((i) => endings[i])
  const split = comparePaths(book, pair[0].id, pair[1].id)
  function change(side: number, index: number) {
    const copy = [...indices]
    if (index === copy[1 - side]) copy[1 - side] = copy[side]
    copy[side] = index
    setPair(copy)
  }
  return (
    <div className="comparison">
      <div className="fork-time">
        <Icon name="route" size={18} /> {clock(split.at.state.left)} · 从这里分开
      </div>
      <div className="outcome-grid">
        {pair.map(({ id, state: s }, side) => (
          <div key={id} className="compare-path">
            {endings.length > 2 ? (
              <select
                aria-label={side ? '右侧结局' : '左侧结局'}
                value={indices[side]}
                onChange={(e) => change(side, Number(e.target.value))}
              >
                {endings.map((n, i) => (
                  <option key={n.id} value={i}>
                    {i + 1} · {n.state.ending?.title}
                  </option>
                ))}
              </select>
            ) : (
              <h3>{s.ending!.title}</h3>
            )}
            <b>{side ? split.right : split.left}</b>
            <ul>
              <li>{s.asset === 'saved' ? chapter(s).good : chapter(s).bad}</li>
              <li>
                {chapter(s).witness}
                {s.safe ? '安全离开' : '留在镇上'}
              </li>
              <li>{s.public ? '证据已播出' : '线索未公开'}</li>
            </ul>
            <p>{s.ending!.after}</p>
            <button className="link" onClick={() => choose(id)}>
              回看结局 <Icon name="next" size={14} />
            </button>
          </div>
        ))}
      </div>
      <button className="primary" onClick={() => choose(split.at.id)}>
        回到分开之前 <Icon name="rotate" size={18} />
      </button>
    </div>
  )
}

export function Archive({
  rows,
  resume,
  remove,
  onImport,
}: {
  rows: Saved[]
  resume: (s: Saved) => void
  remove: (id: string) => void
  onImport: (s: Saved) => void
}) {
  const [deleteId, setDelete] = useState('')
  const [warning, warn] = useState('')
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="saves">
      {rows.length === 0 && <p>进入第一段故事后，进度会自动保存在这里。</p>}
      {rows.map((row) => {
        const s = recall(row.book)
        return (
          <div key={row.id} className="save-row">
            <button className="load-row" onClick={() => resume(row)}>
              <span>
                {new Date(row.at).toLocaleString('zh-CN', {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {chapter(s).title}
              </span>
              <strong>
                {s.identity.job} <Icon name="next" size={17} />
              </strong>
              <span>
                {s.ending ? '已完结 · ' + s.ending.title : clock(s.left) + ' · ' + s.scene.headline} /{' '}
                {row.book.nodes.length} 个时刻
              </span>
            </button>
            <div className="file-actions">
              <button className="link" onClick={() => downloadBook(row.book)}>
                导出
              </button>
              {deleteId !== row.id ? (
                <button className="link" onClick={() => setDelete(row.id)}>
                  删除
                </button>
              ) : (
                <>
                  <button className="link" onClick={() => setDelete('')}>
                    取消
                  </button>
                  <button className="link danger" onClick={() => remove(row.id)}>
                    确认删除整条时间线
                  </button>
                </>
              )}
            </div>
          </div>
        )
      })}
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="选择存档"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          try {
            if (file.size > archiveBytes) throw Error()
            onImport(importBook(await file.text()))
          } catch {
            warn('无法读取这份存档。请使用本游戏导出的 JSON。')
          }
        }}
      />
      <button className="outline" onClick={() => input.current?.click()}>
        <Icon name="plus" size={17} /> 导入存档
      </button>
      {warning && (
        <p role="alert" className="error">
          {warning}
        </p>
      )}
    </div>
  )
}

export function Help() {
  return (
    <div className="help">
      <h3>谁值得你冒险？</h3>
      <p>
        在日落前，你有 50
        分钟改写一件事。看清现场，选一个行动，或直接写下你想说的话、想做的事。每次选择都会让局面继续发展。
      </p>
      <h4>去哪里？</h4>
      <p>
        点街面行走，点建筑直接去门口。地图能一键带路。拖动画面旋转视角，滚轮或双指缩放。只有提交行动会耗费剧情时间。
      </p>
      <h4>先做什么？</h4>
      <p>
        收集一份旁证或赢得信任，可以在原事件地点保住实物。证人信任你以后，能安排安全离开。压力达到第四级，除了避险，每次行动会多用三分钟。想公开真相，就把两份线索带到电台。街上的发光物件可以直接捡起。
      </p>
      <h4>能否反悔？</h4>
      <p>在手记里打开时间线，选以前的时刻。你的决定会分出新的故事，旧路也还在。</p>
      <div className="cheat">
        {[
          ['WASD / 方向键', '步行'],
          ['Shift', '奔跑'],
          ['E', '查看现场'],
          ['M', '地图'],
          ['Q / R', '旋转镜头'],
          ['Esc', '返回'],
        ].map(([a, b]) => (
          <div key={a}>
            <kbd>{a}</kbd>
            {b}
          </div>
        ))}
      </div>
    </div>
  )
}

function localVoice() {
  return window.speechSynthesis?.getVoices().find((v) => v.localService && /^zh[-_]CN/i.test(v.lang))
}
export function Tuner({
  site,
  seed,
  done,
  noise,
  sound,
}: {
  site: Site
  seed: number
  done: () => void
  noise: (n: number) => void
  sound: boolean
}) {
  const [voice, voiceFound] = useState(localVoice)
  const [speaking, status] = useState(false)
  const [unavailable, warn] = useState(false)
  const spoken = useRef<SpeechSynthesisUtterance | undefined>(undefined)
  useEffect(() => {
    const selectable = () => voiceFound(localVoice())
    window.speechSynthesis?.addEventListener('voiceschanged', selectable)
    return () => {
      window.speechSynthesis?.removeEventListener('voiceschanged', selectable)
      if (spoken.current) window.speechSynthesis?.cancel()
    }
  }, [])
  function listen() {
    if (!voice || !sound) return
    if (spoken.current) {
      window.speechSynthesis.cancel()
      spoken.current = undefined
      status(false)
      return
    }
    const message = new SpeechSynthesisUtterance(place(site).detail)
    message.voice = voice
    message.lang = voice.lang
    message.rate = 0.96
    message.volume = 0.67
    spoken.current = message
    message.onend = () => {
      status(false)
      spoken.current = undefined
    }
    message.onerror = (e) => {
      if (e.error !== 'canceled' && e.error !== 'interrupted') warn(true)
      status(false)
      spoken.current = undefined
    }
    status(true)
    window.speechSynthesis.speak(message)
  }
  const [dial, set] = useState(947)
  const target = 889 + ((seed + places.findIndex((p) => p.id === site) * 71) % 183)
  const diff = Math.abs(dial - target)
  const locked = diff <= 2
  const wave = Array.from({ length: 103 }, (_, i) => {
    const x = i * 4.5
    const y =
      44 +
      Math.sin(i * 0.47 + 1.2) * 17 +
      Math.cos(i * 0.985) * 9 +
      Math.sin((dial + i) * 9251.72) * Math.min(13, diff * 0.59)
    return (i ? 'L' : 'M') + x + ' ' + y
  }).join(' ')
  function change(n: number) {
    const v = Math.max(875, Math.min(1080, n))
    set(v)
    noise(Math.min(1, Math.abs(v - target) / 33))
  }
  return (
    <div className={'tuner' + (locked ? ' locked' : '')}>
      <p>调到信号稳定，就能收到{place(site).title}截下的留言。下一次行动可以增加信任。</p>
      <div className="tuner-body">
        <div className="tune-top">
          <b>
            {(dial / 10).toFixed(1)} <small>MHz</small>
          </b>
          <span>{locked ? '信号稳定' : diff < 10 ? '非常接近' : diff < 35 ? '听见人声' : '背景杂音'}</span>
        </div>
        <svg viewBox="0 0 460 88" aria-hidden="true">
          <path d={wave} stroke="currentColor" strokeWidth="1.85" fill="none" />
        </svg>
        <div className="dial">
          <button className="bare" aria-label="降低频率" onClick={() => change(dial - 1)}>
            <Icon name="minus" />
          </button>
          <input
            type="range"
            min="875"
            max="1080"
            value={dial}
            aria-label="收音频率"
            aria-valuetext={(dial / 10).toFixed(1) + ' 兆赫'}
            onChange={(e) => change(+e.target.value)}
          />
          <button className="bare" aria-label="提高频率" onClick={() => change(dial + 1)}>
            <Icon name="plus" />
          </button>
        </div>
      </div>
      <div className="signal-hint" role="status">
        {locked ? place(site).detail : target > dial ? '嘶……再往右一点 →' : '← 再往左一点……'}
      </div>
      {locked && voice && sound && !unavailable && (
        <button className="link voice" onClick={listen}>
          <Icon name={speaking ? 'mute' : 'sound'} size={16} />
          {speaking ? '停止朗读' : '朗读留言'}
        </button>
      )}
      <button className="primary" disabled={!locked} onClick={done}>
        保留录音 <Icon name="signal" />
      </button>
    </div>
  )
}
