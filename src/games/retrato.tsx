import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../shared/content'
import type { Stroke } from '../../shared/engine'
import { now } from '../net'
import { sfx } from '../sound'
import { Btn, Face, Ready, Round, Screen, Votes, Waiting, useGame } from '../ui'

const INKS = ['#0a1c2e', '#e8352e', '#ffc21a', '#2456e6', '#0b7f57', '#f58fb0', '#fffaf0'], NAMES = ['tinta', 'vermelho', 'amarelo', 'azul', 'verde', 'rosa', 'borracha']
function paint(cv: HTMLCanvasElement, ss: Stroke[], upto = Infinity) {
  const x = cv.getContext('2d')!, k = cv.width / 500; let n = 0
  x.fillStyle = INKS[6]; x.fillRect(0, 0, cv.width, cv.height); x.lineCap = x.lineJoin = 'round'
  for (const s of ss) {
    x.strokeStyle = INKS[s.c]; x.lineWidth = s.w * k; x.beginPath(); x.moveTo(s.p[0] * k, s.p[1] * k); x.lineTo(s.p[0] * k + .1, s.p[1] * k)
    for (let i = 2; i < s.p.length; i += 2) { if (n++ > upto) break; x.lineTo(s.p[i] * k, s.p[i + 1] * k) }
    x.stroke(); if (n > upto) return false
  }
  return true
}
export function Retrato() {
  const { d, me, view, submit } = useGame(), ref = useRef<HTMLCanvasElement>(null), ss = useRef<Stroke[]>([]), cur = useRef(false), sent = useRef(false)
  const [c, setC] = useState(0), [w, setW] = useState(7), [, re] = useState(0)
  const send = () => { if (sent.current) return; sent.current = true; submit(ss.current); re(x => x + 1) }
  const play = me && d.subject && !view.isIn && !sent.current
  useEffect(() => {
    if (!play) return
    paint(ref.current!, ss.current)
    const t = setInterval(() => { if (now() >= d.until) send() }, 200); return () => clearInterval(t)
  }, [!!play])
  if (!play) return <Screen theme="papel"><div class="mid"><h1>Ateliê fechado</h1><p class="lead">O Louvre já pediu para não receber isso.</p><Waiting text="Tem gente achando que é Da Vinci" /></div></Screen>
  const at = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(), f = (v: number) => Math.max(0, Math.min(500, Math.round(v))); return [f((e.clientX - r.left) / r.width * 500), f((e.clientY - r.top) / r.height * 500)] }
  return <Screen theme="papel" cls="nosel draw" scroll><h1 class="q">Desenhe {nameOf(d.subject)} {d.scene}</h1>
    <canvas ref={ref} width={1000} height={1000} class="sheet" aria-label="Área de desenho"
      onPointerDown={e => { ref.current!.setPointerCapture(e.pointerId); cur.current = true; ss.current.push({ c, w: c === 6 ? 30 : w, p: at(e) }); paint(ref.current!, ss.current) }}
      onPointerMove={e => { if (!cur.current) return; const p = at(e), q = ss.current.at(-1)!.p; if (Math.hypot(p[0] - q[q.length - 2], p[1] - q[q.length - 1]) < 4) return; q.push(...p); paint(ref.current!, ss.current) }}
      onPointerUp={() => { cur.current = false; re(x => x + 1) }} onPointerCancel={() => { cur.current = false }} />
    <div class="inks">{INKS.map((k, i) => <button aria-label={NAMES[i]} class={c === i ? 'on' : ''} style={{ background: k }} onClick={() => setC(i)}>{i === 6 ? '⌫' : ''}</button>)}</div>
    <div class="tools"><button class="link" onClick={() => setW(w === 7 ? 18 : 7)}>{w === 7 ? 'Traço fino' : 'Traço grosso'}</button><button class="link" onClick={() => { ss.current.pop(); paint(ref.current!, ss.current); sfx.tap() }}>Desfazer</button><Btn onClick={send} disabled={!ss.current.length}>Pronto</Btn></div></Screen>
}
export function Work({ s }: { s: Stroke[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { let n = 0, r = 0; const tot = s.reduce((a, x) => a + x.p.length / 2, 0), step = Math.max(2, tot / 110); const f = () => { if (!ref.current) return; n += step; if (!paint(ref.current!, s, n)) r = requestAnimationFrame(f) }; f(); return () => cancelAnimationFrame(r) }, [])
  return <div class="frame"><canvas ref={ref} width={800} height={800} /></div>
}
export function RetratoGuess({ show }: { show?: boolean }) {
  const { d, me, view, submit } = useGame(), mine = d.artist === me
  return <Screen theme="papel" cls="tight"><Round /><Work key={d.artist} s={d.strokes} /><p class="by"><Face p={d.artist} size={34} /> Obra de {nameOf(d.artist)}</p>
    <div class="opts">{d.options.map((o: string, i: number) => <button disabled={show || mine || !me} class={(show ? i === d.right ? 'right' : 'wrong' : view.mine === i ? 'on' : '')} onClick={() => submit(i)}>{o}{show && <Votes votes={d.votes} k={i} />}</button>)}</div>
    {show ? <Ready /> : mine ? <p class="lead">Estão julgando essa desgraça. Não explique nada.</p> : <Waiting text="Escolha a legenda. Dá para mudar enquanto faltar gente." only={view.players.map(p => p.id as string).filter(p => p !== d.artist)} />}</Screen>
}
