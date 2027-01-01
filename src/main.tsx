import { render } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import '@fontsource/shrikhand/latin-400.css'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { FULL, GAMES, MAX_NAME, PEOPLE, PRIZES, QUICK, type GameId, type Pid } from '../shared/content'
import type { View } from '../shared/engine'
import { nameOf, setCast } from './cast'
import { burst, initFx, setBoom, show, sparks } from './fx'
import { api, now, session, useRoom } from './net'
import { buzz, muted, setMuted, sfx, unlock } from './sound'
import { Num, Pop } from './anim'
import { closeCam, closeMic, loadFace, openCam, openMic, prefetchFace } from './media'
import { Btn, Emblem, Face, Flying, Fuse, Game, Ready, Screen, Waiting, useGame, useNow } from './ui'
import { Confess } from './games/confess'
import { Taca, TacaShow, enableTilt } from './games/taca'
import { Meia, MeiaShow } from './games/meia'
import { Retrato, RetratoGuess } from './games/retrato'
import { Galinha, GalinhaShow, Sopro, SoproShow } from './games/mic'
import { Careta, CaretaVote, Seria, SeriaShow } from './games/cam'
import { Awards } from './games/finale'
import { Defesa, Pavio, PavioShow, Penetra, PenetraShow, PenetraVote, Regua, ReguaShow, Tribunal, TribunalShow, Veredito, Voz, VozShow } from './games/social'

const THEME: Record<GameId, string> = { taca: 'amarelo', voz: 'vermelho', pavio: 'noite', regua: 'azul', meia: 'breu', retrato: 'papel', penetra: 'verde', tribunal: 'rosa', sopro: 'laranja', galinha: 'ceu', careta: 'menta', seria: 'luto' }
const INKS: Record<string, string> = { noite: '#0a1c2e', breu: '#05090f', vermelho: '#e8352e', amarelo: '#ffc21a', azul: '#2456e6', verde: '#0b7f57', rosa: '#f58fb0', papel: '#f7e3b8', laranja: '#ff8a1f', ceu: '#7fd0ea', menta: '#9be3c1', luto: '#cfc8b8' }
const ALL = PEOPLE.map(p => p.id)
const Logo = () => <h1 class="logo"><span><Pop text="Meia-Noite" /></span><small>e</small><span><Pop text="Cinco" delay={380} /></span></h1>

/** Quanto falta para a virada de verdade, no relógio do celular. */
function untilNewYear() {
  const d = new Date(), y = new Date(d.getFullYear() + 1, 0, 1), ms = +y - +d
  if (ms > 36 * 3600e3) return null
  const s = Math.floor(ms / 1000), z = (n: number) => String(n).padStart(2, '0')
  return `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)} para ${y.getFullYear()}`
}
const Clock = () => { useNow(1000); const t = untilNewYear(); return t ? <p class="clock">{t}</p> : null }

