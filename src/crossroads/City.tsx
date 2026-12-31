import { useLayoutEffect, useRef, useState } from 'react'
import type { district } from './world/lens.ts'
import type { Life } from './life.ts'
import { through, moment } from './life.ts'
import { places, place } from './setting.ts'
import type { Site } from './setting.ts'
import { Icon } from './marks.tsx'
import type { IconName } from './marks.tsx'
import type { Foley } from './sound.ts'
import { walkStage, defaultState } from './world/walkStage.ts'
import { streetLight } from './world/walkMath.ts'
import { readTrips, tripLimit, writeTrip } from './cityDraft.ts'
import './city.css'

type CityProps = {
  world: ReturnType<typeof district>
  life: Life | null
  look?: number
  draftID?: string
  reduced: boolean
  busy: boolean
  onGo: (site: Site, extra?: string) => void
  onBack: () => void
  onPerson: (id: string) => void
  sound: Foley
}
const icon: Record<Site, IconName> = {
  home: 'home',
  school: 'book',
  clinic: 'plus',
  civic: 'flag',
  mesa: 'compass',
  motel: 'motel',
  station: 'gas',
  radio: 'signal',
  yard: 'van',
  wash: 'drop',
  diner: 'mug',
}
const stops: Site[] = [
  'home',
  'school',
  'motel',
  'yard',
  'mesa',
  'radio',
  'diner',
  'station',
  'wash',
  'civic',
  'clinic',
]

function ListGlyph() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M3 5H4M3 12H4M3 19H4M8 5H21M8 12H21M8 19H21" />
    </svg>
  )
}

function CameraGlyph() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M7.5 12h9M12 7.5v9" />
    </svg>
  )
}

export default function City(props: CityProps) {
  // Reopen the right notebook even when the app reuses the screen instance.
  return <Street key={props.draftID ?? 'tour'} {...props} />
}

