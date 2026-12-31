import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../shared/content'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Face, Ready, Screen, Waiting, useGame } from '../ui'

const tilt = { x: 0, y: 0, at: 0 }
let on = false
/** Precisa ser chamado dentro de um toque: o iPhone pede permissão. */
export async function enableTilt() {
  const E = (window as any).DeviceOrientationEvent
  if (!E || on) return
  try { if (E.requestPermission && await E.requestPermission() !== 'granted') return } catch { return }
  on = true
  addEventListener('devicemotion', (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity; if (!a || a.x === null) return
    motionAt = Date.now(); const g = Math.hypot(a.x!, a.y!, a.z!); if (g > 19 && Date.now() - lastA > 110) { lastA = Date.now(); shakes++ }
  })
  addEventListener('deviceorientation', (e: DeviceOrientationEvent) => { if (e.beta === null || e.gamma === null) return; tilt.x = e.gamma; tilt.y = e.beta; tilt.at = Date.now() })
}
let lastA = 0, shakes = 0, motionAt = 0
/** Sacudidas fortes detectadas desde sempre; quem usa compara a diferença. */
export const shaken = () => ({ n: shakes, live: Date.now() - motionAt < 1500 })
export function Taca() {
  const { d, me, view, submit } = useGame(), ref = useRef<HTMLCanvasElement>(null), finger = useRef({ x: 0, y: 0, d: false, sx: 0, sy: 0 })
  const [hud, setHud] = useState({ level: 100, t: 0, touch: false }), sent = useRef(false)
  useEffect(() => {
    if (!me || view.isIn) return
    const cv = ref.current!, cx = cv.getContext('2d')!, S = cv.width = cv.height = 640, C = S / 2, RAD = 270
    let raf = 0, last = performance.now(), level = 100, x = 0, y = 0, vx = 0, vy = 0, snd = 0, hudAt = 0
    const drops: { x: number; y: number; vx: number; vy: number; l: number }[] = []
    const bub = Array.from({ length: 34 }, () => ({ a: Math.random() * 6.28, r: Math.sqrt(Math.random()), p: Math.random() }))
    const loop = (t: number) => {
      const dt = Math.min(.04, (t - last) / 1000); last = t
      const n = now(), live = n >= d.start && n < d.until, touch = Date.now() - tilt.at > 1200, s = n / 1000
      let tx: number, ty: number
      if (touch) { // sem sensor: a bandeja balança sozinha e o dedo compensa
        const k = 13 + Math.min(12, Math.max(0, n - d.start) / 2200)
        tx = Math.sin(s * 1.3) * k + Math.sin(s * 2.9) * 6 + finger.current.x; ty = Math.cos(s * 1.05) * k + Math.sin(s * 2.3) * 6 + finger.current.y
      } else { tx = tilt.x; ty = tilt.y }
      const cl = (v: number) => Math.max(-55, Math.min(55, v))
      // líquido como massa presa por mola: movimentos bruscos fazem onda
      vx += ((cl(tx) - x) * 50 - vx * 3.8) * dt; vy += ((cl(ty) - y) * 50 - vy * 3.8) * dt; x += vx * dt; y += vy * dt
      const off = Math.hypot(x, y), lim = 8.5 + (100 - level) * .17, over = off - lim
      if (live && over > 0 && level > 0) {
        level = Math.max(0, level - (over * .9 + 2.5) * dt)
        const a = Math.atan2(y, x)
        for (let i = 0; i < 2; i++) { const b = a + (Math.random() - .5) * .8; drops.push({ x: C + Math.cos(b) * RAD, y: C + Math.sin(b) * RAD, vx: Math.cos(b) * (60 + over * 9), vy: Math.sin(b) * (60 + over * 9), l: .6 }) }
        if (t - snd > 170) { snd = t; sfx.splash(); buzz(25) }
      }
      cx.clearRect(0, 0, S, S)
      cx.fillStyle = '#0a1c2e'; cx.beginPath(); cx.arc(C, C, RAD + 22, 0, 7); cx.fill()
      cx.fillStyle = '#fff3d6'; cx.beginPath(); cx.arc(C, C, RAD + 10, 0, 7); cx.fill()
      cx.fillStyle = '#dcefe6'; cx.beginPath(); cx.arc(C, C, RAD, 0, 7); cx.fill()
      cx.save(); cx.beginPath(); cx.arc(C, C, RAD, 0, 7); cx.clip()
      const r = RAD * (.3 + .68 * Math.sqrt(level / 100)), ox = C + x * 5, oy = C + y * 5
      if (level > 0) {
        cx.fillStyle = '#e09a00'; cx.beginPath(); cx.ellipse(ox, oy, r + off * .7, r, Math.atan2(y, x), 0, 7); cx.fill()
        cx.fillStyle = '#ffc21a'; cx.beginPath(); cx.ellipse(ox - x * .8, oy - y * .8, (r + off * .7) * .93, r * .93, Math.atan2(y, x), 0, 7); cx.fill()
        cx.fillStyle = '#fff3d6'
        for (const b of bub) { b.p = (b.p + dt * .55) % 1; cx.globalAlpha = 1 - b.p; cx.beginPath(); cx.arc(ox + Math.cos(b.a) * b.r * r * .85, oy + Math.sin(b.a) * b.r * r * .85, 3 + b.p * 8, 0, 7); cx.fill() }
        cx.globalAlpha = 1
      }
      cx.restore()
      cx.strokeStyle = over > 0 ? '#e8352e' : '#ffffffaa'; cx.lineWidth = over > 0 ? 14 : 6; cx.beginPath(); cx.arc(C, C, RAD - 8, over > 0 ? 0 : 3.6, over > 0 ? 7 : 4.5); cx.stroke()
      cx.fillStyle = '#e8352e'
      for (let i = drops.length - 1; i >= 0; i--) { const p = drops[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; if (p.l <= 0) { drops.splice(i, 1); continue } cx.beginPath(); cx.arc(p.x, p.y, 14 * p.l, 0, 7); cx.fill() }
      if (t - hudAt > 120) { hudAt = t; setHud({ level: Math.round(level), t: n, touch }) }
      if (n >= d.until && !sent.current) { sent.current = true; submit(Math.round(level)); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [view.at, me])
  const el = hud.t - d.start, i = Math.max(0, Math.min(d.orders.length - 1, Math.floor(el / 6000)))
  const prev = useRef(-1)
  useEffect(() => { if (el > 0 && i !== prev.current) { prev.current = i; sfx.bell(); buzz([60, 40, 60]) } }, [i, el > 0])
  if (!me || view.isIn) return <Screen theme="amarelo"><div class="mid"><h1>Larga o pano e espera</h1><Waiting text="Medindo o estrago" /></div></Screen>
  const mv = (e: PointerEvent) => { const f = finger.current; if (f.d) { f.x = (e.clientX - f.sx) / 3.2; f.y = (e.clientY - f.sy) / 3.2 } }
  return <Screen theme="amarelo" cls="nosel"><div class="order" aria-live="assertive"><h1>{el < 0 ? `Equilibre. Começa em ${Math.ceil(-el / 1000) || 5}` : d.orders[i]}</h1></div>
    <canvas ref={ref} class="taca" onPointerDown={e => { const f = finger.current; f.d = true; f.sx = e.clientX - f.x * 3.2; f.sy = e.clientY - f.y * 3.2; (e.target as any).setPointerCapture(e.pointerId) }} onPointerMove={mv} onPointerUp={() => { finger.current.d = false }} />
    <div class="big">{hud.level}%</div>
    <p class="hint">{hud.touch ? 'Sem sensor de movimento: arraste o dedo na taça para compensar o balanço.' : 'Celular deitado na palma da mão.'}</p></Screen>
}
export function TacaShow() {
  const { d } = useGame(), l = Object.entries(d.res as Record<string, number>).sort((a, b) => b[1] - a[1])
  return <Screen theme="amarelo"><div class="mid"><h1>{l[0] ? `${nameOf(l[0][0])} não derrama nem morto` : 'Parabéns, inundaram a sala'}</h1>
    <div class="glasses">{l.map(([p, v]) => <div><svg viewBox="0 0 60 110"><clipPath id={'g' + p}><path d="M8 6h44l-5 44q-3 16-17 16T13 50z" /></clipPath><path d="M8 6h44l-5 44q-3 16-17 16T13 50z" fill="#fff3d6" /><rect x="0" y={66 - v * .56} width="60" height="70" fill="#e8352e" clip-path={`url(#g${p})`} /><path d="M8 6h44l-5 44q-3 16-17 16T13 50zM30 66v34M14 102h32" fill="none" stroke="#0a1c2e" stroke-width="4" stroke-linecap="round" /></svg><b>{v}%</b><Face p={p} size={46} /></div>)}</div><Ready /></div></Screen>
}