function Home({ enter, note }: { enter: (code: string) => void; note: string }) {
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(note)
  useEffect(() => { show(ALL, 5, 500); const t = setInterval(() => { if (!document.hidden) show([ALL[Math.floor(Math.random() * ALL.length)]], 1) }, 1900); return () => clearInterval(t) }, [])
  useEffect(() => { if (new URLSearchParams(location.search).has('teste')) create(true) }, [])
  const create = async (test = false) => { setBusy(true); try { enter((await api({ op: 'create', test })).code) } catch (e: any) { setErr(e.message); setBusy(false) } }
  return <Screen theme="noite" cls="home"><Clock /><Logo /><p class="lead">Doze jogos no celular, de 3 a 8 pessoas, muitas amizades em risco e nenhum adulto responsável.</p>
    <div class="enter"><Btn onClick={() => create()} disabled={busy}>{busy ? 'Abrindo...' : 'Abrir uma sala'}</Btn>
      <form onSubmit={e => { e.preventDefault(); if (code.length === 4) enter(code) }}><input value={code} maxLength={4} placeholder="CÓDIGO" aria-label="Código da sala" autocapitalize="characters" autocomplete="off" onInput={e => setCode((e.target as any).value.toUpperCase().replace(/[^A-Z]/g, ''))} /><Btn type="submit" kind="paper" disabled={code.length < 4}>Entrar</Btn></form>
      <button class="link" onClick={() => create(true)} disabled={busy}>Treinar com robôs</button>
      {err && <p role="alert">{err}</p>}</div></Screen>
}
function Who({ code, here, join, watch }: { code: string; here: View['players']; join: (o: { pid?: Pid; name?: string; force?: boolean }) => Promise<void>; watch: () => void }) {
  const real = here.filter(p => !p.bot), free = PEOPLE.filter(p => !real.some(x => x.id === p.id))
  const [name, setName] = useState(() => localStorage.getItem('nome') ?? ''), [fire, setFire] = useState<Pid | null>(null), [back, setBack] = useState(false), [busy, setBusy] = useState(false)
  const mine = free.find(p => p.id === fire)?.id ?? free[0]?.id, full = !free.length
  const enter = async (o: Parameters<typeof join>[0]) => { setBusy(true); await join(o); setBusy(false) }
  return <Screen theme="noite" scroll><p class="round">Sala {code}</p><h1>Quem é você nessa zona?</h1>
    {back ? <><p class="lead">Toque no seu nome para voltar ao seu lugar neste celular.</p><div class="who">{real.map(p => <button disabled={busy} onClick={() => enter({ pid: p.id, force: true })}><Emblem p={p.id} /><b>{p.name}</b></button>)}</div><button class="link" onClick={() => setBack(false)}>Entrar como pessoa nova</button></>
      : full ? <p class="lead">A sala encheu: cabem 8 pessoas.</p>
        : <form class="signup" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n) return; localStorage.setItem('nome', n); enter({ pid: mine, name: n }) }}>
          <input class="namebox" value={name} maxLength={MAX_NAME} placeholder="Seu nome" aria-label="Seu nome" autocomplete="off" autocapitalize="words" enterkeyhint="done" onInput={e => setName((e.target as HTMLInputElement).value)} />
          <p class="hint">Escolha o seu fogo de artifício</p>
          <div class="fires" role="radiogroup" aria-label="Fogo de artifício">{PEOPLE.map(p => { const t = real.find(x => x.id === p.id); return <button type="button" role="radio" aria-checked={mine === p.id} aria-label={p.fire} style={{ '--pc': p.color } as any} disabled={!!t} class={mine === p.id ? 'on' : ''} onClick={e => { setFire(p.id); sfx.tap(); burst(e.clientX, e.clientY, p.id, .8) }}><Emblem p={p.id} /><i>{t ? t.name : p.fire}</i></button> })}</div>
          <Btn type="submit" disabled={!name.trim() || busy}>{busy ? 'Entrando...' : 'Entrar na festa'}</Btn></form>}
    {!!real.length && !back && <button class="link" onClick={() => setBack(true)}>Já estava na sala? Voltar ao meu lugar</button>}
    <button class="link" onClick={watch}>Só assistir (bom para a TV)</button></Screen>
}
function Lobby() {
  const { view, send, me } = useGame(), [pick, setPick] = useState<GameId[]>(FULL), [ok, setOk] = useState('')
  const url = `${location.origin}/?sala=${view.code}`, n = view.players.length
  const before = useRef(view.players.map(p => p.id)); useEffect(() => { const fresh = view.players.filter(p => !before.current.includes(p.id)); if (fresh.length) { sfx.ok(); show(fresh.map(p => p.id), 2) } before.current = view.players.map(p => p.id) }, [n])
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: 'Meia-Noite e Cinco', text: `A festa é na sala ${view.code}. Entra aí:`, url }); else { await navigator.clipboard.writeText(url); setOk('Link copiado') } } catch { /* fechou a janela */ }
  }
  const mins = (base: number, each: number) => `uns ${Math.round((base + each * Math.max(3, n)) / 5) * 5} min`
  return <Screen theme="noite" scroll><Clock /><p class="round">Sua sala</p><div class="code">{view.code}</div><Btn kind="paper" onClick={share}>{ok || 'Mandar o link no grupo'}</Btn>
    <div class="row lobby">{view.players.map(p => <span key={p.id}><Face p={p.id} size={62} /><b>{p.name}</b></span>)}{Array.from({ length: Math.max(0, 3 - n) }, () => <span class="empty"><u>?</u><b>vazio</b></span>)}</div>
    {view.test && <p class="hint">Sala de teste: você joga e os robôs completam o grupo.</p>}
    {me ? <><div class="seg" role="group" aria-label="Duração"><button class={pick.length === FULL.length ? 'on' : ''} onClick={() => setPick(FULL)}>Noite completa<i>{mins(30, 8)}</i></button><button class={pick.join() === QUICK.join() ? 'on' : ''} onClick={() => setPick(QUICK)}>Rapidinha<i>{mins(10, 4)}</i></button></div>
      <div class="seg four" role="group" aria-label="Prêmio">{PRIZES.map(v => <button class={view.prize === v ? 'on' : ''} aria-pressed={view.prize === v} onClick={() => send({ type: 'prize', v, at: view.at })}>{v ? `R$ ${v}` : 'Só honra'}</button>)}</div>
      <ul class="menu">{FULL.map(g => <li><button aria-pressed={pick.includes(g)} class={`t-${THEME[g]} ` + (pick.includes(g) ? '' : 'out')} onClick={() => setPick(FULL.filter(x => x === g ? !pick.includes(g) : pick.includes(x)))}><b>{GAMES[g].name}</b><span>{GAMES[g].tag}</span></button></li>)}</ul>
      <button class="link" onClick={() => send({ type: 'leave', at: view.at })}>Sair e trocar meu nome</button>
      <div class="sticky"><Btn disabled={n < 3 || !pick.length} onClick={() => send({ type: 'start', lineup: pick })}>{n < 3 ? `Falta${n === 2 ? '' : 'm'} ${3 - n} para começar` : `Começar com ${n} pessoas`}</Btn></div></> : <p class="lead">Telão ligado. A festa começa nos celulares.</p>}</Screen>
}
function Intro() {
  const { view, d, me, submit } = useGame(), g = GAMES[d.game as GameId]
  const [ask, setAsk] = useState(false)
  useEffect(() => { sfx.intro(); if (d.game === 'seria') loadFace() }, [])
  const ok = async () => { unlock(); setAsk(true)
    if (d.game === 'taca') await enableTilt()
    if (d.game === 'pavio') await enableTilt()
    if (d.game === 'sopro' || d.game === 'galinha') await openMic()
    if (d.game === 'careta' || d.game === 'seria') await openCam()
    setAsk(false); submit(true) }
  return <Screen theme={THEME[d.game as GameId]} cls="intro"><div class="rays" /><p class="round">Jogo {view.step} de {view.total}</p>
    <div class="label"><h1 style={{ fontSize: `min(6.4rem, 17vw, ${140 / Math.max(...g.name.split(' ').map(w => w.length))}vw)` }}><Pop text={g.name} /></h1><p>{g.tag}</p></div><ol class="how">{g.how.map(h => <li>{h}</li>)}</ol>
    {me && !view.isIn ? <Btn onClick={ok} disabled={ask}>{ask ? 'Aceite a permissão aí' : g.go}</Btn> : <Waiting text="Tem gente lendo as regras bem devagar" />}</Screen>
}
function Board() {
  const { view, d } = useGame(), [up, setUp] = useState(false), max = Math.max(1, ...view.players.map(p => p.score))
  useEffect(() => { const t = setTimeout(() => { setUp(true); sfx.whoosh() }, 350); const w = [...view.players].sort((a, b) => (d.gain[b.id] ?? 0) - (d.gain[a.id] ?? 0))[0]; const u = setTimeout(() => show([w.id], 3), 1500); return () => { clearTimeout(t); clearTimeout(u) } }, [])
  const lead = [...view.players].sort((a, b) => b.score - a.score)
  return <Screen theme="noite"><p class="round">Depois de {view.step} de {view.total}</p><h1>{lead[0].score === lead[1]?.score ? 'Empate. Resolvam no tapa' : `${nameOf(lead[0].id)} está se achando`}</h1>
    <div class="sky">{view.players.map(p => { const v = up ? p.score : p.score - (d.gain[p.id] ?? 0); return <div class="lane" style={{ '--pc': PEOPLE.find(x => x.id === p.id)!.color } as any}><div class="ship" style={{ bottom: `calc((100% - 146px) * ${v / max})` }}><em>{d.gain[p.id] ? '+' + d.gain[p.id] : ''}</em><Face p={p.id} size={54} /><b><Num v={p.score} from={p.score - (d.gain[p.id] ?? 0)} ms={1500} delay={350} /></b><i /></div><span>{nameOf(p.id)}</span></div> })}</div>
    {d.next && <p class="lead">A seguir: {GAMES[d.next as GameId].name}</p>}<Ready /></Screen>
}
function Hold() {
  const { view, d, me, send } = useGame(), count = view.k === 'count', t = useNow(100), [on, setOn] = useState(false)
  const n = Math.max(0, Math.ceil(((view.end ?? 0) - t) / 1000) - 1), pressed = useRef(false), at = useRef(view.at); at.current = view.at
  // a etapa muda com o dedo ainda na tela, então o aviso é reenviado
  useEffect(() => { if (pressed.current && view.k === 'hold') send({ type: 'hold', on: true, at: view.at }) }, [view.at])
  useEffect(() => { if (count) { n ? sfx.bell() : sfx.bigBoom(); buzz(60) } }, [n, count])
  const set = (v: boolean) => { if (pressed.current === v) return; pressed.current = v; setOn(v); if (me) send({ type: 'hold', on: v, at: at.current }) }
  useEffect(() => { const up = () => set(false); addEventListener('pointerup', up); addEventListener('pointercancel', up); return () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up) } }, [])
  useEffect(() => { if (on) { const i = setInterval(() => sparks(innerWidth / 2, innerHeight * .72), 60); return () => clearInterval(i) } }, [on])
  return <Screen theme="noite" cls="nosel hold"><div class="mid">{count ? <div class="count" key={n}>{n || 'Já!'}</div> : <><h1>{d.broke ? `${nameOf(d.broke)} soltou, caralho! De novo` : 'O ano novo emperrou'}</h1><p class="lead">Só desemperra se todo mundo segurar junto até o zero. Quem soltar paga mico.</p></>}
    <div class="row">{view.players.map(p => <Face p={p.id} size={56} off={!count && !d.on[p.id]} />)}</div></div>
    {me && <button class={'grip' + (on ? ' on' : '')} onPointerDown={() => { unlock(); set(true) }} onContextMenu={e => e.preventDefault()}>{on ? 'Não solte!' : 'Segure aqui'}</button>}</Screen>
}
const SCREENS: Record<string, any> = {
  lobby: Lobby, confess: Confess, intro: Intro, board: Board, hold: Hold, count: Hold, awards: Awards,
  'taca.play': Taca, 'taca.show': TacaShow, 'voz.guess': Voz, 'voz.show': VozShow, 'pavio.play': Pavio, 'pavio.show': PavioShow,
  'regua.guess': Regua, 'regua.show': ReguaShow, 'meia.play': Meia, 'meia.show': MeiaShow, 'retrato.draw': Retrato,
  'retrato.guess': RetratoGuess, 'retrato.show': () => <RetratoGuess show />, 'penetra.talk': Penetra, 'penetra.vote': PenetraVote, 'penetra.show': PenetraShow,
  'sopro.play': Sopro, 'sopro.show': SoproShow, 'galinha.play': Galinha, 'galinha.show': GalinhaShow, 'careta.snap': Careta, 'careta.vote': CaretaVote, 'careta.show': () => <CaretaVote show />, 'seria.play': Seria, 'seria.show': SeriaShow,
  'tribunal.vote': Tribunal, 'tribunal.def': Defesa, 'tribunal.verdict': Veredito, 'tribunal.show': TribunalShow,
}
function Bar() {
  const { view, send, me } = useGame(), [open, setOpen] = useState(false), [m, setM] = useState(muted)
  const playing = !['lobby', 'awards'].includes(view.k)
  return <header class="bar"><Fuse /><button class="ico" aria-label={m ? 'Ligar som' : 'Desligar som'} onClick={() => { setMuted(!m); setM(!m) }}>{m ? '🔇' : '🔊'}</button>
    {me && playing && <button class="ico" aria-label="Opções" aria-expanded={open} onClick={() => setOpen(!open)}>•••</button>}
    {open && playing && <div class="pop"><button onClick={() => { setOpen(false); send({ type: 'skip', at: view.at }) }}>Encerrar esta etapa agora</button>{view.game && <button onClick={() => { setOpen(false); send({ type: 'skipGame', at: view.at }) }}>Pular este jogo</button>}<p>Vale para todo mundo. Use se alguém sumiu.</p></div>}</header>
}
function Room({ code, leave }: { code: string; leave: (note: string) => void }) {
  const [sess, setSess] = useState(() => session.get(code)), [tv, setTv] = useState(false), [note, setNote] = useState('')
  const r = useRoom(code, sess, why => { session.del(code); if (why === 'missing') leave('Essa sala não existe. Confira o código.'); else setSess(null) })
  const { view } = r
  if (view) setCast(view.players)
  const join = async (o: { pid?: Pid; name?: string; force?: boolean }) => { unlock(); try { const x = await api({ op: 'join', code, ...o }); const n = { pid: x.pid, token: x.token }; session.set(code, n); setNote(''); setSess(n) } catch (e: any) { setNote(e.message); setTimeout(() => setNote(''), 4000) } }
  useEffect(() => { let l: any; const f = async () => { try { if (!document.hidden) l = await (navigator as any).wakeLock?.request('screen') } catch { /* sem suporte */ } }; f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); l?.release?.() } }, [sess?.token])
  const game = view?.game; useEffect(() => { if (game !== 'sopro' && game !== 'galinha') closeMic(); if (game !== 'careta' && game !== 'seria') closeCam() }, [game])
  const cam = view?.cam; useEffect(() => { if (cam) prefetchFace() }, [cam])
  const theme = view ? view.game ? view.k === 'board' ? 'noite' : THEME[view.game] : view.k === 'confess' && !view.isIn ? 'papel' : 'noite' : 'noite', prev = useRef<[string, string, number]>(['noite', 'noite', 0])
  if (view && prev.current[1] !== theme) prev.current = [prev.current[1], theme, view.at]
  const phase = view?.at; useEffect(() => { scrollTo(0, 0) }, [phase])
  if (!view) return <Screen theme="noite"><div class="mid"><p class="lead">{r.offline ? 'Sem conexão. Tentando de novo...' : 'Abrindo a sala...'}</p></div></Screen>
  const toast = r.err || note || (r.offline ? 'Sem conexão. Tentando voltar...' : '')
  if (!sess && !tv && view.k !== 'awards') return <>{toast && <div class="toast" role="alert">{toast}</div>}<Who code={code} here={view.players} join={join} watch={() => { unlock(); setTv(true) }} /></>
  const S = SCREENS[view.k] ?? Lobby
  return <Game.Provider value={{ view, photos: r.photos, send: r.send, photo: r.photo, snap: r.snap }}><Bar /><Flying />{toast && <div class="toast" role="alert">{toast}</div>}<div class={'stage' + (prev.current[2] === view.at ? ' iris' : '') + (theme === 'noite' ? ' night' : '')} style={{ '--from': INKS[prev.current[0]] } as any} key={'t' + theme}><S key={view.k === 'hold' || view.k === 'count' ? 'fim' : view.at} /></div></Game.Provider>
}
/** Surpresa: se a virada de verdade acontecer durante o jogo, ele para e comemora. */
function Midnight() {
  const [y, setY] = useState(0)
  useEffect(() => {
    let was = new Date().getFullYear()
    const t = setInterval(() => { const n = new Date().getFullYear(); if (n === was + 1) { setY(n); sfx.bigBoom(); buzz([300, 100, 300, 100, 600]); show(ALL, 26, 420); setTimeout(() => setY(0), 14000) } was = n }, 250)
    return () => clearInterval(t)
  }, [])
  return y ? <div class="midnight" role="alert" onClick={() => setY(0)}><p>Pausa. Larga o celular e abraça alguém.</p><strong>{y}</strong></div> : null
}
function App() {
  const [code, setCode] = useState(() => (new URLSearchParams(location.search).get('sala') ?? '').toUpperCase().slice(0, 4)), [note, setNote] = useState('')
  const enter = (c: string) => { unlock(); history.replaceState(null, '', '/?sala=' + c); setNote(''); setCode(c) }
  return <><Midnight />{code ? <Room key={code} code={code} leave={n => { history.replaceState(null, '', '/'); setNote(n); setCode('') }} /> : <Home enter={enter} note={note} />}</>
}
// o Safari ignora user-scalable=no; isto impede o zoom de pinça e de toque duplo
for (const e of ['gesturestart', 'dblclick']) document.addEventListener(e, x => x.preventDefault(), { passive: false })
initFx(); setBoom(() => sfx.boom())
addEventListener('pointerdown', e => {
  unlock()
  // tocar no céu solta o fogo de quem está jogando
  if ((e.target as Element).closest?.('.t-noite') && !(e.target as Element).closest('button,input,label,a,.hot')) {
    const c = new URLSearchParams(location.search).get('sala'), me = c && session.get(c)?.pid
    burst(e.clientX, e.clientY, me || ALL[Math.floor(Math.random() * ALL.length)], .7); sfx.boom()
  }
})
render(<App />, document.getElementById('app')!)
