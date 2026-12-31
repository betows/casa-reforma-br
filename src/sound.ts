let ac: AudioContext | null = null, out: GainNode
export let muted = localStorage.getItem('mudo') === '1'
export const setMuted = (m: boolean) => { muted = m; localStorage.setItem('mudo', m ? '1' : '0') }
// navegadores só liberam áudio depois de um toque
export function unlock() {
  if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination) }
  if (ac.state !== 'running') ac.resume().catch(() => {})
}
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* sem vibração */ } }
function tone(f: number, d: number, o: { type?: OscillatorType; to?: number; v?: number; at?: number } = {}) {
  if (!ac || muted || ac.state !== 'running') return
  const t = ac.currentTime + (o.at ?? 0), s = ac.createOscillator(), g = ac.createGain()
  s.type = o.type ?? 'triangle'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d)
  g.gain.setValueAtTime(o.v ?? .3, t); g.gain.exponentialRampToValueAtTime(.001, t + d)
  s.connect(g).connect(out); s.start(t); s.stop(t + d)
}
function noise(d: number, f: number, v = .6) {
  if (!ac || muted || ac.state !== 'running') return
  const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0)
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain()
  s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(out); s.start()
}
export const sfx = {
  tap: () => tone(520, .07, { v: .18 }),
  ok: () => { tone(660, .1); tone(990, .16, { at: .08 }) },
  bad: () => tone(200, .3, { type: 'sawtooth', to: 90, v: .16 }),
  tick: () => tone(1500, .03, { type: 'square', v: .07 }),
  boom: () => { noise(.7, 900, .5); tone(110, .4, { type: 'sine', to: 38, v: .5 }) },
  bigBoom: () => { noise(1.5, 1600, 1); tone(150, .9, { type: 'sine', to: 28, v: .9 }) },
  splash: () => noise(.16, 3200, .16),
  whoosh: () => tone(280, .22, { type: 'sine', to: 900, v: .2 }),
  intro: () => [392, 523, 659, 784].forEach((f, i) => tone(f, .2, { at: i * .09, v: .2 })),
  bell: () => { tone(523, 1.4, { type: 'sine', v: .4 }); tone(1310, .9, { type: 'sine', v: .12 }) },
}
