// All sound is nonmusical foley or filtered desert wind, produced after a gesture.
export class Foley {
  private context?: AudioContext
  private bus?: GainNode
  private air?: AudioBuffer
  private wind?: GainNode
  private enabled = true
  configure(sound: boolean) {
    this.enabled = sound
  }
  start() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume()
      return
    }
    const c = (this.context = new AudioContext())
    const volume = (this.bus = c.createGain())
    volume.gain.value = 0.55
    volume.connect(c.destination)
    const noise = (this.air = c.createBuffer(1, Math.ceil(c.sampleRate * 5.5), c.sampleRate))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 398
    filter.Q.value = 0.68
    const low = c.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 620
    const sweep = c.createOscillator()
    sweep.frequency.value = 0.074
    const weight = c.createGain()
    weight.gain.value = 163
    sweep.connect(weight).connect(filter.frequency)
    sweep.start()
    const g = (this.wind = c.createGain())
    g.gain.value = 0.065
    src.connect(filter).connect(low).connect(g).connect(volume)
    src.start()
  }
  set(value: boolean) {
    this.enabled = value
    if (this.context && this.bus) this.bus.gain.setTargetAtTime(value ? 0.55 : 0, this.context.currentTime, 0.033)
    if (value) this.start()
  }
  foreground(active: boolean) {
    if (this.bus && this.context)
      this.bus.gain.setTargetAtTime(active && this.enabled ? 0.55 : 0, this.context.currentTime, 0.035)
  }
  private rustle(when: number, pitch: number, duration: number, amp: number, sharp = 0.85) {
    const c = this.context
    if (!this.enabled || !c || !this.bus || !this.air) return
    const src = c.createBufferSource()
    src.buffer = this.air
    const f = c.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = sharp
    f.frequency.value = pitch
    const t = c.currentTime + when,
      g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(amp, 0.0001), t + Math.min(duration * 0.17, 0.02))
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(f).connect(g).connect(this.bus)
    src.start(t, Math.random() * 2.26, duration)
  }
  click() {
    this.start()
    this.rustle(0, 1130, 0.076, 0.245, 1.73)
    this.rustle(0.017, 546, 0.096, 0.22, 2.1)
  }
  step(a: number) {
    this.rustle(0, 157, 0.153, 0.44 * a)
    this.rustle(0.011, 1900, 0.12, 0.089 * a)
  }
  enter() {
    this.start()
    this.rustle(0, 170, 0.74, 0.53, 0.77)
    this.rustle(0.34, 580, 0.49, 0.112)
  }
  radio() {
    this.start()
    this.rustle(0, 2580, 0.16, 0.13)
    this.rustle(0.1, 1160, 0.096, 0.22, 2.48)
    this.rustle(0.176, 672, 0.066, 0.22)
  }
  tune(value: number) {
    this.start()
    this.rustle(0, 1540 + value * 810, 0.17, 0.051 + 0.21 * value, 0.46)
    this.rustle(0.012, 543, 0.059, 0.12, 1.6)
  }
  mood(darkness: number) {
    if (this.context && this.wind)
      this.wind.gain.setTargetAtTime(0.061 + 0.038 * darkness, this.context.currentTime, 0.73)
  }
  dispose() {
    if (this.context) void this.context.close()
  }
}
