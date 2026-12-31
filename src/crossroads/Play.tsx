import { useState } from 'react'
import { clock, details, place, places } from './setting.ts'
import type { Site } from './setting.ts'
import { activeFind } from './world/clue.ts'
import { chapter, estimate, legal, now, price, reading, nextDue } from './story.ts'
import type { Command, State } from './story.ts'
import { Icon, Seal } from './marks.tsx'
import type { IconName } from './marks.tsx'
import type { Phase, World } from './world/explore.ts'

const siteIcons: Record<Site, IconName> = {
  motel: 'motel',
  yard: 'van',
  wash: 'drop',
  radio: 'tower',
  diner: 'mug',
  station: 'gas',
}
export type Sheet = 'settings' | 'log' | 'archive' | 'help' | 'tune' | 'found' | 'act'
export type Common = { state: State; open: (sheet: Sheet) => void; go: (site: Site) => void }
export function Badge({ site }: { site: Site }) {
  return (
    <span className="badge">
      <Icon name={siteIcons[site]} size={18} />
      {place(site).title}
    </span>
  )
}
type HUDProps = Common & {
  phase: Phase
  near?: Site
  moving?: Site
  map: () => void
  enter: (site: Site) => void
  control: World['control']
  frozen: boolean
  fallback: boolean
  stay: () => void
  tracking: boolean
  range: number
  approach: () => void
  cancelTrack: () => void
}
export function HUD({
  state: s,
  phase,
  near,
  moving,
  map,
  enter,
  go,
  open,
  control,
  frozen,
  fallback,
  stay,
  tracking,
  range,
  approach,
  cancelTrack,
}: HUDProps) {
  const ep = chapter(s),
    onMap = phase === 'map'
  const lead = s.pledge?.site || s.scene.site
  const item = tracking ? activeFind(s) : undefined
  const atRisk = nextDue(s) <= 12 && s.asset === 'pending'
  return (
    <>
      <div className="top-status">
        <button
          className="timepanel"
          aria-label={'查看时间线，' + clock(s.left) + '，距日落 ' + s.left + ' 分钟'}
          onClick={() => open('log')}
        >
          <span className="sun-token">
            <Seal width={32} />
          </span>
          <span className="hudclock">
            {clock(s.left)}
            <small>距日落 {s.left} 分钟</small>
          </span>
          <span className="time-track" aria-hidden="true">
            <i style={{ width: (s.left / 50) * 100 + '%' }} />
          </span>
        </button>
        {!onMap && (
          <button className="goal" onClick={() => open('log')}>
            <span>
              {ep.title} <Icon name="next" size={14} />
            </span>
            <strong className={atRisk ? 'urgent' : ''}>{now(s)}</strong>
          </button>
        )}
      </div>
      {onMap && (
        <div className="map-top">
          <h2>街区地图</h2>
          <p>选择目的地，人物会自己走过去。</p>
        </div>
      )}
      <div className={'map-points' + (onMap ? ' full' : '') + (fallback ? ' fallback' : '')}>
        {!item &&
          places.map((p) => {
            const isLead = p.id === lead,
              mission = p.id === ep.site && s.asset === 'pending',
              here = p.id === near
            if (!onMap && !isLead && !here && !mission && !fallback) return null
            return (
              <button
                key={p.id}
                className={
                  'place-point' + (isLead ? ' gold' : '') + (here ? ' here' : '') + (mission ? ' mission' : '')
                }
                data-anchor={p.id}
                aria-label={
                  (here ? '查看' : '前往') + p.title + (here && onMap ? '当前' : '') + (isLead ? '，新线索' : '')
                }
                onClick={() => {
                  if (here) {
                    enter(p.id)
                  } else go(p.id)
                }}
              >
                <span className="edge-arrow">
                  <Icon name="arrow" size={17} />
                </span>
                <Icon name={siteIcons[p.id]} size={16} />
                <strong>{p.title}</strong>
                {isLead && <i aria-hidden="true" />}
                {here && onMap && <small>当前</small>}
              </button>
            )
          })}
        {item && (
          <button className="place-point find-point" data-anchor="clue" onClick={approach}>
            <Icon name="aim" size={16} />
            {range < 0 ? '线索' : range < 1.5 ? '检查' : '线索 · ' + Math.ceil(range) + ' 米'}{' '}
            <span className="edge-arrow">
              <Icon name="arrow" size={17} />
            </span>
          </button>
        )}
        {onMap && !near && !fallback && (
          <span className="pos" data-anchor="you">
            你
          </span>
        )}
        {!onMap && !fallback && <span className="player-pin" data-anchor="pin" />}
      </div>
      {onMap ? (
        <div className="map-bottom">
          <div className="map-index">
            {places.map((p) => (
              <button key={p.id} onClick={() => go(p.id)} className={p.id === lead ? 'destination' : ''}>
                <Icon name={siteIcons[p.id]} size={15} />
                {p.title}
                {p.id === near && <span>当前</span>}
              </button>
            ))}
          </div>
          <button className="dark-btn" onClick={map}>
            <Icon name="back" size={17} />
            返回街头 <kbd>M</kbd>
          </button>
        </div>
      ) : (
        <>
          <div className="side-controls">
            <button title="放大" aria-label="放大" onClick={() => control('plus')}>
              <Icon name="plus" size={17} />
            </button>
            <button title="缩小" aria-label="缩小" onClick={() => control('minus')}>
              <Icon name="minus" size={17} />
            </button>
            <button title="重置镜头" aria-label="重置镜头" onClick={() => control('reset')}>
              <Icon name="compass" size={19} />
            </button>
            <button title="向左旋转 Q" aria-label="向左旋转" onClick={() => control('left')}>
              <Icon name="rotate" size={16} />
            </button>
            <button title="向右旋转 R" aria-label="向右旋转" onClick={() => control('right')}>
              <Icon name="right" size={16} />
            </button>
          </div>
          {item ? (
            <div className="hunt">
              <span>
                <Icon name="aim" size={17} />
                搜寻 · {place(item.site).title}
              </span>
              <h3>{item.title}</h3>
              <p>走向发光的物件，靠近后检查。搜寻不会推进剧情时间。</p>
              <div>
                <button className="bare" onClick={cancelTrack}>
                  返回
                </button>
                <button className="search-go" onClick={approach}>
                  {range >= 0 && range < 1.5 ? '查看物证' : '走近物证'} <kbd>E</kbd>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="lower-left">
                <button className={'lead ' + (s.pledge ? 'pledge' : '')} onClick={() => go(lead)}>
                  <span>
                    {s.pledge ? '待兑现的承诺' : '下一条线索'}
                    <b>{place(lead).title}</b>
                    <Icon name="arrow" size={16} />
                  </span>
                  <strong>{s.pledge ? s.pledge.label : s.scene.headline}</strong>
                  <small>{reading(s)}</small>
                </button>
                <div className="keyboard-hints">
                  <kbd>WASD</kbd> 移动 <kbd>⇧</kbd> 奔跑 <kbd>E</kbd> 互动 <kbd>M</kbd> 地图
                </div>
              </div>
              {moving ? (
                <button className="action-prompt" onClick={stay}>
                  <Icon name="walk" size={18} /> 正前往{place(moving).title} <span>停下</span>
                </button>
              ) : near && !frozen ? (
                <button className="action-prompt" onClick={() => enter(near)}>
                  <kbd>E</kbd> 查看{place(near).title}
                  <Icon name="next" size={17} />
                </button>
              ) : (
                <button className="action-prompt" onClick={map}>
                  <Icon name="map" size={19} />
                  选择去处
                </button>
              )}
              <div className="status-bottom">
                <button className="dark-btn field-write" onClick={() => open('act')}>
                  <Icon name="write" size={17} /> 自由行动
                </button>
                <button className="dark-btn compact-bag" onClick={() => open('log')}>
                  <Icon name="bag" size={17} /> 旁证 {s.evidence.length}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}

export function Scene({
  state: s,
  site,
  close,
  command,
  go,
  open,
  signal,
  pending,
  text,
  setText,
  served,
  track,
}: Common & {
  site: Site
  close: () => void
  command: (a: Command) => void
  signal: boolean
  pending: boolean
  text: string
  setText: (s: string) => void
  served: string
  track: () => void
}) {
  const [expanded, toggle] = useState(false)
  const [full, stretch] = useState(false)
  const [error, setError] = useState('')
  const ep = chapter(s),
    p = place(site),
    previous = s.history.at(-1)
  const sceneHere = s.scene.site === site
  const react = !!previous && site === s.site
  const known = sceneHere || react
  const arrival = sceneHere && !react && s.site !== site && !!s.scene.arrival
  const find = activeFind(s)
  const suggestions = legal(s, site)
  const focusedAction = signal && !s.signals.includes(site)
  const submit = (c: Command) => {
    if (!pending) command({ ...c, signal: focusedAction })
  }
  return (
    <section className={'scene paper-sheet' + (full ? ' expanded' : '')} aria-label="现场">
      <div className="scene-nav">
        <Badge site={site} />
        <button className="bare more-space" aria-expanded={full} onClick={() => stretch(!full)}>
          {full ? '收起' : '展开'} <Icon name="down" size={14} />
        </button>
        <button aria-label="走回街头" className="bare close" onClick={close}>
          <Icon name="x" />
        </button>
      </div>
      <div className="scene-content">
        <div className="scene-slug">
          <span>{known ? '第 ' + (s.turn + 1) + ' 幕' : ep.clock}</span>
          {known && <small title={served}>{s.source === 'llm' ? '喜鹊续写' : '本地推演'}</small>}
        </div>
        <h2>
          {arrival
            ? (s.scene.find?.site === site ? s.scene.find.title : '') || s.scene.headline
            : known
              ? s.scene.headline
              : p.clue}
        </h2>
        <div className="spoken">
          <strong>{arrival ? s.scene.contact || p.owner : known ? s.scene.actor : p.owner}</strong>
          <q>{(arrival ? s.scene.arrival! : known ? s.scene.line : p.detail).replace(/^[“「]|[”」]$/g, '')}</q>
        </div>
        <p className="narrative">
          {arrival
            ? s.scene.fact
              ? '上一处线索 · ' + s.scene.fact
              : details[site]
            : known
              ? s.scene.story
              : details[site]}
        </p>
        {react && (
          <div className="result" role="status">
            <Icon name="check" size={16} />
            <span>
              {previous.outcome}
              {previous.news && <b>{previous.news}</b>}
            </span>
          </div>
        )}
        {s.pressure >= 4 && <div className="warning">你被盯上了。避险以外的动作多花三分钟。</div>}
        {find && (
          <button className="physical" onClick={track}>
            <Icon name="aim" size={18} />
            <span>搜寻{find.title}</span>
            <small>{find.site === site ? '在附近' : place(find.site).title}</small>
            <Icon name="next" size={14} />
          </button>
        )}
        {!sceneHere && (
          <button className="go-lead" onClick={() => go(s.scene.site)}>
            <Icon name="pin" size={17} />
            <span>跟进线索 · {place(s.scene.site).title}</span> <Icon name="arrow" size={18} />
          </button>
        )}
        <div className="actions-title">
          <span>你怎么做？</span>
          {s.signals.includes(site) ? (
            <small>录音已存</small>
          ) : focusedAction ? (
            <small>已锁定频率 · 信任 +1</small>
          ) : (
            <button className="bare tune-link" onClick={() => open('tune')}>
              <Icon name="signal" size={16} /> 调频取证
            </button>
          )}
        </div>
        <div className="actions-list">
          {(expanded ? suggestions : suggestions.slice(0, 3)).map((a, i) => (
            <button className="choice" key={a.kind + a.label} onClick={() => submit(a)} disabled={pending}>
              <span className="choice-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="choice-body">
                {a.label}
                <small>{estimate(s, a)}</small>
              </span>
              <span className="price">
                {price(s, a)} 分钟 <Icon name="next" size={14} />
              </span>
            </button>
          ))}
          {suggestions.length > 3 && (
            <button className="bare expand" onClick={() => toggle(!expanded)}>
              {expanded ? '收起' : '其他做法 · ' + (suggestions.length - 3)}{' '}
              <Icon name="down" size={14} style={{ transform: expanded ? 'rotate(180deg)' : '' }} />
            </button>
          )}
        </div>
      </div>
      <form
        className="free-action"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) {
            setError('先写下你要说的话或行动。')
            return
          }
          submit({ label: text.trim(), site, kind: 'free' })
        }}
      >
        <div>
          <textarea
            aria-label="自由行动"
            rows={2}
            placeholder="说一句话，或者做点别的……"
            value={text}
            maxLength={280}
            onChange={(e) => {
              setText(e.target.value)
              setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
          />
          <button className="send" type="submit" aria-label="执行自由行动" disabled={pending}>
            <Icon name="arrow" size={20} />
          </button>
        </div>
        <small className={error ? 'error' : ''}>
          {error || '自由行动 · ' + price(s, { kind: 'free', label: '', site }) + ' 分钟'}
        </small>
        <button type="button" className="bare to-street" onClick={close}>
          <Icon name="walk" size={14} /> 去街上走走
        </button>
      </form>
    </section>
  )
}
export function Ending({
  state: s,
  open,
  home,
  again,
  continueCase,
}: Pick<Common, 'state' | 'open'> & { home: () => void; again: () => void; continueCase?: () => void }) {
  const ep = chapter(s),
    ending = s.ending!
  const [later, read] = useState(false)
  if (!later)
    return (
      <div className="final-shot">
        <div className="end-caption">
          <div className="final-kicker">
            <span /> {place(s.site).title} · 18:10
          </div>
          <h1>{ending.title}</h1>
          <p>
            <b>{s.scene.actor}</b> · {(s.scene.line || '').replace(/^[“「]|[”」]$/g, '')}
          </p>
          <p>{s.scene.story}</p>
          <button className="primary" onClick={() => read(true)}>
            查看尾声 <Icon name="arrow" size={19} />
          </button>
        </div>
      </div>
    )
  return (
    <div className="ending-mask">
      <article className="ending paper-sheet">
        <div className="endhead">
          <span>ABQ / 18:10</span>
          <Seal width={51} />
          <span>第 {s.turn} 次行动</span>
        </div>
        <div className="edition">
          <span /> 日落以后
        </div>
        <h1>{ending.title}</h1>
        <p className="last-word">{ending.after}</p>
        <div className="contrast">
          <div>
            <span>{s.volume ? '如果你不插手' : '原来的故事'}</span>
            <p>{ep.original}</p>
          </div>
          <div>
            <span>你留下的结局</span>
            <p>{ending.body}</p>
          </div>
        </div>
        {s.goal && (
          <p className="goal-outcome">
            <Icon name="star" size={15} /> {s.goal}
          </p>
        )}
        <div className="end-mark">
          {s.identity.job} · {s.evidence.length} 份旁证 {s.paid > 0 && '· 履约 ' + s.paid + ' 次'}
        </div>
        <button className="primary" onClick={() => open('log')}>
          <Icon name="route" />
          回到分岔点
        </button>
        {continueCase && (
          <button className="outline continue-case" onClick={continueCase}>
            <Icon name="star" size={16} /> 沿这个结局续写下一章
          </button>
        )}
        <div className="end-actions">
          <button className="bare" onClick={() => read(false)}>
            回到现场
          </button>
          <button className="bare" onClick={home}>
            回主菜单
          </button>
          <button className="bare" onClick={again}>
            换个身份再来 <Icon name="arrow" size={15} />
          </button>
        </div>
      </article>
    </div>
  )
}
