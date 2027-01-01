import { useEffect, useRef, useState } from 'preact/hooks'
import { type Pid } from '../../shared/content'
import { nameOf } from '../cast'
import { Num, Roulette } from '../anim'
import { confetti } from '../fx'
import { hasMic, hear } from '../media'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Btn, Face, Reacts, Ready, Round, Screen, Waiting, colorOf, useGame, useNow } from '../ui'

const TAU = Math.PI * 2, INK = '#0a1c2e', CREAM = '#fff3d6', RED = '#e8352e', GOLD = '#ffc21a'
function useCanvas(on: boolean, frame: (x: CanvasRenderingContext2D, dt: number, t: number) => void, key: any) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(frame); f.current = frame
  useEffect(() => {
    if (!on) return
    let r = 0, last = performance.now(); const x = ref.current!.getContext('2d')!
    const loop = (t: number) => { const dt = Math.min(.04, (t - last) / 1000); last = t; f.current(x, dt, t / 1000); r = requestAnimationFrame(loop) }
    r = requestAnimationFrame(loop); return () => cancelAnimationFrame(r)
  }, [on, key])
  return ref
}
/* ---------- Apaga Essa Porra ---------- */
type Candle = { x: number; y: number; hp: number; back: number; lean: number; smoke: number; c: string }
export function Sopro() {
  const { d, me, view, submit } = useGame(), play = !!me && !view.isIn, sent = useRef(false), touch = useRef(0), mic = hasMic()
  const [n, setN] = useState(0), score = useRef(0), shake = useRef(0)
  const cs = useRef<Candle[]>([90, 170, 250, 330, 410, 490, 570].map((x, i) => ({ x: x - 10, y: 300 + Math.abs(i - 3) * 9, hp: 1, back: 0, lean: 0, smoke: 0, c: [RED, '#2456e6', CREAM][i % 3] })))
  const puff = useRef<{ x: number; y: number; v: number; l: number; r: number }[]>([])
  const ref = useCanvas(play, (x, dt, t) => {
    const s = now(), live = s >= d.start && s < d.until, h = hear()
    touch.current = Math.max(0, touch.current - dt * 3.2)
    const b = Math.max(h.blow, touch.current)
    if (live && b > .12) {
      const on = cs.current.filter(c => c.hp > 0), hit = on.sort((a, q) => a.hp - q.hp).slice(0, 2 + Math.round(b * 2))
      for (const c of hit) { c.hp -= dt * b * 3.4; if (c.hp <= 0) { c.back = .9 + Math.random() * 1.7; c.smoke = 1; score.current++; setN(score.current); shake.current = 1; buzz(18) } }
      if (Math.random() < b) puff.current.push({ x: 320 + (Math.random() - .5) * 60, y: 640, v: 700 + b * 700, l: 1, r: 14 + Math.random() * 22 })
    }
    shake.current = Math.max(0, shake.current - dt * 6)
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 640, 640); x.translate(Math.sin(t * 70) * shake.current * 5, 0)
    // bolo em três andares, tinta chapada
    const tier = (y: number, w: number, hh: number, c: string, drip: string) => {
      x.fillStyle = INK; x.beginPath(); x.roundRect(320 - w / 2 - 6, y - 6, w + 12, hh + 12, 26); x.fill()
      x.fillStyle = c; x.beginPath(); x.roundRect(320 - w / 2, y, w, hh, 20); x.fill()
      x.fillStyle = drip; x.beginPath(); x.moveTo(320 - w / 2, y + 20); x.arc(320 - w / 2 + 20, y + 20, 20, Math.PI, 1.5 * Math.PI); x.arc(320 + w / 2 - 20, y + 20, 20, 1.5 * Math.PI, 0)
      const k = Math.round(w / 46); for (let i = k; i > 0; i--) x.arc(320 - w / 2 + (i - .5) * w / k, y + 26 + (i % 2) * 14, w / k / 2, 0, Math.PI); x.fill()
    }
    tier(500, 600, 110, CREAM, RED); tier(385, 560, 120, RED, CREAM)
    for (const c of cs.current) {
      if (c.hp <= 0) { c.back -= dt; if (c.back <= 0) c.hp = 1 } else if (live) c.hp = Math.min(1, c.hp + dt * .35)
      c.lean += ((b * 26 + Math.sin(t * 9 + c.x) * 3) * (c.x < 320 ? -1 : 1) - c.lean) * Math.min(1, dt * 12)
      x.fillStyle = INK; x.fillRect(c.x - 13, c.y - 4, 26, 110); x.fillStyle = c.c; x.fillRect(c.x - 9, c.y, 18, 100)
      x.fillStyle = INK; for (let i = 0; i < 4; i++) { x.save(); x.beginPath(); x.rect(c.x - 9, c.y, 18, 100); x.clip(); x.translate(c.x, c.y + 14 + i * 26); x.rotate(-.5); x.fillRect(-20, 0, 40, 6); x.restore() }
      x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + c.lean * .15, c.y - 14); x.stroke()
      if (c.hp > 0) {
        const H = (62 + Math.sin(t * 15 + c.x) * 7) * (.35 + c.hp * .65), top = c.y - 12 - H, flame = (k: number, col: string) => { x.fillStyle = col; x.beginPath(); x.moveTo(c.x + c.lean * k, top + H * (1 - k)); x.bezierCurveTo(c.x + 24 * k, c.y - 12 - H * .45 * k, c.x + 22 * k, c.y - 10, c.x, c.y - 9); x.bezierCurveTo(c.x - 22 * k, c.y - 10, c.x - 24 * k, c.y - 12 - H * .45 * k, c.x + c.lean * k, top + H * (1 - k)); x.fill() }
        flame(1, RED); flame(.72, GOLD); flame(.4, CREAM)
      } else if (c.smoke > 0) {
        c.smoke -= dt * .8; x.globalAlpha = Math.max(0, c.smoke) * .6; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath()
        for (let i = 0; i < 14; i++) x.lineTo(c.x + Math.sin(i * .7 + t * 6) * i * 1.2, c.y - 16 - i * 7 * (1.4 - c.smoke)); x.stroke(); x.globalAlpha = 1
      }
    }
    puff.current = puff.current.filter(p => { p.y -= p.v * dt; p.l -= dt * 1.7; p.r += dt * 60; x.globalAlpha = Math.max(0, p.l) * .7; x.strokeStyle = CREAM; x.lineWidth = 7; x.beginPath(); x.arc(p.x, p.y, p.r, 3.6, 5.8); x.stroke(); x.globalAlpha = 1; return p.l > 0 })
    if (s >= d.until && !sent.current) { sent.current = true; submit(score.current) }
  }, view.at)
  const t = useNow(100)
  if (!play) return <Screen theme="laranja"><div class="mid"><h1>Pulmões ao trabalho</h1><Waiting text="Contando vela apagada e perdigoto" /></div></Screen>
  return <Screen theme="laranja" cls="nosel"><h1>{t < d.start ? `Puxa o ar... ${Math.ceil((d.start - t) / 1000)}` : 'SOPRA!'}</h1>
    <canvas ref={ref} width={640} height={640} class="taca" onPointerDown={() => { if (!mic) touch.current = Math.min(1, touch.current + .5) }} />
    <div class="big bump" key={n}>{n}</div><p class="hint">{mic ? 'Sopre bem perto da parte de baixo do celular.' : 'Sem microfone: toque sem parar no bolo para soprar.'}</p></Screen>
}
export function SoproShow() {
  const { d } = useGame(), l = Object.entries(d.res as Record<string, number>).sort((a, b) => b[1] - a[1]), M = Math.max(1, l[0]?.[1] ?? 1)
  if (!l.length || !l[0][1]) return <Screen theme="laranja"><div class="mid"><h1>Ninguém apagou nada. Chama o bombeiro.</h1><Ready /></div></Screen>
  return <Screen theme="laranja"><div class="mid"><Roulette to={l[0][0]}><h1>{nameOf(l[0][0])} tem pulmão de borracheiro</h1><div class="bars">{l.map(([p, v], i) => <div><Face p={p} size={44} /><i style={{ '--k': v / M, '--pc': colorOf(p), animationDelay: i * 110 + 'ms' } as any} /><b><Num v={v} delay={i * 110} /></b></div>)}</div><Ready /></Roulette></div></Screen>
}
/* ---------- Galinha Tenor ---------- */
type Ob = { x: number; k: 'rojao' | 'bode'; y: number; h: number; top: boolean; v: number }
export function Galinha() {
  const { d, me, view, submit, send } = useGame(), mine = d.who === me, play = mine && !view.isIn, mic = hasMic(), hold = useRef(false), sent = useRef(false)
  const [hud, setHud] = useState({ m: 0, vol: 0 }), hudAt = useRef(0), g = useRef({ y: 300, v: 0, m: 0, next: 620, obs: [] as Ob[], dead: 0, goats: 0, goatAt: 0, flap: 0, side: false, vol: 0 }), sab = useRef(0); sab.current = d.sab.length
  const feathers = useRef<{ x: number; y: number; vx: number; vy: number; r: number; l: number }[]>([])
  const ref = useCanvas(play, (x, dt, t) => {
    const W = 640, H = 760, G = g.current, s = now(), live = s >= d.start && !G.dead, h = mic ? hear().vol : hold.current ? .75 : 0
    G.vol += (h - G.vol) * Math.min(1, dt * 14)
    if (live) {
      G.v += (820 - G.vol * 2300) * dt; G.v = Math.max(-400, Math.min(460, G.v)); G.y += G.v * dt; G.m += dt * 10; G.flap += dt * (6 + G.vol * 38)
      if (G.y < 50) { G.y = 50; G.v = 0 }
      const sp = 215 + G.m * .35
      G.next -= sp * dt
      if (G.next < 0) { G.next = 330 + Math.random() * 90; G.side = !G.side; const hh = 200 + Math.random() * 150; G.obs.push({ x: W + 60, k: 'rojao', y: 0, h: hh, top: G.side, v: sp }) }
      if (G.goats < sab.current && t - G.goatAt > 1.8) { G.goats++; G.goatAt = t; G.obs.push({ x: W + 90, k: 'bode', y: 150 + Math.random() * 380, h: 0, top: false, v: sp + 170 }); buzz(60) }
      for (const o of G.obs) o.x -= o.v * dt
      G.obs = G.obs.filter(o => o.x > -120)
      const hit = G.y > H - 92 || G.obs.some(o => o.k === 'bode' ? Math.hypot(o.x - 170, o.y - G.y) < 66 : Math.abs(o.x - 170) < 48 && (o.top ? G.y - 30 < o.h : G.y + 30 > H - 60 - o.h))
      if (hit || s >= d.until) {
        G.dead = 1; buzz([200, 60, 200])
        if (hit) for (let i = 0; i < 26; i++) feathers.current.push({ x: 170, y: G.y, vx: (Math.random() - .5) * 520, vy: -Math.random() * 520, r: Math.random() * 6, l: 1.6 })
        setTimeout(() => { if (!sent.current) { sent.current = true; submit(Math.round(s >= d.until ? 320 : G.m)) } }, 1100)
      }
    } else if (!G.dead) { G.y = 300 + Math.sin(t * 3) * 16; G.flap += dt * 9 } else { G.v += 1400 * dt; G.y = Math.min(H - 88, G.y + Math.max(-200, G.v) * dt) }
    x.clearRect(0, 0, W, H)
    // fundo com paralaxe
    const off = G.m * 21.5
    x.fillStyle = '#5fbfe0'; for (let i = 0; i < 5; i++) { const cx = ((i * 190 - off * .25) % 950 + 950) % 950 - 120, cy = 110 + (i % 3) * 120; x.beginPath(); x.arc(cx, cy, 34, 0, TAU); x.arc(cx + 38, cy - 14, 44, 0, TAU); x.arc(cx + 84, cy, 32, 0, TAU); x.fill() }
    x.fillStyle = '#2f9fca'; for (let i = 0; i < 9; i++) { const bx = ((i * 100 - off * .5) % 900 + 900) % 900 - 110, bh = 90 + (i * 53) % 130; x.fillRect(bx, H - 60 - bh, 84, bh); x.fillStyle = GOLD; for (let w = 0; w < 3; w++) x.fillRect(bx + 14 + w * 22, H - 44 - bh, 11, 15); x.fillStyle = '#2f9fca' }
    x.fillStyle = INK; x.fillRect(0, H - 60, W, 60); x.fillStyle = CREAM; for (let i = 0; i < 9; i++) x.fillRect(((i * 90 - off) % 810 + 810) % 810 - 90, H - 34, 46, 8)
    for (const o of G.obs) {
      x.save(); x.translate(o.x, o.k === 'bode' ? o.y : o.top ? 0 : H - 60); if (o.k === 'rojao' && o.top) x.scale(1, -1)
      if (o.k === 'rojao') {
        const y = o.h; x.fillStyle = INK; x.fillRect(-34, -y + 34, 68, y); x.fillStyle = RED; x.fillRect(-28, -y + 40, 56, y); x.fillStyle = CREAM; for (let i = 0; i < 8; i++) if (70 + i * 62 < y) x.fillRect(-28, -y + 70 + i * 62, 56, 22)
        x.fillStyle = INK; x.beginPath(); x.moveTo(-46, -y + 42); x.lineTo(0, -y - 26); x.lineTo(46, -y + 42); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.moveTo(-34, -y + 35); x.lineTo(0, -y - 14); x.lineTo(34, -y + 35); x.fill()
      } else { // o bode
        x.rotate(Math.sin(t * 12) * .16); x.fillStyle = INK; x.beginPath(); x.ellipse(0, 0, 52, 34, 0, 0, TAU); x.arc(-46, -20, 27, 0, TAU); x.fill(); x.fillRect(-34, 20, 13, 36); x.fillRect(22, 20, 13, 36)
        x.fillStyle = CREAM; x.beginPath(); x.ellipse(0, 0, 45, 27, 0, 0, TAU); x.arc(-46, -20, 20, 0, TAU); x.fill(); x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.moveTo(-42, -40); x.quadraticCurveTo(-26, -66, -8, -48); x.stroke()
        x.fillStyle = INK; x.beginPath(); x.arc(-54, -24, 5, 0, TAU); x.moveTo(-58, 0); x.lineTo(-52, 24); x.lineTo(-44, 0); x.fill()
      }
      x.restore()
    }
    // galinha, com achatar e esticar
    x.save(); x.translate(170, G.y); x.rotate(G.dead ? t * 9 : Math.max(-.5, Math.min(.6, G.v / 700))); const sq = 1 + Math.max(-.16, Math.min(.16, -G.v / 2600)); x.scale(1 / sq, sq)
    x.fillStyle = INK; x.beginPath(); x.ellipse(0, 0, 50, 42, 0, 0, TAU); x.arc(34, -34, 28, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-34, -10); x.lineTo(-78, -40); x.lineTo(-70, 10); x.fill()
    x.fillStyle = CREAM; x.beginPath(); x.ellipse(0, 0, 43, 35, 0, 0, TAU); x.arc(34, -34, 21, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-34, -8); x.lineTo(-68, -28); x.lineTo(-62, 6); x.fill()
    x.fillStyle = RED; x.beginPath(); x.arc(24, -60, 9, 0, TAU); x.arc(37, -65, 10, 0, TAU); x.arc(49, -58, 8, 0, TAU); x.fill()
    const o = 4 + G.vol * 24; x.fillStyle = GOLD; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(50, -40); x.lineTo(84, -36 - o * .5); x.lineTo(52, -30); x.lineTo(82, -28 + o * .7); x.lineTo(48, -22); x.closePath(); x.fill(); x.stroke()
    x.fillStyle = INK; x.beginPath(); x.arc(39, -41, G.vol > .4 ? 7 : 5, 0, TAU); x.fill()
    x.save(); x.translate(-8, -4); x.rotate(Math.sin(G.flap) * .9); x.fillStyle = INK; x.beginPath(); x.ellipse(-12, 6, 32, 18, .3, 0, TAU); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.ellipse(-12, 6, 25, 12, .3, 0, TAU); x.fill(); x.restore(); x.restore()
    if (G.vol > .3 && !G.dead) { x.strokeStyle = CREAM; x.lineWidth = 7; for (let i = 0; i < 3; i++) { const r = 50 + ((t * 170 + i * 34) % 100); x.globalAlpha = (1 - (r - 50) / 100) * G.vol; x.beginPath(); x.arc(215, G.y - 34, r, -.55, .55); x.stroke() } x.globalAlpha = 1 }
    feathers.current = feathers.current.filter(f => { f.vy += 500 * dt; f.vx *= .98; f.x += f.vx * dt; f.y += f.vy * dt; f.r += dt * 6; f.l -= dt; x.save(); x.translate(f.x, f.y); x.rotate(f.r); x.fillStyle = CREAM; x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 15, 6, 0, 0, TAU); x.fill(); x.stroke(); x.restore(); return f.l > 0 })
    if (s - hudAt.current > 90) { hudAt.current = s; setHud({ m: Math.round(G.m), vol: G.vol }) }
  }, view.at)
  const t = useNow(200)
  if (play) return <Screen theme="ceu" cls="nosel hen"><div class="hud"><b>{hud.m} m</b><span class="vu"><i style={{ transform: `scaleX(${hud.vol})` }} /></span></div>
    <canvas ref={ref} width={640} height={760} onPointerDown={() => { hold.current = true }} onPointerUp={() => { hold.current = false }} onPointerLeave={() => { hold.current = false }} />
    <h1 class="q">{t < d.start ? `Grite em ${Math.ceil((d.start - t) / 1000)}` : mic ? 'GRITA! Baixinho para descer' : 'Segure o dedo para subir (e grite mesmo assim)'}</h1></Screen>
  const used = me && d.sab.includes(me)
  return <Screen theme="ceu"><Round /><div class="mid"><div class="singer"><Face p={d.who} size={170} /><i /><i /><i /></div><h1>{mine ? 'Que voz horrorosa' : `${nameOf(d.who)} vai gritar`}</h1><p class="lead">{mine ? 'Calculando a distância e o prejuízo.' : 'Vaie, elogie, filme. Ou seja mau de verdade:'}</p>
    {me && !mine && <Btn disabled={!!used || t < d.start} onClick={() => { sfx.whoosh(); buzz(40); send({ type: 'goat', at: view.at }) }}>{used ? 'O bode está a caminho' : 'Soltar um bode'}</Btn>}
    <Reacts /><div class="row">{d.sab.map((p: string) => <Face p={p} size={40} />)}</div></div></Screen>
}
export function GalinhaShow() {
  const { d } = useGame(), top = d.best === d.who
  useEffect(() => { if (d.m >= 60) { sfx.ok(); confetti(innerWidth / 2, innerHeight * .35, colorOf(d.who as Pid)) } else sfx.bad() }, [])
  return <Screen theme="ceu"><Round /><div class="mid"><Face p={d.who} size={140} /><div class="big"><Num v={d.m} suffix=" m" /></div><h1>{d.m >= 300 ? 'Voou até cansar. Internem.' : d.m < 40 ? 'Caiu igual saco de batata' : top ? 'Recorde da noite, infelizmente' : 'Voou como galinha mesmo'}</h1>
    {!!d.sab.length && <p class="lead">Culpa do bode: {d.sab.map(nameOf).join(', ')}</p>}<Ready /></div></Screen>
}
