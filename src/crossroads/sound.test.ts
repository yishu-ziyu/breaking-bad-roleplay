import test from 'node:test'
import assert from 'node:assert/strict'
import { Foley } from './sound.ts'
import { places } from './setting.ts'

// Record graph scheduling without opening an audio device in the test runner.
class Meter {
  value = 0
  setValueAtTime(value: number) {
    assert.ok(Number.isFinite(value))
    this.value = value
    return this
  }
  linearRampToValueAtTime = this.setValueAtTime
  exponentialRampToValueAtTime = this.setValueAtTime
  setTargetAtTime = this.setValueAtTime
}
class Wire {
  gain = new Meter()
  Q = new Meter()
  frequency = new Meter()
  pan = new Meter()
  playbackRate = new Meter()
  buffer?: { duration: number }
  loop = false
  stops: number[] = []
  starts: number[] = []
  connect<T>(other: T) {
    return other
  }
  start(time = 0) {
    this.starts.push(time)
  }
  stop(time = 0) {
    this.stops.push(time)
  }
}
class Recorder {
  static created: Recorder[] = []
  currentTime = 0
  sampleRate = 44100
  state: AudioContextState = 'running'
  destination = new Wire()
  sources: Wire[] = []
  filters: Wire[] = []
  gains: Wire[] = []
  constructor() {
    Recorder.created.push(this)
  }
  private add(meters: Wire[]) {
    const wire = new Wire()
    meters.push(wire)
    return wire
  }
  createGain = () => this.add(this.gains)
  createBufferSource = () => this.add(this.sources)
  createBiquadFilter = () => this.add(this.filters)
  createOscillator = () => new Wire()
  createStereoPanner = () => new Wire()
  createBuffer(_channels: number, length: number) {
    return { duration: length / this.sampleRate, getChannelData: () => new Float32Array(length) }
  }
  async suspend() {
    this.state = 'suspended'
  }
  async resume() {
    this.state = 'running'
  }
  async close() {
    this.state = 'closed'
  }
}
function install(t: test.TestContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  Recorder.created = []
  Object.defineProperty(globalThis, 'AudioContext', { value: Recorder, configurable: true })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sound = new Foley()
  t.after(() => {
    sound.dispose()
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
    else Reflect.deleteProperty(globalThis, 'AudioContext')
  })
  return sound
}

test('no device before interaction, when muted, or when opened in another app', (t) => {
  const s = install(t)
  s.configure(true)
  s.scene('home', 121)
  s.mood(0.75)
  s.foreground(true)
  s.step(0.6)
  assert.equal(Recorder.created.length, 0)
  s.configure(false)
  s.click()
  s.enter()
  s.cue('phone')
  s.foreground(false)
  s.set(true)
  s.start()
  s.click()
  assert.equal(Recorder.created.length, 0)
  s.foreground(true)
  s.click()
  assert.equal(Recorder.created.length, 1)
})
test('the same beds follow the district and local time without accumulating extra loops', (t) => {
  const s = install(t)
  s.start()
  const [c] = Recorder.created
  const count = c.sources.filter((node) => node.loop).length
  assert.ok(count >= 2)
  const settings = () =>
    [...c.filters.map((f) => f.frequency.value), ...c.gains.map((g) => g.gain.value)].join('/')
  const unique = new Set<string>()
  for (const p of places) {
    s.scene(p.id, 812)
    const day = settings()
    unique.add(day)
    s.scene(p.id, 1430)
    assert.notEqual(day, settings(), p.id)
    const night = settings()
    s.scene(p.id, 1430 + 1440)
    assert.equal(settings(), night, p.id)
  }
  assert.equal(unique.size, places.length)
  assert.equal(c.sources.filter((node) => node.loop).length, count)
  // Choose a busy intersection for this check, not a random late-night lull.
  s.scene('station', 905)
  c.currentTime = 30
  t.mock.timers.tick(30000)
  assert.ok(c.sources.length > count)
})
test('distinct gestures and steps use finite, individually enveloped, non-retriggering transients', (t) => {
  const s = install(t)
  s.start()
  const [c] = Recorder.created
  for (const cue of [
    'phone',
    'hangup',
    'paper',
    'keys',
    'take',
    'switch',
    'door',
    'rewind',
    'arrive',
    'turn',
  ] as const) {
    c.currentTime += 1.5
    const before = c.sources.length
    s.cue(cue)
    const after = c.sources.length
    assert.ok(after > before, cue)
    s.cue(cue)
    assert.equal(c.sources.length, after, cue)
  }
  const before = c.sources.length
  s.step(0.7)
  assert.ok(c.sources.length > before)
  for (const source of c.sources.filter((src) => !src.loop)) {
    assert.equal(source.starts.length, 1)
    assert.ok(source.stops[0] > source.starts[0])
  }
})
test('muting or losing focus cancels queued sounds and suspends. Focus cannot override mute', (t) => {
  const s = install(t)
  s.start()
  const [c] = Recorder.created
  s.cue('door')
  s.foreground(false)
  const before = c.sources.length
  s.cue('paper')
  s.click()
  s.step(1)
  t.mock.timers.tick(100000)
  assert.equal(c.state, 'suspended')
  assert.equal(c.sources.length, before)
  s.set(false)
  s.foreground(true)
  assert.equal(c.state, 'suspended')
  s.set(true)
  assert.equal(c.state, 'running')
  s.foreground(false)
  s.foreground(true)
  t.mock.timers.tick(600)
  assert.equal(c.state, 'running')
  s.dispose()
  const atClose = c.sources.length
  s.click()
  s.scene('motel', 400)
  t.mock.timers.tick(80000)
  assert.equal(c.state, 'closed')
  assert.equal(c.sources.length, atClose)
  assert.equal(Recorder.created.length, 1)
})
test('phone motor and metal contacts are independent of the air buffer and safely abort on mute', (t) => {
  const s = install(t)
  s.start()
  const [c] = Recorder.created
  const air = c.sources[0].buffer
  for (const cue of ['phone', 'keys'] as const) {
    c.currentTime += 2
    const n = c.sources.length
    s.cue(cue)
    const detail = c.sources.slice(n).find((src) => src.buffer !== air)
    assert.ok(detail?.buffer)
    assert.ok(detail.buffer.duration > 0 && detail.buffer.duration < 1)
    s.set(false)
    assert.ok(detail.stops.at(-1)! <= c.currentTime + 0.1)
    s.set(true)
  }
})
test('blocked audio hardware does not block playing the game', (t) => {
  const s = install(t)
  Object.defineProperty(globalThis, 'AudioContext', {
    configurable: true,
    value: class {
      constructor() {
        throw Error('unavailable')
      }
    },
  })
  assert.doesNotThrow(() => {
    s.start()
    s.click()
    s.cue('phone')
    s.foreground(false)
    s.dispose()
  })
})
