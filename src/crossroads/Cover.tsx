import { useEffect, useState } from 'react'
import { episode, episodes, roles, talents, clock, palette } from './setting.ts'
import type { Era, Identity, Talent } from './setting.ts'
import { Icon, Seal } from './marks.tsx'
import { chapter, now, recall } from './story.ts'
import type { Saved } from './saves.ts'

export function Cover({
  ready,
  start,
  resume,
  newest,
  archive,
  control,
}: {
  ready: boolean
  start: () => void
  resume: (s: Saved) => void
  newest?: Saved
  archive: () => void
  control: (a: 'left' | 'right' | 'reset') => void
}) {
  const s = newest && recall(newest.book)
  return (
    <>
      <section className="cover-copy" aria-label="主菜单">
        <div className="edition">
          <span />
          《绝命毒师》平行故事
        </div>
        <h1>日落之前</h1>
        <div className="subtitle-en">BEFORE DARK</div>
        <p className="standfirst">
          {s && !s.ending ? (
            <>
              {chapter(s).title}
              <br />
              {now(s)}
            </>
          ) : (
            <>
              再过三十分钟，房车就会被压成废铁。
              <br />
              你想留下证据，还是送走证人？
            </>
          )}
        </p>
        <div className="cover-actions">
          {s && newest && !s.ending ? (
            <>
              <button className="primary start" onClick={() => resume(newest)}>
                继续游戏 <Icon name="arrow" />
              </button>
              <div className="resume-line">
                {s.identity.job} · {clock(s.left)}
              </div>
              <button className="link" onClick={start}>
                新故事 <Icon name="plus" size={16} />
              </button>
            </>
          ) : (
            <button className="primary start" onClick={start}>
              进入街区 <Icon name="arrow" />
            </button>
          )}
          {newest && (
            <button className="link" onClick={archive}>
              我的时间线 <Icon name="route" size={16} />
            </button>
          )}
        </div>
      </section>
      <div className="pan-help" aria-label="镜头">
        <button className="bare" title="向左旋转" aria-label="向左旋转" onClick={() => control('left')}>
          <Icon name="prev" size={16} />
        </button>
        <button className="bare spin-label" onClick={() => control('reset')}>
          {ready ? '拖动街区旋转视角' : '正在搭建街区'}
        </button>
        <button className="bare" title="向右旋转" aria-label="向右旋转" onClick={() => control('right')}>
          <Icon name="next" size={16} />
        </button>
      </div>
      <div className="coords">
        <span>35°05′ N 106°39′ W</span>
        <i /> NEW MEXICO
      </div>
    </>
  )
}

