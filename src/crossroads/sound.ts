import type { Site } from './setting.ts'

type Cue = 'phone' | 'hangup' | 'paper' | 'keys' | 'take' | 'switch' | 'door' | 'rewind' | 'arrive' | 'turn'
type Sound = Cue | 'click' | 'enter'
// Noise bursts: delay, band centre, decay length, level, resonance, attack.
// The near and distant sounds are all generated locally after a gesture.
type Burst = [number, number, number, number, number?, number?]
const sounds: Record<Sound, Burst[]> = {
  click: [
    [0, 970, 0.058, 0.17, 1.3],
    [0.014, 315, 0.065, 0.21],
  ],
  enter: [
    [0, 190, 0.96, 0.29, 0.68, 0.24],
    [0.18, 710, 0.54, 0.052, 0.6, 0.13],
  ],
  phone: [
    [0, 155, 0.31, 0.41, 2.2, 0.024],
    [0.016, 595, 0.26, 0.095, 1.2],
    [0.28, 170, 0.21, 0.32, 2.5, 0.02],
  ],
  hangup: [
    [0, 246, 0.18, 0.56],
    [0.004, 1370, 0.14, 0.28, 2],
    [0.062, 388, 0.092, 0.26],
    [0.079, 2540, 0.043, 0.09],
  ],
  paper: [
    [0, 1770, 0.18, 0.082, 0.58, 0.041],
    [0.084, 3600, 0.16, 0.056, 0.7, 0.055],
    [0.16, 1090, 0.24, 0.063, 0.7, 0.064],
  ],
  keys: [
    [0, 890, 0.12, 0.21, 2],
    [0.017, 4730, 0.16, 0.08, 7],
    [0.112, 3560, 0.25, 0.095, 6],
  ],
  take: [
    [0, 825, 0.17, 0.091, 0.65, 0.043],
    [0.079, 210, 0.155, 0.34],
    [0.095, 2700, 0.087, 0.058],
  ],
  switch: [
    [0, 1380, 0.091, 0.13, 2],
    [0.026, 255, 0.2, 0.39],
    [0.079, 3300, 0.078, 0.08],
    [0.105, 630, 0.17, 0.13],
  ],
  door: [
    [0, 504, 0.104, 0.23],
    [0.015, 1780, 0.08, 0.13],
    [0.158, 95, 0.52, 0.52],
    [0.172, 243, 0.23, 0.32],
    [0.239, 630, 0.15, 0.12],
  ],
  rewind: [
    [0, 230, 0.55, 0.22, 0.7, 0.16],
    [0.023, 2120, 0.47, 0.13, 2.2, 0.24],
    [0.28, 1180, 0.072, 0.16],
    [0.31, 162, 0.14, 0.37],
  ],
  arrive: [
    [0, 106, 0.88, 0.32, 0.65, 0.17],
    [0.17, 430, 0.61, 0.083, 0.67, 0.13],
    [0.308, 1250, 0.14, 0.072],
  ],
  turn: [
    [0, 1530, 0.15, 0.082, 0.76, 0.03],
    [0.062, 455, 0.107, 0.16],
  ],
}

// Broad low air, local sound (vent, tyres, water, leaves), mean gap between distant passers-by.
const streets: Record<Site, [number, number, number, number, number]> = {
  motel: [197, 0.091, 1120, 0.024, 23],
  yard: [365, 0.101, 1770, 0.022, 29],
  wash: [210, 0.098, 2870, 0.034, 16],
  radio: [146, 0.057, 812, 0.016, 52],
  diner: [238, 0.075, 2040, 0.019, 24],
  station: [306, 0.093, 749, 0.038, 14],
  home: [158, 0.065, 1410, 0.021, 41],
  school: [270, 0.071, 920, 0.029, 32],
  clinic: [145, 0.066, 630, 0.017, 59],
  civic: [252, 0.087, 1220, 0.025, 20],
  mesa: [413, 0.117, 1650, 0.018, 54],
}

const random = (min: number, max: number) => min + Math.random() * (max - min)
const unit = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(n, 1)) : 0)
type Bed = { filter: BiquadFilterNode; level: GainNode; low: BiquadFilterNode }

// A vibrating shell is rough, while keys ring in several short, inharmonic modes.
function detail(c: AudioContext, event: 'phone' | 'keys') {
  const motor = event === 'phone'
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * (motor ? 0.59 : 0.42)), c.sampleRate)
  const a = buffer.getChannelData(0)
  for (const hit of motor ? [0, 0.285] : [0, 0.022, 0.035, 0.081, 0.128, 0.154]) {
    const drift = motor ? random(0.97, 1.03) : random(0.83, 1.12)
    const amp = motor ? 0.041 : random(0.014, 0.036)
    let phase = 0
    for (let i = Math.floor(hit * c.sampleRate), t = 0; t < 0.25; i++, t += 1 / c.sampleRate) {
      if (motor) {
        const envelope = Math.min(1, t * 42, (0.25 - t) * 17)
        phase += (2 * Math.PI * (89 + 58 * envelope) * drift) / c.sampleRate
        const shell = Math.sin(phase) + 0.51 * Math.sin(phase * 2) + 0.27 * Math.sin(phase * 5)
        a[i] += amp * envelope * (shell + 0.28 * random(-1, 1))
      } else {
        const at = 2 * Math.PI * t * drift
        const ring = Math.sin(2170 * at) + 0.74 * Math.sin(3410 * at) + 0.49 * Math.sin(5821 * at)
        a[i] += amp * Math.exp(-t * 55) * ring
      }
    }
  }
  return buffer
}

