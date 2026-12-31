import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Cover, Create, Mast } from './Cover.tsx'
import { Archive, Dialog, Help, Log, Settings, Tuner } from './Panels.tsx'
import { Ending, HUD, Scene } from './Play.tsx'
import type { Sheet } from './Play.tsx'
import { Icon } from './marks.tsx'
import { explore } from './world/explore.ts'
import type { Phase, World } from './world/explore.ts'
import { nearest } from './world/path.ts'
import { boot, discover, price, fork, localFrame, newBook, recall, settle } from './story.ts'
import type { Command, State } from './story.ts'
import { activeFind } from './world/clue.ts'
import { episode, place } from './setting.ts'
import type { Era, Identity, Site } from './setting.ts'
import { catalog, direct, hasGateway, pickModel } from './director.ts'
import type { Model } from './director.ts'
import { advanceSave, forget, key, listSaves, readPrefs, storeSave, writePrefs } from './saves.ts'
import type { Prefs, Saved } from './saves.ts'
import { Foley } from './sound.ts'

const titles: Record<Sheet, string> = {
  settings: '游戏设置',
  log: '随身手记',
  help: '怎么玩',
  archive: '我的时间线',
  tune: '收音机',
  found: '找到物证',
  act: '自由行动',
}
const names: Record<Phase, string> = {
  cover: '主菜单',
  create: '选择身份',
  street: '街头',
  scene: '现场',
  map: '街区地图',
  end: '日落以后',
}
type Attempt = { state: State; action: Command }
function supportsGl() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}
export default function Game() {
  const [store] = useState(listSaves)
  const [saves, setSaves] = useState(store.rows)
  const [saveError, saveWarning] = useState(store.error ? '有旧存档暂时无法读取，已原样保留。' : '')
  const [playing, load] = useState<Saved>()
  const [page, show] = useState<Phase>('cover')
  const [site, visit] = useState<Site>('yard')
  const [near, setNear] = useState<Site>()
  const [moving, walk] = useState<Site>()
  const [sheet, open] = useState<Sheet>()
  const [tracking, track] = useState(false)
  const [range, measure] = useState(-1)
  const [street, atStreet] = useState<Site>('yard')
  const [signals, hold] = useState<Site[]>([])
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    ...readPrefs(),
    ...(!hasGateway() ? { mode: 'local' as const } : {}),
  }))
  const [models, setModels] = useState<Model[]>([])
  const [connection, note] = useState(hasGateway() ? '正在读取列表' : '')
  const [served, showServed] = useState('')
  const [wait, pending] = useState<Attempt>()
  const [issue, fail] = useState<{ why: string; job: Attempt }>()
  const [draft, write] = useState('')
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(() => !supportsGl())
  const [epoch, setEpoch] = useState(0)
  const [foley] = useState(() => new Foley())
  const [preview, setPreview] = useState({ era: 'salvage' as Era, tint: 0 })
  const see = useCallback(
    (era: Era, who: Identity) =>
      setPreview((old) => (old.era === era && old.tint === who.tint ? old : { era, tint: who.tint })),
    [],
  )
  const [compact, size] = useState(() => innerWidth < 810)
  const host = useRef<HTMLDivElement>(null),
    world = useRef<World | null>(null)
  const turn = useRef<AbortController | null>(null),
    gettingModels = useRef<AbortController | null>(null)
  const focus = useRef<HTMLElement>(null)
  const current = playing ? recall(playing.book) : null
  const inPlay = page !== 'cover' && page !== 'create'
  const game = inPlay ? current : null
  const item = activeFind(game)
  const magpie = prefs.mode === 'llm'
  const modelLabel = models.find((m) => m.id === prefs.model)?.label
  const busy = !!wait
  const locked = !!sheet || busy || !!issue
  function change(p: Partial<Prefs>) {
    if (p.sound !== undefined) foley.set(p.sound)
    setPrefs((v) => ({ ...v, ...p }))
  }
  async function refresh() {
    if (!hasGateway()) return
    gettingModels.current?.abort()
    const c = new AbortController()
    gettingModels.current = c
    note('正在读取列表')
    try {
      const choices = await catalog(c.signal)
      if (c.signal.aborted) return
      setModels(choices)
      note('')
      setPrefs((v) => ({ ...v, model: pickModel(choices, v.model) }))
    } catch {
      if (c.signal.aborted) return
      note('喜鹊未连接')
      setModels([])
    }
  }
  useEffect(() => {
    if (hasGateway()) queueMicrotask(() => void refresh())
    return () => {
      gettingModels.current?.abort()
      turn.current?.abort()
      foley.dispose()
    }
  }, [foley])
  useEffect(() => {
    writePrefs(prefs)
    foley.configure(prefs.sound)
  }, [prefs, foley])
  useLayoutEffect(() => {
    const update = () => size(innerWidth < 810)
    window.addEventListener('resize', update)
    const el = host.current!
    let instance: World | undefined
    let obs: MutationObserver | undefined
    if (!fallback) {
      try {
        instance = explore(el, {
          near: setNear,
          arrive: (id) => {
            visit(id)
            show('scene')
            foley.click()
          },
          moving: walk,
          map: () => {
            track(false)
            world.current?.stopMoving()
            show((old) => (old === 'map' ? 'street' : 'map'))
          },
          distance: measure,
          found: () => open('found'),
          step: (v) => foley.step(v),
          camera: () => {
            show((old) => (old === 'cover' ? 'create' : old))
            foley.click()
          },
        })
        world.current = instance
        obs = new MutationObserver(() => {
          if (el.dataset.ready === 'true') setReady(true)
        })
        obs.observe(el, { attributes: true, attributeFilter: ['data-ready'] })
      } catch {
        queueMicrotask(() => setFallback(true))
      }
    }
    return () => {
      window.removeEventListener('resize', update)
      obs?.disconnect()
      instance?.dispose()
      world.current = null
    }
  }, [foley, fallback])
  useLayoutEffect(() => {
    world.current?.set({
      phase: page,
      state: game,
      focus: page === 'create' ? episode(preview.era).site : site,
      preview,
      run: playing?.id + '-' + epoch,
      paused: locked,
      reduced: prefs.reduced,
      busy,
      compact,
      tracking,
    })
    foley.mood(game ? (50 - game.left) / 50 : 0)
  }, [page, game, site, playing, epoch, locked, prefs.reduced, busy, compact, foley, tracking, preview])
  useEffect(() => {
    if (!locked) document.title = '日落之前 · ' + names[page]
    const visibility = () => foley.foreground(!document.hidden)
    const handle = (e: KeyboardEvent) => {
      if (sheet || busy || issue || e.defaultPrevented || e.isComposing) return
      if (e.key === 'Escape') {
        if (
          document.activeElement instanceof HTMLTextAreaElement ||
          document.activeElement instanceof HTMLInputElement
        ) {
          document.activeElement.blur()
          return
        }
        if (tracking) {
          world.current?.stopMoving()
          track(false)
          show('scene')
          return
        }
        if (page === 'scene' || page === 'map') show('street')
        else if (page === 'create') show('cover')
        else if (page === 'street' && moving) world.current?.stopMoving()
        else if (page !== 'end') open('settings')
      }
    }
    window.addEventListener('keydown', handle)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('keydown', handle)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [sheet, busy, issue, foley, page, moving, locked, tracking])
  useEffect(() => {
    focus.current?.focus({ preventScroll: true })
  }, [page])
  function save(row: Saved, continuing = false) {
    const ok = storeSave(row)
    if (!ok) saveWarning('本机空间不足。进度暂存于此窗口，请在「我的时间线」导出。')
    else if (continuing && playing && row.id !== playing.id)
      saveWarning('已从当前时刻开启新存档。完整旧时间线仍在「我的时间线」里。')
    else if (!store.error) saveWarning('')
    setSaves((xs) => [row, ...xs.filter((x) => x.id !== row.id)])
    load(row)
  }
  function resume(row: Saved, node?: string) {
    const state = { ...row, book: node ? fork(row.book, node) : row.book, at: Date.now() }
    const s = recall(state.book)
    open(undefined)
    track(false)
    hold([])
    fail(undefined)
    save(state)
    showServed(s.served || '')
    write('')
    setEpoch((n) => n + 1)
    visit(state.book.nodes.find((n) => n.id === state.book.cursor)?.discovery ? s.scene.site : s.site)
    show(s.ending ? 'end' : 'scene')
    foley.enter()
  }
  function home() {
    open(undefined)
    track(false)
    show('cover')
    load(undefined)
    hold([])
    write('')
    walk(undefined)
    fail(undefined)
    world.current?.stopMoving()
  }
  function enter(id: Site) {
    world.current?.stopMoving()
    track(false)
    visit(id)
    show('scene')
  }
  function go(id: Site) {
    open(undefined)
    track(false)
    if (fallback || id === world.current?.location()) {
      enter(id)
      return
    }
    show('street')
    requestAnimationFrame(() => world.current?.go(id))
  }
  function map() {
    world.current?.stopMoving()
    track(false)
    show(page === 'map' ? 'street' : 'map')
  }
  function field() {
    world.current?.stopMoving()
    const pt = world.current?.here()
    atStreet((pt && nearest(pt, 100)?.id) || current?.site || 'yard')
    open('act')
  }
  function investigate() {
    if (!item) return
    if (fallback) {
      open('found')
      return
    }
    world.current?.stopMoving()
    track(true)
    measure(-1)
    show('street')
    if (item.site !== world.current?.location()) requestAnimationFrame(() => world.current?.approach())
  }
  function collect() {
    if (!playing || !game || !item) return
    const result = discover(game)
    save(advanceSave(playing, result, item.title), true)
    open(undefined)
    track(false)
    enter(item.site)
    foley.radio()
  }
  function cancel() {
    const pending = turn.current
    if (!pending) return
    pending.abort()
    turn.current = null
  }
  async function send(job: Attempt, local = false) {
    if (turn.current) return
    const controller = new AbortController()
    turn.current = controller
    const { state: s, action: a } = job
    const remote = (magpie || job.action.kind === 'sequel') && !local
    fail(undefined)
    pending(job)
    open(undefined)
    if (a.kind === 'open') foley.enter()
    else foley.radio()
    try {
      if (remote && !models.length) throw Error('暂时连不上本机喜鹊。请在设置里刷新列表，或选本地推演。')
      const answer = remote
        ? await direct(s, a, prefs.model, controller.signal)
        : { frame: localFrame(s, a), served: '' }
      if (controller.signal.aborted || turn.current !== controller) return
      const result = { ...settle(s, a, answer.frame, remote ? 'llm' : 'local'), served: answer.served }
      if (a.kind === 'sequel') {
        setEpoch((n) => n + 1)
        hold([])
        write('')
      }
      if (a.kind === 'open') {
        save({ id: key(), book: newBook(result, key()), at: Date.now() })
        hold([])
      } else if (playing) {
        save(advanceSave(playing, result), true)
      }
      if (a.signal) hold((xs) => xs.filter((x) => x !== a.site))
      showServed(answer.served)
      visit(result.site)
      show(result.ending ? 'end' : 'scene')
      if (a.kind === 'free' && a.label === draft.trim()) write('')
      foley.radio()
    } catch (e) {
      if (!controller.signal.aborted) {
        const message =
          e instanceof Error && /[\u4e00-\u9fa5]/.test(e.message)
            ? e.message
            : '回信未能完整读出，请重试或换一个模型。'
        fail({ why: message, job })
      }
    } finally {
      if (turn.current === controller) {
        turn.current = null
        pending(undefined)
      }
    }
  }
  function start(era: Era, who: Identity) {
    const s = boot(era, who, crypto.getRandomValues(new Uint32Array(1))[0])
    void send({ state: s, action: { site: s.site, label: '以' + who.job + '的身份来到街区', kind: 'open' } })
  }
  function stopWait() {
    cancel()
    pending(undefined)
  }
  const status = magpie ? modelLabel || connection || '未连接' : '本地推演'
  const modal = sheet ? (
    <Dialog key={sheet} title={titles[sheet]} dismiss={() => open(undefined)} wide={sheet === 'log'}>
      {sheet === 'settings' && (
        <Settings
          models={models}
          prefs={prefs}
          onChange={change}
          reload={refresh}
          served={served}
          connection={connection}
          canHome={inPlay}
          home={home}
          quit={() => open(undefined)}
        />
      )}
      {sheet === 'help' && <Help />}
      {sheet === 'log' && playing && (
        <Log
          book={playing.book}
          recallAt={(id) => resume(playing, id)}
          go={go}
          openSaves={() => open('archive')}
        />
      )}
      {sheet === 'archive' && (
        <Archive
          rows={saves}
          resume={resume}
          onImport={(s) => resume(s)}
          remove={(id) => {
            if (!forget(id)) {
              saveWarning('未能删除，请检查设备存储。')
              return
            }
            setSaves((rows) => rows.filter((row) => row.id !== id))
            if (playing?.id === id) home()
          }}
        />
      )}
      {sheet === 'act' && game && (
        <form
          className="field-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.trim())
              void send({ state: game, action: { kind: 'free', label: draft.trim(), site: street, street: true } })
          }}
        >
          <div className="stamp">
            <Icon name="pin" size={16} />
            {place(street).title}附近
          </div>
          <h3>{game.identity.job}</h3>
          <p>{game.identity.aim}</p>
          <textarea
            aria-label="在街上采取行动"
            maxLength={280}
            rows={4}
            placeholder="你可以做任何尝试，说出计划、找人或改变目的地……"
            value={draft}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
          />
          <button className="primary" disabled={!draft.trim()}>
            执行 · {price(game, { kind: 'free', label: draft, site: street })} 分钟 <Icon name="arrow" size={19} />
          </button>
        </form>
      )}
      {sheet === 'found' && item && (
        <div className="found">
          <span className="stamp">
            {{ key: '钥匙', note: '手写记录', photo: '照片', tape: '录音带' }[item.kind]} · 现场物证
          </span>
          <h3>{item.title}</h3>
          <p>{item.meaning}</p>
          <small>收下后会记入旁证，影响接下来的剧情。</small>
          <button className="primary" onClick={collect}>
            收进手记 <Icon name="bag" size={17} />
          </button>
        </div>
      )}
      {sheet === 'tune' && current && (
        <Tuner
          sound={prefs.sound}
          site={site}
          seed={current.seed}
          done={() => {
            hold((xs) => [...xs, site])
            open(undefined)
            foley.radio()
          }}
          noise={(a) => foley.tune(a)}
        />
      )}
    </Dialog>
  ) : null
  const control: World['control'] = (a) => world.current?.control(a)
  return (
    <main
      className={
        'abq mode-' +
        page +
        (wait ? ' thinking' : '') +
        (prefs.reduced ? ' reduced' : '') +
        (fallback ? ' no-gl' : '')
      }
      ref={focus}
      tabIndex={-1}
      aria-label={names[page]}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) foley.click()
        else foley.start()
      }}
    >
      <div ref={host} className="world" />
      <div className="film" aria-hidden="true" />
      {fallback && <div className="gl-alert">当前设备没有启用 3D 渲染，可通过地图继续。</div>}
      {page === 'cover' && <Mast />}
      {page !== 'end' && (
        <nav className="top-nav" aria-label="游戏工具">
          {game && (
            <>
              <button
                className="navbtn"
                aria-label={page === 'map' ? '关闭地图' : '街区地图'}
                title="街区地图 (M)"
                onClick={map}
              >
                <Icon name={page === 'map' ? 'x' : 'map'} />
              </button>
              <button className="navbtn" aria-label="随身手记" title="随身手记" onClick={() => open('log')}>
                <Icon name="book" />
              </button>
            </>
          )}
          {!inPlay && (
            <button className="bare status" aria-label={'AI 设置 · ' + status} onClick={() => open('settings')}>
              <i className={magpie && modelLabel ? 'active' : ''} />
              <span>{status}</span>
            </button>
          )}
          {!game && (
            <button className="navbtn" aria-label="我的时间线" title="我的时间线" onClick={() => open('archive')}>
              <Icon name="save" size={19} />
            </button>
          )}
          <button className="navbtn helpbtn" title="怎么玩" aria-label="怎么玩" onClick={() => open('help')}>
            <Icon name="help" />
          </button>
          <button
            className="navbtn soundbtn"
            title={prefs.sound ? '静音' : '打开声音'}
            aria-label={prefs.sound ? '静音' : '打开声音'}
            onClick={() => change({ sound: !prefs.sound })}
          >
            <Icon name={prefs.sound ? 'sound' : 'mute'} />
          </button>
          <button className="navbtn" title="游戏设置" aria-label="游戏设置" onClick={() => open('settings')}>
            <Icon name="gear" />
          </button>
        </nav>
      )}
      {page === 'cover' && (
        <Cover
          ready={ready || fallback}
          start={() => show('create')}
          newest={saves[0]}
          resume={resume}
          archive={() => open('archive')}
          control={control}
        />
      )}
      {page === 'create' && (
        <Create preview={see} back={home} busy={busy} connected={magpie} onStart={start} era={current?.era} />
      )}
      {game && page !== 'end' && (
        <HUD
          state={game}
          near={near}
          moving={moving}
          phase={page}
          map={map}
          enter={enter}
          go={go}
          open={(k) => (k === 'act' ? field() : open(k))}
          control={control}
          frozen={locked}
          fallback={fallback}
          range={range}
          tracking={tracking}
          cancelTrack={() => enter(site)}
          approach={() => world.current?.approach()}
          stay={() => world.current?.stopMoving()}
        />
      )}
      {game && page === 'scene' && (
        <Scene
          key={site + game.turn + epoch}
          state={game}
          site={site}
          close={() => show('street')}
          open={open}
          command={(action) => void send({ state: game, action })}
          signal={signals.includes(site)}
          go={go}
          pending={busy}
          text={draft}
          setText={write}
          served={game.served || served}
          track={investigate}
        />
      )}
      {game?.ending && page === 'end' && (
        <Ending
          key={epoch}
          state={game}
          open={open}
          home={home}
          again={() => show('create')}
          continueCase={
            magpie
              ? () =>
                  void send({
                    state: game,
                    action: { kind: 'sequel', label: '从这条时间线继续下一章', site: game.site },
                  })
              : undefined
          }
        />
      )}
      {saveError && (
        <div role="alert" className="save-warning">
          {saveError}
          <button className="bare close" aria-label="关闭提示" onClick={() => saveWarning('')}>
            <Icon name="x" size={15} />
          </button>
        </div>
      )}
      {modal}
      {wait && (
        <Dialog title={wait.action.kind === 'open' ? '正在接入现场' : '等待下一幕'} dismiss={stopWait} floating>
          <div className="waiting" aria-live="polite">
            <div className="wave" aria-hidden="true">
              {Array.from({ length: 28 }, (_, i) => (
                <i key={i} style={{ animationDelay: -i * 0.157 + 's' }} />
              ))}
            </div>
            <div>
              <small>
                {place(wait.action.site).title} · {status}
              </small>
              <p>{wait.action.label}</p>
            </div>
            <button className="bare" onClick={stopWait}>
              取消
            </button>
          </div>
        </Dialog>
      )}
      {issue && !sheet && (
        <Dialog title="时间停在原处" dismiss={() => fail(undefined)}>
          <div className="retry">
            <p role="alert">{issue.why}</p>
            <small>没有扣除剧情时间，之前的进度还在。重试会再次调用模型。</small>
            <button className="primary" onClick={() => void send(issue.job)}>
              重新推演 <Icon name="rotate" size={18} />
            </button>
            <div>
              <button className="link" onClick={() => open('settings')}>
                更换模型
              </button>
              {issue.job.action.kind !== 'sequel' && (
                <button className="link" onClick={() => void send(issue.job, true)}>
                  这一步用本地推演
                </button>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </main>
  )
}
