import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf, type Pid } from '../../shared/content'
import { Num, Roulette } from '../anim'
import { burst } from '../fx'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Btn, Face, Pick, Ready, Round, Screen, Votes, Waiting, colorOf, others, useGame, useNow } from '../ui'
import { Dial } from './confess'

/* ---------- Voz Anônima ---------- */
export function Voz() {
  const { d, me, view, submit } = useGame()
  return <Screen theme="vermelho"><Round /><p class="lead">{d.q}</p><blockquote>{d.text}</blockquote>
    {d.yours && <p class="secret">Essa é sua. Culpe outra pessoa e faça cara de paisagem.</p>}
    {me ? <Pick list={others(view)} chosen={view.mine} onPick={submit} /> : <Waiting text="Quem escreveu isso?" />}
    {me && view.isIn && <p class="hint">Dá para mudar enquanto faltar gente.</p>}</Screen>
}
export function VozShow() {
  const { d } = useGame()
  return <Screen theme="vermelho"><Round /><div class="mid"><p class="lead">{d.q}</p><blockquote>{d.text}</blockquote><Roulette to={d.author} size={130}><h1>Foi {nameOf(d.author)}</h1>
    <p class="lead">{d.fooled ? `Enganou ${d.fooled} ${d.fooled === 1 ? 'pessoa' : 'pessoas'}.` : 'Não enganou ninguém. Que vergonha.'}</p>
    <div class="row">{Object.entries(d.votes as Record<string, string>).filter(([p]) => p !== d.author).map(([p, v]) => <span class="arrow"><Face p={p} size={36} />→<Face p={v} size={36} /></span>)}</div><Ready /></Roulette></div></Screen>
}
/* ---------- Pavio Curto ---------- */
const Bomb = () => <svg viewBox="0 0 200 220" class="bomb"><path class="wick" d="M118 62q6-34 34-30t30-20" fill="none" stroke="#ffe9b8" stroke-width="7" stroke-linecap="round" /><g class="spark"><path d="M182 0v26M169 13h26M173 4l18 18M191 4l-18 18" stroke="#ffc21a" stroke-width="4" stroke-linecap="round" /></g><rect x="88" y="52" width="44" height="28" rx="5" transform="rotate(12 110 66)" fill="#e8352e" /><circle cx="96" cy="140" r="74" fill="#e8352e" /><path d="M22 140a74 74 0 0 0 148 0z" fill="#b71f1c" /><path d="M48 112q14-32 44-34" fill="none" stroke="#fff3d6" stroke-width="9" stroke-linecap="round" /><text x="96" y="158" text-anchor="middle" font-family="Shrikhand" font-size="38" fill="#ffc21a">24:05</text></svg>
export function Pavio() {
  const { d, me, view, send } = useGame(), t = useNow(120), mine = d.holder === me, wait = d.since - t, drag = useRef<{ x: number; y: number } | null>(null), [pos, setPos] = useState({ x: 0, y: 0 }), [gone, setGone] = useState(false)
  const key = d.holder + d.hops
  useEffect(() => { setGone(false); setPos({ x: 0, y: 0 }); if (mine) { buzz([90, 40, 90]); sfx.whoosh() } }, [key])
  useEffect(() => { // tique em ritmo aleatório: o som não entrega o tempo restante
    let tm: any; const f = () => { if (mine || Math.random() < .3) sfx.tick(); tm = setTimeout(f, 180 + Math.random() * 420) }; f(); return () => clearTimeout(tm)
  }, [mine])
  const pass = (to: string) => { if (gone || now() < d.since) return; setGone(true); sfx.whoosh(); send({ type: 'pass', to, at: view.at }).then(ok => { if (!ok) setGone(false) }) }
  const drop = (e: PointerEvent) => {
    if (!drag.current) return; drag.current = null
    const hit = [...document.querySelectorAll<HTMLElement>('[data-to]')].map(el => { const r = el.getBoundingClientRect(); return { to: el.dataset.to!, d: Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) } }).sort((a, b) => a.d - b.d)[0]
    if (hit && hit.d < 95) pass(hit.to); else setPos({ x: 0, y: 0 })
  }
  return <Screen theme="noite" cls={'nosel pavio ' + (mine ? 'mine' : '')}><Round /><h1 class="q">{d.cat}</h1>
    {mine ? <><div class="targets">{others(view).map(p => <button data-to={p} aria-label={'Jogar para ' + nameOf(p)} onClick={() => pass(p)}><Face p={p} size={72} /><b>{nameOf(p)}</b></button>)}</div>
      <div class="hot" style={{ transform: `translate(${pos.x}px,${pos.y}px)`, opacity: gone ? .25 : 1 }} onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as any).setPointerCapture(e.pointerId) }} onPointerMove={e => { if (drag.current) setPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }) }} onPointerUp={drop} onPointerCancel={() => { drag.current = null; setPos({ x: 0, y: 0 }) }}><Bomb /></div>
      <p class="lead" aria-live="assertive">{wait > 1000 ? `Está com você. Pense rápido: ${Math.ceil(wait / 1000)}` : 'FALA! E joga essa merda em alguém'}</p></>
      : <div class="mid"><div class="held"><Face p={d.holder} size={170} /><div class="small"><Bomb /></div></div><h2>{nameOf(d.holder)} está com a bomba</h2><p class="lead">{d.from === me ? 'Se livrou, hein? Safadeza.' : 'Vai pensando, que já, já sobra para você.'}</p></div>}</Screen>
}
export function PavioShow() {
  const { d, me } = useGame()
  useEffect(() => { sfx.bigBoom(); buzz(d.holder === me ? [400, 80, 400] : 200); for (let i = 0; i < 3; i++) setTimeout(() => burst(innerWidth / 2 + (i - 1) * 60, innerHeight * .3, d.holder, 1.2), i * 160) }, [])
  return <Screen theme="noite"><Round /><div class="mid"><div class="shake"><Face p={d.holder} size={190} /></div><h1>Explodiu com {nameOf(d.holder)}</h1><p class="lead">{d.hops === 0 ? 'Nem chegou a passar. Travou feio.' : `A bomba trocou de mãos ${d.hops} ${d.hops === 1 ? 'vez' : 'vezes'}.`} O resto ganha 60.</p><Ready /></div></Screen>
}
/* ---------- Régua da Verdade ---------- */
export function Regua() {
  const { d, me, view, submit } = useGame(), [v, setV] = useState(50), mine = d.who === me
  return <Screen theme="azul"><Round /><div class="mid"><Face p={d.who} size={120} /><h1 class="q">Que nota {nameOf(d.who)} deu para si?</h1><p class="lead">{d.dial[0]}</p>
    {mine ? <p class="secret">Estão te medindo. Segura essa cara.</p> : me && !view.isIn ? <><Dial v={v} set={setV} lo={d.dial[1]} hi={d.dial[2]} color={colorOf(d.who)} /><Btn onClick={() => submit(v)}>Cravar {v}</Btn></> : null}
    {(mine || !me || view.isIn) && <Waiting text="Palpites chegando" only={view.players.map(p => p.id as string).filter(p => p !== d.who)} />}</div></Screen>
}
export function ReguaShow() {
  const { d } = useGame(), l = Object.entries(d.guesses as Record<string, number>).filter(([p]) => p !== d.who)
  return <Screen theme="azul"><Round /><div class="mid"><Face p={d.who} size={90} /><p class="lead">{d.dial[0]}</p><div class="big"><Num v={d.value} ms={1400} /></div>
    <div class="scale"><i class="truth" style={{ left: d.value + '%' }} />{l.sort((a, b) => a[1] - b[1]).map(([p, v], i) => <span style={{ left: v + '%', top: i % 2 ? '34px' : '-58px' }}><Face p={p} size={40} /><b>{v}</b></span>)}</div>
    <div class="ends"><span>{d.dial[1]}</span><span>{d.dial[2]}</span></div><Ready /></div></Screen>
}
/* ---------- Penetra na Festa ---------- */
export function Penetra() {
  const { d, me, view } = useGame(), [open, setOpen] = useState(false)
  return <Screen theme="verde" cls="nosel"><Round /><div class="mid">
    {me && d.word ? <button class={'card' + (open ? ' open' : '')} onPointerDown={() => { setOpen(true); sfx.tap() }} onPointerUp={() => setOpen(false)} onPointerLeave={() => setOpen(false)} onPointerCancel={() => setOpen(false)} onContextMenu={e => e.preventDefault()}>{open ? <strong>{d.word}</strong> : <><strong>Convite secreto</strong><span>Segure o dedo para ler</span></>}</button> : <h1>Convites entregues</h1>}
    <p class="lead">Nesta ordem, cada pessoa dá uma pista curta em voz alta. Façam duas voltas.</p>
    <ol class="queue">{d.order.map((p: string) => <li><Face p={p} size={52} /><b>{nameOf(p)}</b></li>)}</ol>
    <Ready label="Quero votar" /></div></Screen>
}
export function PenetraVote() {
  const { me, view, submit } = useGame()
  return <Screen theme="verde"><Round /><div class="mid"><h1>Quem é o ser humano sem convite?</h1>{me ? <Pick list={others(view)} chosen={view.mine} onPick={submit} /> : null}<Waiting text="Pode mudar o voto enquanto faltar gente" /></div></Screen>
}
export function PenetraShow() {
  const { d, view } = useGame()
  return <Screen theme="verde"><Round /><div class="mid"><Roulette to={d.penetra} size={130}><h1>{d.caught ? `Pegaram ${nameOf(d.penetra)}` : `${nameOf(d.penetra)} escapou`}</h1>
    <div class="words"><p>O grupo tinha<b>{d.word}</b></p><p>{nameOf(d.penetra)} tinha<b>{d.odd}</b></p></div>
    <div class="tally">{view.players.filter(p => Object.values(d.votes).includes(p.id)).map(p => <p><b>{nameOf(p.id)}</b><Votes votes={d.votes} k={p.id} /></p>)}</div><Ready /></Roulette></div></Screen>
}
/* ---------- Tribunal ---------- */
export function Tribunal() {
  const { d, me, view, submit } = useGame()
  return <Screen theme="rosa"><Round /><div class="mid"><p class="lead">Alguém aqui cometeu o crime de</p><h1>{d.charge}</h1>{me ? <Pick list={others(view)} chosen={view.mine} onPick={submit} verb="Acusar" /> : null}<Waiting text="Aponte o dedo sem dó" /></div></Screen>
}
export function Defesa() {
  const { d, me, submit } = useGame(), mine = d.accused === me
  useEffect(() => { sfx.bell() }, [])
  return <Screen theme="rosa"><Round /><div class="mid"><Face p={d.accused} size={mine ? 90 : 140} /><h1>{mine ? 'A defesa é sua. Fale!' : `${nameOf(d.accused)} tem a palavra`}</h1><p class="lead">Acusação: {d.charge}</p>
    <p class="hint">A defesa precisa usar estas três palavras:</p><div class="evidence">{d.words.map((w: string) => <b>{w}</b>)}</div>{mine ? <Btn onClick={() => submit(true)}>Sem mais, meritíssimos</Btn> : <p class="lead">Escute esse absurdo. Você vota já, já.</p>}</div></Screen>
}
export function Veredito() {
  const { d, me, view, submit } = useGame(), mine = d.accused === me, j = view.players.map(p => p.id as string).filter(p => p !== d.accused)
  return <Screen theme="rosa"><Round /><div class="mid"><Face p={d.accused} size={120} /><h1>{mine ? 'O júri está decidindo' : 'E aí, colou?'}</h1><p class="lead">{d.charge}</p>
    {me && !mine && <div class="two"><Btn kind={view.mine === true ? 'on red' : 'red'} onClick={() => submit(true)}>Culpa</Btn><Btn kind={view.mine === false ? 'on green' : 'green'} onClick={() => submit(false)}>Absolver</Btn></div>}<Waiting text="Júri votando" only={j} /></div></Screen>
}
export function TribunalShow() {
  const { d } = useGame()
  useEffect(() => { sfx.bell(); if (!d.cond) burst(innerWidth / 2, innerHeight * .3, d.accused as Pid, 1.2) }, [])
  return <Screen theme="rosa"><Round /><div class="mid"><div class={'verdict ' + (d.cond ? 'c' : 'a')}><Face p={d.accused} size={190} /><strong>{d.cond ? 'CULPA' : 'ABSOLVIÇÃO'}</strong></div><h1>{d.cond ? `${nameOf(d.accused)} paga a próxima rodada` : `${nameOf(d.accused)} escapou na maior cara de pau`}</h1><p class="lead">{d.guilty} pela culpa, {d.free} pela absolvição</p><Ready /></div></Screen>
}
