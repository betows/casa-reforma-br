// Fogos: cada pessoa tem um formato próprio de explosão.
import { PEOPLE, type Pid } from '../shared/content'
type P = { x: number; y: number; vx: number; vy: number; g: number; drag: number; life: number; max: number; c: string; s: number; tw?: boolean }
type R = { x: number; y: number; vy: number; ty: number; pid: Pid; k: number }
let cv: HTMLCanvasElement, cx: CanvasRenderingContext2D, W = 0, H = 0, D = 1, run = false
type C = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; l: number; p: number; n?: boolean }
let ps: P[] = [], rs: R[] = [], cs: C[] = [], last = 0
const color = (p: Pid) => PEOPLE.find(x => x.id === p)!.color
const TAU = Math.PI * 2, R = Math.random
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

export function initFx() {
  cv = document.getElementById('fx') as HTMLCanvasElement; cx = cv.getContext('2d')!
  const size = () => { D = Math.min(1.75, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D }
  size(); addEventListener('resize', size)
}
const put = (x: number, y: number, a: number, v: number, c: string, o: Partial<P> = {}) => {
  if (ps.length > 1500) return
  const max = o.max ?? 1.3 + R() * .5
  ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60, drag: 1.7, life: max, c, s: 2, ...o, max })
}
export function burst(x: number, y: number, pid: Pid, k = 1) {
  const c = color(pid), v = 250 * k, n = (m: number) => Math.round(m * (reduced ? .4 : 1) * Math.min(1, .5 + k / 2))
  const w = '#fff3d6'
  if (pid === 'roberto') { // crisântemo: esfera cheia com miolo claro
    for (let i = 0; i < n(110); i++) put(x, y, R() * TAU, v * Math.sqrt(R()) * 1.15, i % 4 ? c : '#ffd166')
    for (let i = 0; i < n(24); i++) put(x, y, R() * TAU, v * .3, w, { max: .8 })
  } else if (pid === 'jesus') { // chorão: fios dourados que caem devagar
    for (let i = 0; i < n(90); i++) put(x, y, R() * TAU, v * (.5 + R() * .5), i % 5 ? c : w, { g: 95, drag: 1.5, max: 2 + R() * .9, s: 1.7 })
  } else if (pid === 'mariane') { // palmeira: poucas folhas grossas
    const L = 9, o = R()
    for (let l = 0; l < L; l++) for (let i = 0; i < n(12); i++) put(x, y, (l + o) / L * TAU + (R() - .5) * .07, v * (.45 + i / 15), c, { g: 110, s: 3.2 - i * .12, max: 1.7 })
    for (let i = 0; i < n(20); i++) put(x, y, R() * TAU, v * .35, w, { max: .7 })
  } else if (pid === 'nathan') { // saturno: miolo e anel inclinado
    const tilt = R() * 1.2 - .6, N = n(64)
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, ex = Math.cos(a) * v * 1.25, ey = Math.sin(a) * v * .36
      const vx = ex * Math.cos(tilt) - ey * Math.sin(tilt), vy = ex * Math.sin(tilt) + ey * Math.cos(tilt)
      put(x, y, Math.atan2(vy, vx), Math.hypot(vx, vy), w, { g: 30, s: 1.8 })
    }
    for (let i = 0; i < n(60); i++) put(x, y, R() * TAU, v * .55 * Math.sqrt(R()), c, { g: 30 })
  } else if (pid === 'cometa') { // cometa: leque para um lado só, com cauda longa
    const d = R() * TAU
    for (let i = 0; i < n(100); i++) put(x, y, d + (R() - .5) * 1.5, v * (.3 + R() * 1.2), i % 5 ? c : w, { max: 1 + R() * 1.1, g: 40, s: 2.4 })
    for (let i = 0; i < n(30); i++) put(x, y, R() * TAU, v * .3, w, { max: .6 })
  } else if (pid === 'cascata') { // cascata: cortina clara que despenca
    for (let i = 0; i < n(110); i++) put(x + (R() - .5) * 120 * k, y, -Math.PI / 2 + (R() - .5) * 2.4, v * .35 * R(), i % 6 ? c : '#ffd166', { g: 190, drag: 1, max: 1.3 + R() * 1.1, s: 1.6, tw: i % 4 === 0 })
  } else if (pid === 'estrela') { // estrela de cinco pontas
    const o = R()
    for (let i = 0; i < n(120); i++) { const a = i / n(120) * TAU, q = (a / TAU * 10) % 2, rr = q < 1 ? 1 - q * .55 : .45 + (q - 1) * .55; put(x, y, a + o, v * 1.15 * rr, i % 7 ? c : w, { g: 35, max: 1.5 }) }
  } else { // espiral que estala
    const N = n(100)
    for (let i = 0; i < N; i++) { const t = i / N; put(x, y, t * TAU * 2.5 + (i % 2) * Math.PI, v * (.2 + t), i % 6 ? c : w, { max: 1.1 + t * .9, tw: true, g: 45 }) }
  }
  wake()
}
export function rocket(x: number, ty: number, pid: Pid, k = 1) { rs.push({ x, y: H + 10, vy: -(H - ty) * 1.35 - 120, ty, pid, k }); wake() }
export function sparks(x: number, y: number, c = '#ffc21a', n = 4) { for (let i = 0; i < n; i++) put(x, y, R() * TAU, 30 + R() * 90, c, { max: .45, s: 1.5, g: 160 }); wake() }
export function show(pids: Pid[], n = 6, gap = 380) {
  if (!pids.length) return
  for (let i = 0; i < n; i++) setTimeout(() => rocket(W * (.15 + R() * .7), H * (.12 + R() * .35), pids[i % pids.length], .7 + R() * .5), i * gap)
}
/** Confete de papel picado: sobe, gira em 3D e cai planando. */
export function confetti(x: number, y: number, c: string, n = 70) {
  const inks = [c, c, '#ffc21a', '#e8352e', '#fff3d6', '#2456e6']
  for (let i = 0; i < (reduced ? 12 : n); i++) { const a = -Math.PI / 2 + (R() - .5) * 2.6, v = 260 + R() * 620; cs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R() * TAU, vr: (R() - .5) * 14, w: 7 + R() * 7, h: 11 + R() * 9, c: inks[i % 6], l: 2.6 + R(), p: R() * TAU }) }
  wake()
}
/** Chuva de notas de cem. */
export function money(n = 46) {
  for (let i = 0; i < (reduced ? 10 : n); i++) cs.push({ x: R() * W, y: -30 - R() * H * 1.1, vx: (R() - .5) * 60, vy: 120, r: R() * TAU, vr: (R() - .5) * 3, w: 66, h: 31, c: '#7cc6dd', l: 9, p: R() * TAU, n: true })
  wake()
}
function wake() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop) } }
let onBoom: () => void = () => {}
export const setBoom = (f: () => void) => { onBoom = f }
function loop(t: number) {
  const dt = Math.min(.04, (t - last) / 1000); last = t
  cx.setTransform(D, 0, 0, D, 0, 0)
  cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7)})`; cx.fillRect(0, 0, W, H)
  cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round'
  rs = rs.filter(r => {
    r.y += r.vy * dt; r.vy *= 1 - .55 * dt
    put(r.x, r.y, Math.PI / 2 + (R() - .5), 40, '#ffb347', { max: .4, s: 1.4 })
    if (r.y > r.ty && r.vy < -40) return true
    burst(r.x, r.y, r.pid, r.k); onBoom(); return false
  })
  ps = ps.filter(p => {
    const ox = p.x, oy = p.y, dr = Math.exp(-p.drag * dt)
    p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt
    if (p.life <= 0) return false
    const a = Math.min(1, p.life / p.max * 1.6)
    cx.globalAlpha = p.tw && p.life < .7 ? (R() > .5 ? 1 : .1) : a
    cx.strokeStyle = p.c; cx.lineWidth = p.s; cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(p.x, p.y); cx.stroke()
    return true
  })
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'
  if (cs.length) {
    cx.clearRect(0, 0, W, H) // papel não deixa rastro
    cs = cs.filter(k => {
      const d = Math.exp(-(k.n ? 1.9 : 2.1) * dt); k.vx = k.vx * d + Math.sin(k.p + k.l * 5) * 60 * dt; k.vy = k.vy * d + 420 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.r += k.vr * dt; k.l -= dt
      if (k.l <= 0 || k.y > H + 30) return false
      cx.save(); cx.translate(k.x, k.y); cx.rotate(k.r); cx.scale(1, Math.cos(k.p + k.l * 9)); cx.globalAlpha = Math.min(1, k.l * 2); cx.fillStyle = k.c; cx.fillRect(-k.w / 2, -k.h / 2, k.w, k.h)
      if (k.n) { cx.strokeStyle = '#0a1c2e'; cx.lineWidth = 2; cx.strokeRect(-k.w / 2 + 3, -k.h / 2 + 3, k.w - 6, k.h - 6); cx.fillStyle = '#0a1c2e'; cx.font = '20px Shrikhand'; cx.textAlign = 'center'; cx.fillText('100', 0, 7) }
      cx.restore(); return true
    })
  }
  if (ps.length || rs.length || cs.length) return requestAnimationFrame(loop)
  run = false; setTimeout(() => { if (!run) cx.clearRect(0, 0, W, H) }, 60)
}