function Street(props: CityProps) {
  const { world, life, look, busy, onBack, onPerson, sound, reduced,draftID } = props
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<ReturnType<typeof walkStage> | null>(null)
  const [focus, setFocus] = useState(defaultState)
  const [indexOpen, setIndexOpen] = useState(false)
  const [missing, setMissing] = useState(false)
  const [notes, setNotes] = useState(()=>readTrips(draftID))
  const [unsaved,setUnsaved]=useState<Partial<Record<Site,boolean>>>({})
  const [composeAt, writeAt] = useState<Site>()
  const noteField = useRef<HTMLTextAreaElement>(null)
  const current = life ? through(life) : null
  const start = current?.self.at ?? 'diner'
  const live = useRef({ ...props, indexOpen, composeAt, notes, start })
  const nativeDialog = useRef<HTMLDialogElement>(null)
  const { day, clock } = life ? moment(life) : { day: '', clock: '' }
  const { table, left, selected, near, hud, changed } = focus
  const active = selected ?? (!table ? near : undefined)
  const canEnter = life && !life.ended
  const composing = active !== undefined && active !== start && active === composeAt && canEnter
  const leftToWrite = active ? tripLimit(active) - (notes[active]?.trim().length ?? 0) : 0
  const tooLong = !!composing && leftToWrite < 0
  function note(site:Site,text:string) {
    const ok=writeTrip(draftID,site,text)
    setNotes(prev=>({...prev,[site]:text}))
    setUnsaved(prev=>({...prev,[site]:!ok&&text.length>0}))
  }
  const dark = streetLight(life?.minute ?? 1000).dark > 0.51
  function tone() {
    sound.click()
  }
  function showList() {
    tone()
    stage.current?.release()
    setIndexOpen(true)
  }
  function hideList() {
    setIndexOpen(false)
  }
  function choose(id: Site) {
    setIndexOpen(false)
    stage.current?.focus(id)
  }
  useLayoutEffect(() => {
    live.current = { ...props, indexOpen, composeAt, notes, start }
    stage.current?.invalidate()
  }, [props, indexOpen, composeAt, notes, start])
  useLayoutEffect(() => {
    if (composing) noteField.current?.focus()
  }, [composing, active])
  useLayoutEffect(() => {
    if (focus.near) sound.scene(focus.near, life?.minute ?? 992)
  }, [focus.near, life, sound])
  useLayoutEffect(
    () => () => {
      const current = live.current.life
      sound.scene(current ? through(current).self.at : 'motel', current?.minute ?? 1096)
    },
    [sound],
  )
  useLayoutEffect(() => {
    const pane = nativeDialog.current
    if (!pane) return
    if (indexOpen && !pane.open) pane.showModal()
    if (!indexOpen && pane.open) pane.close()
  }, [indexOpen])
  useLayoutEffect(() => {
    if (!host.current) return
    let lastSelection:Site|undefined
    const controller = walkStage(
      world,
      host.current,
      life,
      {
        changed: (next)=>{
          setFocus(next)
          if(next.selected===lastSelection)return
          lastSelection=next.selected
          // Only open a saved note on deliberate selection. Walking past a
          // building must never focus an input and steal movement keys.
          const at=next.selected
          writeAt(at&&at!==live.current.start&&live.current.notes[at]?.trim()?at:undefined)
        },
        click: () => live.current.sound.click(),
        step: (a) => live.current.sound.step(a),
        person: (id) => live.current.onPerson(id),
        go: (id) => {
          const draft = live.current
          const extra=draft.composeAt===id?draft.notes[id]?.trim():undefined
          if(extra && extra.length>tripLimit(id)){
            noteField.current?.focus()
            return
          }
          draft.onGo(id,extra||undefined)
        },
        back: () => live.current.onBack(),
        alert: () => setMissing(true),
        reduced: () => live.current.reduced,
        paused: () => live.current.busy || live.current.indexOpen,
        openList: () => {
          stage.current?.release()
          setIndexOpen(true)
        },
      },
      look,
    )
    stage.current = controller
    return () => {
      stage.current = null
      controller.dispose()
    }
  }, [world, life, look])
  const zoom = (n: number) => {
    tone()
    stage.current?.magnify(n)
  }
  const toggle = (isMap: boolean) => {
    tone()
    stage.current?.table(isMap)
  }
  const center = () => {
    tone()
    stage.current?.reset()
  }
  const turn = (d: number) => {
    tone()
    stage.current?.rotate(d)
  }
  const cancel = () => {
    tone()
    stage.current?.clear()
  }
  const accept = () => {
    if (!busy&&!tooLong) {
      tone()
      stage.current?.confirm()
    }
  }
  const compose = () => {
    tone()
    stage.current?.release()
    writeAt(composing ? undefined : active)
  }
  const photo = () => {
    tone()
    stage.current?.hud()
  }

  return (
    <div
      ref={host}
      className="bd-city"
      aria-label="阿尔伯克基街区"
      role="region"
      data-table={table}
      data-dark={dark}
      data-hud={hud}
      data-reduced={reduced}
      data-writing={!!composing}
      data-active={active ?? ''}
      data-near={near ?? ''}
    >
      <div
        tabIndex={0}
        className="bd-city-floor"
        aria-label="漫游街区。点击地面步行，拖动旋转，滚动缩放。也可以按方向键行走，按 M 查看全城，按 L 挑选地点。"
      />
      <div className="bd-city-overlay" hidden={!hud}>
        <div className="bd-city-pins" aria-label="街区地标">
          <svg className="bd-city-guides" width="100%" height="100%" aria-hidden="true">
            {places.map((p) => (
              <g data-guide={p.id} key={p.id}>
                <path />
                <path />
                <circle r="3.5" />
              </g>
            ))}
          </svg>
          {places.map((p) => (
            <button
              type="button"
              key={p.id}
              data-site={p.id}
              title={life?.street?.find(t=>t.site===p.id)?.note || p.title}
              data-event={life?.street?.some(t=>t.site===p.id)||undefined}
              disabled={busy}
              data-here={p.id === start && !!life}
              data-selected={p.id === selected}
              className="bd-city-pin"
              aria-label={'走到' + p.title}
              onClick={() => choose(p.id)}
            >
              <span className="bd-city-token">
                <Icon name={icon[p.id]} size={15} />
              </span>
              <span className="bd-city-label">{p.title}</span>
              {p.id === start && life && <span className="bd-city-here">现在</span>}
            </button>
          ))}
          <div className="bd-city-you" aria-hidden>
            你
          </div>
          {current?.near.map((p) => (
            <button
              type="button"
              key={p.id}
              className="bd-city-name"
              data-who={p.id}
              disabled={busy}
              onClick={() => onPerson(p.id)}
              aria-label={'查看' + p.name}
            >
              <span>{p.name}</span>
              <Icon name="next" size={12} />
            </button>
          ))}
        </div>
        <header className="bd-city-header">
          <button
            type="button"
            className="bd-city-back"
            onClick={() => {
              tone()
              onBack()
            }}
            title="返回（Esc）"
            aria-label="返回"
          >
            <Icon name="back" size={19} />
            <span>{life ? '回到现场' : '返回'}</span>
          </button>
          <div className="bd-city-city">
            <div className="bd-city-mast">阿尔伯克基</div>
            <div className="bd-city-date">
              {life ? day.replaceAll('-', ' · ') + '   /   ' + clock : 'NEW MEXICO'}
            </div>
          </div>
          <div className="bd-city-switch" role="group" aria-label="地图视野">
            <button type="button" aria-pressed={table} title="俯瞰全城（M）" onClick={() => toggle(true)}>
              <Icon name="map" size={16} />
              全城
            </button>
            <button type="button" aria-pressed={!table} title="沿街步行（M）" onClick={() => toggle(false)}>
              <Icon name="walk" size={16} />
              步行
            </button>
          </div>
          <button
            type="button"
            className="bd-city-index"
            aria-label="地点一览"
            title="地点一览（L）"
            onClick={showList}
          >
            <ListGlyph />
            <span>地点一览</span>
          </button>
        </header>
        <nav className="bd-city-controls" aria-label="地图操作">
          <button type="button" title="视野归位（C）" aria-label="视野归位" onClick={center}>
            <span className="bd-city-needle">
              <i />
              <b />
            </span>
          </button>
          <span className="bd-city-separator" />
          <button type="button" aria-label="放大" title="放大（+）" onClick={() => zoom(0.78)}>
            <Icon name="plus" size={18} />
          </button>
          <button type="button" aria-label="缩小" title="缩小（-）" onClick={() => zoom(1 / 0.78)}>
            <Icon name="minus" size={18} />
          </button>
          <span className="bd-city-separator bd-city-hide-compact" />
          <button
            type="button"
            className="bd-city-hide-compact"
            aria-label="左转视野"
            title="左转（Q）"
            onClick={() => turn(1)}
          >
            <Icon name="rotate" size={16} />
          </button>
          <button
            type="button"
            className="bd-city-hide-compact"
            aria-label="右转视野"
            title="右转（R）"
            onClick={() => turn(-1)}
          >
            <Icon name="right" size={16} />
          </button>
          <span className="bd-city-separator" />
          <button type="button" aria-label="隐藏界面" title="隐藏界面（H）" onClick={photo}>
            <CameraGlyph />
          </button>
        </nav>
        {active ? (
          <div className="bd-city-foot" key={active} role="group" aria-label="选定地点">
            {composing && (
              <textarea
                ref={noteField}
                aria-label="抵达后要做的事"
                placeholder="到了那里，我要……"
                value={notes[active] ?? ''}
                rows={2}
                aria-invalid={tooLong}
                aria-describedby={tooLong?'bd-city-note-limit':undefined}
                disabled={busy}
                onChange={(e) => note(active,e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                    writeAt(undefined)
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    if (!e.repeat) accept()
                  }
                }}
              />
            )}
            {composing && leftToWrite <= 40 && <span id="bd-city-note-limit" className="bd-city-note-hint" role="status">
              {tooLong?'已超出 '+(-leftToWrite)+' 个字符，请缩短后再提交。':'还能写 '+leftToWrite+' 个字符'}
            </span>}
            {unsaved[active] && <span className="bd-city-note-hint" role="alert">草稿无法保存在本机。离开前请保留副本。</span>}
            {life?.street?.filter(t=>t.site===active).map(t=><div className="bd-city-report" key={t.effect}><Icon name="tower" size={15}/>{t.note}</div>)}
            <div className="bd-city-footrow">
              <span className="bd-city-stopicon">
                <Icon name={icon[active]} size={20} />
              </span>
              <div className="bd-city-stop">
                <strong>{place(active).title}</strong>
                <small>{left > 0 ? '还有 ' + left + ' 米' : place(active).sign}</small>
              </div>
              {canEnter && active !== start && (
                <button
                  type="button"
                  className="bd-city-compose"
                  disabled={busy}
                  onClick={compose}
                  aria-expanded={!!composing}
                  title={composing ? '只前往这里，不附加行动' : '写下抵达后的行动'}
                  aria-label={composing ? '收起行动' : '写下抵达后的行动'}
                >
                  <Icon name={composing ? 'down' : 'write'} size={15} />
                  <span>{composing ? '收起' : notes[active]?.trim() ? '草稿' : '写行动'}</span>
                </button>
              )}
              {canEnter ? (
                <button
                  type="button"
                  className="bd-city-go"
                  disabled={busy||tooLong}
                  onClick={accept}
                  title="前往选定地点（E）"
                >
                  {active === start ? '回到现场' : composing && notes[active]?.trim() ? '去做' : '前往这里'}
                  <Icon name="arrow" size={17} />
                </button>
              ) : (
                <button type="button" className="bd-city-go" onClick={() => toggle(!table)}>
                  {table ? '跟随步行' : '俯瞰全城'}
                  <Icon name={table ? 'walk' : 'map'} size={17} />
                </button>
              )}
              {selected && (
                <button
                  type="button"
                  className="bd-city-cancel"
                  disabled={busy}
                  title={left ? '停止步行' : '取消选择'}
                  aria-label={left ? '停止步行' : '取消选择'}
                  onClick={cancel}
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bd-city-guide">
            <span>
              {canEnter
                ? '先逛逛，点「前往这里」才会推进时间。'
                : changed
                  ? '点地面行走，拖动旋转。'
                  : '点一处地标，走过去看看。'}
            </span>
            <span className="bd-city-keys">
              <kbd>WASD</kbd> 移动 <kbd>Shift</kbd> 跑 <kbd>M</kbd> 地图
            </span>
          </div>
        )}
        {missing && (
          <div className="bd-city-error" role="alert">
            人物未能载入。仍可选地点继续。
          </div>
        )}
      </div>
      {!hud && (
        <button
          type="button"
          className="bd-city-restore"
          aria-label="显示界面"
          title="显示界面（H）"
          onClick={photo}
        >
          <CameraGlyph />
        </button>
      )}
      <dialog
        ref={nativeDialog}
        className="bd-city-sheet"
        aria-labelledby="bd-city-index-title"
        onCancel={hideList}
        onClick={(e) => {
          if (e.target === e.currentTarget) hideList()
        }}
      >
        <div className="bd-city-directory">
          <div className="bd-city-title">
            <h2 id="bd-city-index-title">地点一览</h2>
            <button type="button" aria-label="关闭地点一览" onClick={hideList}>
              <Icon name="x" size={19} />
            </button>
          </div>
          <div className="bd-city-stops">
            {stops.map((id) => (
              <button type="button" key={id} disabled={busy} onClick={() => choose(id)} data-stop={id}>
                <Icon name={icon[id]} size={17} />
                <span>{place(id).title}</span>
                {id === start && life ? <em>现在</em> : <small>{life?.street?.some(t=>t.site===id)?'有新动静':place(id).sign}</small>}
                <Icon name="next" size={15} />
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  )
}
