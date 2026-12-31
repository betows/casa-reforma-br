import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { nameOf, partnerOf, type Pid } from '../../shared/content'
import { Num, Roulette } from '../anim'
import { vozWorth } from '../../shared/engine'
import { burst } from '../fx'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Btn, Face, Pick, Reacts, Ready, Round, Screen, Votes, Waiting, colorOf, others, useGame, useNow } from '../ui'
import { Dial } from './confess'
import { shaken } from './taca'

/** Comentário do jogo quando a jogada foi entre casal. */
const Casal = ({ children }: { children: any }) => <p class="casal">{children}</p>
/** Confissão longa usa letra menor. */
const size = (t: string) => t.length > 75 ? ' long' : t.length > 40 ? ' half' : ''
/* ---------- Voz Anônima ---------- */
export function Voz() {
  const { d, me, view, submit } = useGame(), t = useNow(100) - view.at, words = (d.text ?? '').split(' ') as string[], open = view.isIn || d.yours ? 99 : Math.floor((t - 900) / 11000 * words.length + .6)
  const worth = vozWorth(t), can = !!me && !view.isIn && !(d.kind === 'qual' && d.yours)
  useEffect(() => { if (open > 0 && open <= words.length && !view.isIn && d.kind === 'quem') sfx.tick() }, [Math.min(open, words.length)])
  const side = view.isIn ? <Waiting text="Resposta trancada. Agora finja confiança." only={d.kind === 'qual' ? view.players.map(p => p.id as string).filter(p => p !== d.who) : undefined} /> : null
  return <Screen theme="vermelho"><Round />{can && <div class="worth"><span>Vale</span><b>{worth}</b><i style={{ transform: `scaleX(${(worth - 50) / 110})` }} /></div>}
    {d.kind === 'qual' ? <><Face p={d.who} size={92} /><h1 class="q">{d.yours ? 'Estão fuçando a sua vida' : `Qual destes podres é de ${nameOf(d.who)}?`}</h1><p class="lead">{d.q}</p>
        <div class={"files" + size(d.opts.join("").slice(0, 200).padEnd(1))}>{d.opts.map((o: string, i: number) => <button style={{ '--i': i } as any} disabled={!can} class={view.mine?.v === i ? 'on' : view.isIn ? 'off' : ''} onClick={() => submit(i)}><em>Prova {'ABC'[i]}</em>{o}</button>)}</div>{d.yours && <><p class="secret">Faça cara de quem nunca viu essas frases.</p><Reacts /></>}{side}</>
      : <><p class="lead">{d.q}</p><blockquote class={"tape" + size(d.text)}>{words.map((w, i) => <><span class={i < open ? 'lit' : ''}>{w}</span>{' '}</>)}</blockquote>
        {d.yours && <p class="secret">Essa é sua. Acuse alguém com muita convicção.</p>}{can ? <Pick list={others(view)} onPick={submit} verb="Acusar" /> : side}</>}</Screen>
}
export function VozShow() {
  const { d } = useGame()
  return <Screen theme="vermelho"><Round /><div class="mid"><p class="lead">{d.q}</p><blockquote class={size(d.text)}>{d.text}</blockquote><Roulette to={d.author} size={130}><h1>{d.kind === 'qual' ? `O podre de ${nameOf(d.author)} é esse aí` : `Foi ${nameOf(d.author)}`}</h1>
    <p class="lead">{d.fooled ? `Enganou ${d.fooled} ${d.fooled === 1 ? 'pessoa' : 'pessoas'}.` : 'Não enganou ninguém. Que vergonha.'}</p>
    {(() => { const p = partnerOf(d.author), v = p ? d.votes[p] : undefined; if (!p || v === undefined) return null; return <Casal>{(d.kind === 'qual' ? +v === d.right : v === d.author) ? `${nameOf(p)} reconheceu na hora. Mora junto, sofre junto.` : `${nameOf(p)} não reconheceu ${nameOf(d.author)}. Hoje alguém dorme no sofá.`}</Casal> })()}
    <div class="row">{Object.entries(d.votes as Record<string, string>).filter(([p]) => p !== d.author).map(([p, v]) => d.kind === 'qual' ? <span class={'arrow ' + (+v === d.right ? 'yes' : 'no')}><Face p={p} size={36} />{+v === d.right ? '✓' : '✗'}</span> : <span class="arrow"><Face p={p} size={36} />→<Face p={v} size={36} /></span>)}</div><Ready /></Roulette></div></Screen>
}
/* ---------- Pavio Curto ---------- */
const Bomb = () => <svg viewBox="0 0 200 220" class="bomb"><path class="wick" d="M118 62q6-34 34-30t30-20" fill="none" stroke="#ffe9b8" stroke-width="7" stroke-linecap="round" /><g class="spark"><path d="M182 0v26M169 13h26M173 4l18 18M191 4l-18 18" stroke="#ffc21a" stroke-width="4" stroke-linecap="round" /></g><rect x="88" y="52" width="44" height="28" rx="5" transform="rotate(12 110 66)" fill="#e8352e" /><circle cx="96" cy="140" r="74" fill="#e8352e" /><path d="M22 140a74 74 0 0 0 148 0z" fill="#b71f1c" /><path d="M48 112q14-32 44-34" fill="none" stroke="#fff3d6" stroke-width="9" stroke-linecap="round" /><text x="96" y="158" text-anchor="middle" font-family="Shrikhand" font-size="38" fill="#ffc21a">24:05</text></svg>
const DOING: Record<string, string> = { fio: 'está cortando fio', soco: 'está esmurrando a bomba', fala: 'precisa falar uma bobagem', sacode: 'está sacudindo o celular', conta: 'está fazendo conta', ordem: 'está digitando a senha' }
const WIRES: [string, string][] = [['VERMELHO', '#e8352e'], ['AMARELO', '#ffc21a'], ['AZUL', '#4cb8ff'], ['VERDE', '#3ddc97']]
const shuf = <T,>(a: T[], seed: number) => { const b = [...a]; let x = seed + 7; for (let i = b.length - 1; i > 0; i--) { x = (x * 48271) % 2147483647; const j = x % (i + 1); [b[i], b[j]] = [b[j], b[i]] } return b }
/** Desafio relâmpago para liberar o arremesso. */
function Challenge({ task, seed, cat, win, miss }: { task: string; seed: number; cat: string; win: () => void; miss: () => void }) {
  const [n, setN] = useState(0), [bad, setBad] = useState(0), base = useRef(shaken().n), [live, setLive] = useState(false)
  const hit = (goal: number) => { const k = n + 1; setN(k); buzz(20); sfx.tap(); if (k >= goal) win() }, wrong = () => { setBad(b => b + 1); sfx.bad(); buzz([80, 40, 80]); miss() }
  const wires = useMemo(() => shuf(WIRES, seed), [seed]), pads = useMemo(() => shuf([1, 2, 3, 4, 5, 6], seed), [seed])
  useEffect(() => { if (task !== 'sacode') return; const t = setInterval(() => { const s = shaken(); setLive(s.live); const k = s.n - base.current; setN(o => Math.max(o, k)); if (k >= 7) { clearInterval(t); win() } }, 90); return () => clearInterval(t) }, [task])
  const a = 3 + seed % 7, b = 2 + (seed >> 3) % 8, sum = a + b
  if (task === 'fio') { const want = WIRES[seed % 4], ink = WIRES[(seed % 4 + 1 + seed % 3) % 4]; return <div class={'chal k' + bad}><h2>Corte o fio <b style={{ color: ink[1] }}>{want[0]}</b></h2><div class="wires">{wires.map(w => <button aria-label={'Fio ' + w[0].toLowerCase()} onClick={() => w[0] === want[0] ? win() : wrong()}><svg viewBox="0 0 60 150" preserveAspectRatio="none"><path d="M30 0C5 40 55 60 30 95S20 130 30 150" fill="none" stroke="#06121f" stroke-width="17" /><path d="M30 0C5 40 55 60 30 95S20 130 30 150" fill="none" stroke={w[1]} stroke-width="11" /></svg></button>)}</div></div> }
  if (task === 'soco') return <div class="chal"><h2>Esmurra essa bomba!</h2><button class="punch" onPointerDown={() => hit(12)} style={{ scale: String(1 - n * .025) }} aria-label="Bater na bomba"><Bomb /></button><div class="prog"><i style={{ transform: `scaleX(${n / 12})` }} /></div></div>
  if (task === 'sacode') return <div class="chal"><h2>{live ? 'Sacode, porra!' : 'Risca a tela sem parar!'}</h2><button class="punch wob" onPointerDown={() => { if (!live) hit(10) }} onPointerMove={() => { if (!live && Math.random() < .12) hit(10) }} aria-label="Sacudir"><Bomb /></button><div class="prog"><i style={{ transform: `scaleX(${Math.min(1, n / (live ? 7 : 10))})` }} /></div></div>
  if (task === 'conta') { const opts = shuf([sum, sum + 1 + seed % 2, sum - 2], seed); return <div class={'chal k' + bad}><h2>Quanto é {a} + {b}? Rápido, gênio</h2><div class="pads three">{opts.map(o => <button onClick={() => o === sum ? win() : wrong()}>{o}</button>)}</div></div> }
  if (task === 'ordem') return <div class={'chal k' + bad}><h2>Toque de 1 a 6, em ordem</h2><div class="pads">{pads.map(p => <button class={p <= n ? 'gone' : ''} disabled={p <= n} onClick={() => p === n + 1 ? hit(6) : wrong()}>{p}</button>)}</div></div>
  return <div class="chal"><h2>Fale em voz alta, sem repetir:</h2><h1 class="q">{cat}</h1><Btn onClick={win}>Falei essa merda</Btn></div>
}
export function Pavio() {
  const { d, me, view, send } = useGame(), t = useNow(120), mine = d.holder === me, wait = d.since - t, drag = useRef<{ x: number; y: number } | null>(null), [pos, setPos] = useState({ x: 0, y: 0 }), [gone, setGone] = useState(false), [free, setFree] = useState(false)
  const key = d.holder + d.hops, first = d.hops === 0 && wait > 0
  useEffect(() => { setGone(false); setFree(false); setPos({ x: 0, y: 0 }); if (mine) { buzz([90, 40, 90]); sfx.whoosh() } }, [key])
  useEffect(() => { // tique em ritmo aleatório: o som não entrega o tempo restante
    let tm: any; const f = () => { if (mine || Math.random() < .3) sfx.tick(); tm = setTimeout(f, 160 + Math.random() * 380) }; f(); return () => clearTimeout(tm)
  }, [mine])
  const heat = (d.gas?.length ?? 0) + (d.miss ?? 0), was = useRef(heat), [flare, setFlare] = useState(0)
  useEffect(() => { if (heat > was.current) { setFlare(f => f + 1); sfx.boom() } was.current = heat }, [heat])
  const pass = (to: string) => { if (gone || now() < d.since) return; setGone(true); sfx.whoosh(); buzz(30); send({ type: 'pass', to, at: view.at }).then(ok => { if (!ok) setGone(false) }) }
  const drop = (e: PointerEvent) => {
    if (!drag.current) return; drag.current = null
    const hit = [...document.querySelectorAll<HTMLElement>('[data-to]')].map(el => { const r = el.getBoundingClientRect(); return { to: el.dataset.to!, d: Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) } }).sort((a, b) => a.d - b.d)[0]
    if (hit && hit.d < 95) pass(hit.to); else setPos({ x: 0, y: 0 })
  }
  const gas = !!me && !d.gas?.includes(me)
  return <Screen theme="noite" scroll={mine && free} cls={'nosel pavio ' + (mine ? 'mine' : '')}><Round />{flare > 0 && <div class="flare" key={flare} />}
    {first ? <div class="mid"><div class="held"><Face p={d.holder} size={170} /><div class="small"><Bomb /></div></div><h1>{mine ? 'Começa com você!' : `Começa com ${nameOf(d.holder)}`}</h1><div class="big" key={Math.ceil(wait / 1000)}>{Math.ceil(wait / 1000)}</div></div>
      : mine && !free ? <div class="mid" key={key}><Challenge task={d.task ?? 'fala'} seed={d.seed ?? 0} cat={d.cat} win={() => { sfx.ok(); setFree(true) }} miss={() => send({ type: 'miss', at: view.at })} /></div>
        : mine ? <><h1>Joga em alguém!</h1><div class="targets">{others(view).map(p => <button data-to={p} aria-label={'Jogar para ' + nameOf(p)} onClick={() => pass(p)}><Face p={p} size={76} /><b>{nameOf(p)}</b></button>)}</div>
          <div class="hot" style={{ transform: `translate(${pos.x}px,${pos.y}px)`, opacity: gone ? .25 : 1 }} onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as any).setPointerCapture(e.pointerId) }} onPointerMove={e => { if (drag.current) setPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }) }} onPointerUp={drop} onPointerCancel={() => { drag.current = null; setPos({ x: 0, y: 0 }) }}><Bomb /></div><p class="lead">Arraste a bomba ou toque na vítima</p></>
          : <div class="mid"><div class="held" key={key}><Face p={d.holder} size={170} /><div class="small"><Bomb /></div></div><h1>{nameOf(d.holder)}</h1><p class="lead">{DOING[d.task] ?? 'está com a bomba'}{d.from === me ? '. Se livrou, hein? Covarde.' : '. Vai se preparando.'}</p>
            {me && <Btn kind="red" disabled={!gas} onClick={() => { sfx.boom(); send({ type: 'gas', at: view.at }) }}>{gas ? 'Jogar gasolina' : 'Gasolina gasta'}</Btn>}<Reacts /></div>}</Screen>
}
export function PavioShow() {
  const { d, me } = useGame()
  useEffect(() => { sfx.bigBoom(); buzz(d.holder === me ? [400, 80, 400] : 200); for (let i = 0; i < 3; i++) setTimeout(() => burst(innerWidth / 2 + (i - 1) * 60, innerHeight * .3, d.holder, 1.2), i * 160) }, [])
  return <Screen theme="noite"><Round /><div class="mid"><div class="shake"><Face p={d.holder} size={190} /></div><h1>Explodiu com {nameOf(d.holder)}</h1><p class="lead">{d.hops === 0 ? 'Nem chegou a passar. Travou feio.' : `A bomba trocou de mãos ${d.hops} ${d.hops === 1 ? 'vez' : 'vezes'}.`} {(d.gas?.length ?? 0) > 0 && `Gasolina de ${d.gas.map(nameOf).join(', ')}. `}Quem sobrou ganha 50.</p>{d.from && partnerOf(d.holder) === d.from && <Casal>Quem jogou foi {nameOf(d.from)}. A volta para casa vai ser em silêncio.</Casal>}<Ready /></div></Screen>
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
    <div class="ends"><span>{d.dial[1]}</span><span>{d.dial[2]}</span></div>{(() => { const p = partnerOf(d.who), v = p ? d.guesses[p] : undefined; if (!p || v === undefined) return null; const e = Math.abs(v - d.value); return e <= 8 ? <Casal>{nameOf(p)} acertou quase em cheio. Isso é amor ou vigilância?</Casal> : e >= 25 ? <Casal>{nameOf(p)} errou por {e}. Vocês se conhecem de onde mesmo?</Casal> : null })()}<Ready /></div></Screen>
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
    <p class="hint">A defesa precisa usar estas três palavras:</p><div class="evidence">{d.words.map((w: string) => <b>{w}</b>)}</div>{mine ? <Btn onClick={() => submit(true)}>Sem mais, meritíssimos</Btn> : <><p class="lead">Escute esse absurdo. Você vota já, já.</p><Reacts /></>}</div></Screen>
}
export function Veredito() {
  const { d, me, view, submit } = useGame(), mine = d.accused === me, j = view.players.map(p => p.id as string).filter(p => p !== d.accused)
  return <Screen theme="rosa"><Round /><div class="mid"><Face p={d.accused} size={120} /><h1>{mine ? 'O júri está decidindo' : 'E aí, colou?'}</h1><p class="lead">{d.charge}</p>
    {me && !mine && <div class="two"><Btn kind={view.mine === true ? 'on red' : 'red'} onClick={() => submit(true)}>Culpa</Btn><Btn kind={view.mine === false ? 'on green' : 'green'} onClick={() => submit(false)}>Absolver</Btn></div>}<Waiting text="Júri votando" only={j} /></div></Screen>
}
export function TribunalShow() {
  const { d } = useGame()
  useEffect(() => { sfx.bell(); if (!d.cond) burst(innerWidth / 2, innerHeight * .3, d.accused as Pid, 1.2) }, [])
  return <Screen theme="rosa"><Round /><div class="mid"><div class={'verdict ' + (d.cond ? 'c' : 'a')}><Face p={d.accused} size={190} /><strong>{d.cond ? 'CULPA' : 'ABSOLVIÇÃO'}</strong></div><h1>{d.cond ? `${nameOf(d.accused)} paga a próxima rodada` : `${nameOf(d.accused)} escapou na maior cara de pau`}</h1><p class="lead">{d.guilty} pela culpa, {d.free} pela absolvição</p>{typeof d.par === 'boolean' && <Casal>{d.par ? `${nameOf(partnerOf(d.accused))} votou contra o próprio amor. Frieza.` : `${nameOf(partnerOf(d.accused))} votou pela absolvição. Cumplicidade ou medo de voltar a pé?`}</Casal>}<Ready /></div></Screen>
}