type SetupProps = {
  preview: (era: Era, who: Identity) => void
  onStart: (era: Era, who: Identity) => void
  busy: boolean
  back: () => void
  connected: boolean
  initial?: Identity
  era?: Era
}
export function Create({ onStart, preview, back, busy, connected, initial, era }: SetupProps) {
  const [id, select] = useState<Era>(era || episodes[0].id)
  const [who, setWho] = useState<Identity>(initial || roles[0])
  const [custom, setCustom] = useState(!!initial && !roles.some((x) => x.job === initial.job))
  const [error, setError] = useState('')
  const story = episode(id)
  useEffect(() => {
    preview(id, who)
  }, [preview, id, who])
  const [draft, remember] = useState<Identity>(custom ? who : { job: '', aim: '', tint: 4, talent: 'people' })
  return (
    <>
      <form
        className="setup paper-sheet"
        onSubmit={(e) => {
          e.preventDefault()
          if (!who.job.trim()) {
            setError('写下你想扮演的人。')
            return
          }
          onStart(id, { ...who, job: who.job.trim(), aim: who.aim.trim() || '让今晚的故事走向另一个结局' })
        }}
      >
        <div className="setup-title">
          <button className="bare" type="button" aria-label="回到主菜单" onClick={back}>
            <Icon name="back" />
          </button>
          <span>从哪一刻开始改写？</span>
        </div>
        <fieldset disabled={busy}>
          <legend className="sr">选择故事</legend>
          <div className="episodes">
            {episodes.map((ep, i) => (
              <button key={ep.id} type="button" aria-pressed={ep.id === id} onClick={() => select(ep.id)}>
                <span>0{i + 1}</span>
                {ep.tag.split(' · ')[1]}
              </button>
            ))}
          </div>
          <div className="scenario">
            <div className="episode-label">
              {story.tag.split(' · ')[0]}
              <i /> {story.clock}
            </div>
            <h2>{story.title}</h2>
            <p>{story.hook}</p>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>你是谁？</legend>
          <div className="jobs">
            {roles.map((role, i) => (
              <button
                key={role.job}
                type="button"
                aria-pressed={!custom && role.job === who.job}
                onClick={() => {
                  setCustom(false)
                  setWho(role)
                  setError('')
                }}
              >
                <Icon name={(['van', 'tower', 'plus', 'file'] as const)[i]} size={17} />
                {role.job}
              </button>
            ))}
            <button
              type="button"
              className="custom"
              aria-pressed={custom}
              onClick={() => {
                setCustom(true)
                setWho(draft)
                setError('')
              }}
            >
              <Icon name="write" size={16} /> 自定
            </button>
          </div>
          {custom && (
            <label className="write-job">
              <span className="sr">自定义身份</span>
              <input
                aria-label="自定义身份"
                autoComplete="off"
                value={who.job}
                maxLength={64}
                placeholder="例如，给中学送牛奶的前拳击手"
                onChange={(e) => {
                  const v = { ...who, job: e.target.value }
                  setWho(v)
                  remember(v)
                  setError('')
                }}
              />
            </label>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <label className="aim-field">
            <span>你想改变什么？</span>
            <textarea
              rows={2}
              value={who.aim}
              maxLength={110}
              placeholder="可以是一个人、一个秘密，或一个结局"
              onChange={(e) => {
                const v = { ...who, aim: e.target.value }
                setWho(v)
                if (custom) remember(v)
              }}
            />
          </label>
          <div className="talent">
            <label>
              <span className="sr">专长</span>
              <select
                value={who.talent}
                onChange={(e) => {
                  const v = { ...who, talent: e.target.value as Talent }
                  setWho(v)
                  if (custom) remember(v)
                }}
              >
                {Object.entries(talents).map(([value, v]) => (
                  <option key={value} value={value}>
                    {v.name}
                  </option>
                ))}
              </select>
              <Icon name="down" size={13} />
            </label>
            <span>{talents[who.talent].effect}</span>
          </div>
        </fieldset>
        <div className="setup-cta">
          <button className="primary" disabled={busy}>
            {busy ? '正在进入现场' : '开始改写'} <Icon name="arrow" />
          </button>
          <small>
            {connected ? '每次决定调用一次喜鹊模型。漫游和搜寻不计次数。' : '本地推演 · 不向模型发送内容。'}
          </small>
        </div>
      </form>
      <div className="wardrobe" aria-label="角色外观">
        <span>
          {who.job || '自定义身份'}
          <small>更换外观</small>
        </span>
        <div>
          {palette.map((color, i) => {
            const label = ['琥珀黄', '深海蓝', '砖红', '松绿', '紫罗兰', '沙米色'][i]
            return (
              <button
                key={color}
                aria-pressed={i === who.tint}
                title={label}
                aria-label={'选用' + label}
                type="button"
                onClick={() => {
                  const v = { ...who, tint: i }
                  setWho(v)
                  if (custom) remember(v)
                }}
              >
                <i style={{ backgroundColor: color }} />
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

export function Mast() {
  return (
    <div className="mast">
      <Seal />
      <span>
        ABQ<small>ALBUQUERQUE</small>
      </span>
    </div>
  )
}