export class Foley {
  private context?: AudioContext
  private bus?: GainNode
  private air?: AudioBuffer
  private beds: Bed[] = []
  private playing = new Set<AudioBufferSourceNode>()
  private enabled = true
  private active = true
  private disposed = false
  private site: Site = 'motel'
  private night = 0
  private shade = 0
  private timer?: ReturnType<typeof setTimeout>
  private pause?: ReturnType<typeof setTimeout>
  private recent = new Map<Sound | 'step', number>()
  private foot = 1

  configure(value: boolean) {
    this.enabled = value
    if (this.context) this.focus()
  }
  set(value: boolean) {
    this.configure(value)
    if (value) this.start()
  }
  foreground(value: boolean) {
    if (this.active === value) return
    this.active = value
    this.focus()
  }
  private get audible() {
    return this.enabled && this.active && !this.disposed
  }
  private focus() {
    const c = this.context,
      volume = this.bus?.gain
    if (!c || !volume || this.disposed) return
    clearTimeout(this.pause)
    if (this.audible) {
      if (c.state !== 'running') void c.resume().catch(() => {})
      volume.setTargetAtTime(0.62, c.currentTime, 0.052)
      this.schedule()
    } else {
      clearTimeout(this.timer)
      this.timer = undefined
      volume.setTargetAtTime(0, c.currentTime, 0.007)
      for (const source of this.playing) source.stop(c.currentTime + 0.052)
      this.playing.clear()
      this.recent.clear()
      this.pause = setTimeout(() => {
        if (!this.audible && !this.disposed)
          void c
            .suspend()
            .then(() => {
              if (this.audible && c.state === 'suspended') return c.resume()
            })
            .catch(() => {})
      }, 80)
    }
  }
  // Invoked from a player's gesture. Merely moving the camera never creates audio.
  start() {
    if (!this.audible || typeof AudioContext === 'undefined') return
    if (this.context) {
      if (this.context.state !== 'running') void this.context.resume().catch(() => {})
      return
    }
    try {
      const c = (this.context = new AudioContext())
      this.bus = c.createGain()
      this.bus.gain.value = 0
      this.bus.connect(c.destination)
      this.air = c.createBuffer(1, Math.ceil(c.sampleRate * 4.8), c.sampleRate)
      const samples = this.air.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)
      this.beds = [-0.56, 0.47].map((pan, i) => {
        const src = c.createBufferSource()
        src.buffer = this.air!
        src.loop = true
        src.playbackRate.value = i ? 1.043 : 0.819
        const filter = c.createBiquadFilter()
        filter.type = 'bandpass'
        filter.Q.value = i ? 0.8 : 0.61
        // Independent, sub-audible modulation keeps the air from repeating in lockstep.
        const lfo = c.createOscillator(),
          depth = c.createGain()
        lfo.frequency.value = i ? 0.037 : 0.081
        depth.gain.value = i ? 193 : 79
        lfo.connect(depth).connect(filter.frequency)
        const level = c.createGain(),
          stereo = c.createStereoPanner(),
          low = c.createBiquadFilter()
        low.type = 'lowpass'
        low.Q.value = 0.5
        level.gain.value = 0
        stereo.pan.value = pan
        src.connect(filter).connect(low).connect(level).connect(stereo).connect(this.bus!)
        lfo.start()
        src.start(0, i * 2.19)
        return { filter, level, low }
      })
      this.mix()
      this.focus()
    } catch {
      // If the OS refuses an output device the game remains fully playable.
      this.dispose()
    }
  }
  scene(site: Site, minute: number) {
    const local = minute % 1440
    const night = 1 - unit(Math.min((local - 300) / 96, (1245 - local) / 128))
    if (site === this.site && this.night === night) return
    this.site = site
    this.night = night
    this.mix()
    clearTimeout(this.timer)
    this.timer = undefined
    this.schedule()
  }
  mood(darkness: number) {
    if (Math.abs(this.shade - unit(darkness)) < 0.01) return
    this.shade = unit(darkness)
    this.mix()
  }
  private mix() {
    const t = this.context?.currentTime
    if (t === undefined || this.disposed) return
    const p = streets[this.site]
    const dark = Math.max(this.night, this.shade)
    this.beds.forEach(({ filter, level, low }, i) => {
      low.frequency.setTargetAtTime((i ? 1.5 : 1.8) * p[i * 2] * (1 - 0.15 * dark), t, 0.52)
      filter.frequency.setTargetAtTime(p[i * 2] * (1 - 0.2 * dark), t, 0.58)
      level.gain.setTargetAtTime(p[i * 2 + 1] * (1 - (i ? 0.48 : 0.12) * dark) * (i ? 0.73 : 1.12), t, 0.4)
    })
  }
  private schedule() {
    if (!this.audible || !this.context || this.timer !== undefined) return
    const delay = streets[this.site][4] * random(0.55, 1.62) * (1 + this.night)
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (!this.audible) return
      const side = Math.random() < 0.5 ? -1 : 1
      if (this.site === 'mesa' || this.site === 'wash') {
        this.burst([0, this.site === 'wash' ? 2150 : 535, 2.32, 0.048, 0.54, 0.79], side * 0.55, -side * 0.54)
      } else if (this.site === 'diner' || this.site === 'yard') {
        // A second plate on the counter, or a tool slipping in the car yard.
        const band = this.site === 'diner' ? 2300 : 750
        this.burst([0, band, 0.19, 0.066, 6], side * 0.41)
        this.burst([0.073, band * 1.63, 0.27, 0.052, 11], side * 0.41)
      } else if (this.site === 'clinic' || this.site === 'radio') {
        this.burst([0, 408, 0.76, 0.047, 0.71, 0.16], side * 0.43)
        this.burst([0.22, 933, 0.34, 0.035, 0.79, 0.045], side * 0.51)
      } else {
        // Tyres first, then the body of a vehicle passing in the distance.
        const distance = streets[this.site][1] * random(0.69, 1.35)
        this.burst([0, 820, 2.74, distance * 0.43, 0.7, 1.05], side, -side)
        this.burst([0.12, 193, 2.5, distance * 2.19, 2.8, 1.01], side, -side)
      }
      this.schedule()
    }, delay * 1000)
  }
  private burst([delay, freq, len, volume, q = 0.9, attack = 0.003]: Burst, pan = 0, endPan = pan) {
    const c = this.context
    if (!this.audible || !c || !this.bus || !this.air) return
    const src = c.createBufferSource()
    src.buffer = this.air
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.value = freq * random(0.92, 1.08)
    const t = c.currentTime + delay,
      level = c.createGain(),
      stereo = c.createStereoPanner()
    if (endPan !== pan && freq < 1000) {
      filter.frequency.setValueAtTime(freq, t + attack * 0.75)
      filter.frequency.linearRampToValueAtTime(freq * 0.72, t + attack * 1.25)
    }
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(volume, t + attack)
    level.gain.exponentialRampToValueAtTime(0.00001, t + len)
    stereo.pan.setValueAtTime(pan, t)
    if (endPan !== pan) stereo.pan.linearRampToValueAtTime(endPan, t + len * 0.78)
    src.connect(filter).connect(level).connect(stereo).connect(this.bus)
    this.play(src, t, len, random(0, this.air.duration - len))
  }
  private play(src: AudioBufferSourceNode, t: number, length: number, offset = 0) {
    src.onended = () => this.playing.delete(src)
    this.playing.add(src)
    src.start(t, offset)
    src.stop(t + length)
  }
  private accept(event: Sound | 'step') {
    if (!this.audible || !this.context) return false
    const t = this.context.currentTime
    if (t - (this.recent.get(event) ?? -1) < (event === 'step' ? 0.126 : 0.062)) return false
    this.recent.set(event, t)
    return true
  }
  cue(event: Cue | 'click' | 'enter') {
    this.start()
    if (!this.accept(event)) return
    if ((event === 'phone' || event === 'keys') && this.context && this.bus) {
      const src = this.context.createBufferSource()
      src.buffer = detail(this.context, event)
      src.connect(this.bus)
      this.play(src, this.context.currentTime, src.buffer.duration)
    }
    for (const layer of sounds[event]) this.burst(layer)
  }
  click() {
    this.cue('click')
  }
  enter() {
    this.cue('enter')
  }
  step(volume: number) {
    if (!unit(volume) || !this.accept('step')) return
    const amp = unit(volume) * random(0.83, 1.12)
    const pan = 0.17 * (this.foot *= -1)
    this.burst([0, 155, 0.179, 0.44 * amp, 0.8, 0.009], pan)
    const dirt = this.site === 'mesa' || this.site === 'yard'
    this.burst([0.019, dirt ? 2210 : 1370, 0.121, (dirt ? 0.112 : 0.077) * amp, 0.65, 0.017], pan)
  }
  dispose() {
    this.disposed = true
    clearTimeout(this.timer)
    clearTimeout(this.pause)
    this.playing.clear()
    this.beds = []
    if (this.context) void this.context.close().catch(() => {})
    this.context = undefined
    this.air = undefined
    this.bus = undefined
  }
}
