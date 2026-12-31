import { render } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import '@fontsource/shrikhand/latin-400.css'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { FULL, GAMES, PEOPLE, QUICK, nameOf, type GameId, type Pid } from '../shared/content'
import { burst, initFx, rocket, setBoom, show, sparks } from './fx'
import { api, now, session, useRoom } from './net'
import { buzz, muted, setMuted, sfx, unlock } from './sound'
import { Num, Pop } from './anim'
import { closeCam, closeMic, loadFace, openCam, openMic, prefetchFace } from './media'
import { Btn, Emblem, Face, Fuse, Game, Ready, Screen, Waiting, useGame, useNow } from './ui'
import { Confess } from './games/confess'
import { Taca, TacaShow, enableTilt } from './games/taca'
import { Meia, MeiaShow } from './games/meia'
import { Retrato, RetratoGuess } from './games/retrato'
import { Galinha, GalinhaShow, Sopro, SoproShow } from './games/mic'
import { Careta, CaretaVote, Seria, SeriaShow } from './games/cam'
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
  useEffect(() => { show(ALL, 5, 500); const t = setInterval(() => { if (!document.hidden) show([ALL[Math.floor(Math.random() * 5)]], 1) }, 1900); return () => clearInterval(t) }, [])
  const create = async () => { setBusy(true); try { enter((await api({ op: 'create' })).code) } catch (e: any) { setErr(e.message); setBusy(false) } }
  return <Screen theme="noite" cls="home"><Clock /><Logo /><p class="lead">Doze jogos, cinco amizades em risco e nenhum adulto responsável.</p>
    <div class="enter"><Btn onClick={create} disabled={busy}>{busy ? 'Abrindo...' : 'Abrir uma sala'}</Btn>
      <form onSubmit={e => { e.preventDefault(); if (code.length === 4) enter(code) }}><input value={code} maxLength={4} placeholder="CÓDIGO" aria-label="Código da sala" autocapitalize="characters" autocomplete="off" onInput={e => setCode((e.target as any).value.toUpperCase().replace(/[^A-Z]/g, ''))} /><Btn type="submit" kind="paper" disabled={code.length < 4}>Entrar</Btn></form>
      {err && <p role="alert">{err}</p>}</div></Screen>
}
function Who({ code, taken, join, watch }: { code: string; taken: string[]; join: (p: Pid, force?: boolean) => void; watch: () => void }) {
  const [ask, setAsk] = useState<Pid | null>(null)
  return <Screen theme="noite"><p class="round">Sala {code}</p><h1>Quem é você nessa zona?</h1>
    <div class="who">{PEOPLE.map(p => <button style={{ '--pc': p.color } as any} class={taken.includes(p.id) ? 'taken' : ''} onClick={e => { burst(e.clientX, e.clientY, p.id, .8); taken.includes(p.id) ? setAsk(p.id) : join(p.id) }}><Emblem p={p.id} /><b>{p.name}</b><i>{taken.includes(p.id) ? 'já entrou' : p.fire}</i></button>)}</div>
    {ask ? <div class="ask"><p>{nameOf(ask)} já entrou em outro celular. É você trocando de aparelho?</p><Btn onClick={() => join(ask, true)}>Sou eu mesmo, entrar</Btn><button class="link" onClick={() => setAsk(null)}>Escolher outra pessoa</button></div>
      : <button class="link" onClick={watch}>Só assistir (bom para a TV)</button>}</Screen>
}
function Lobby() {
  const { view, send, me } = useGame(), [pick, setPick] = useState<GameId[]>(FULL), [ok, setOk] = useState('')
  const url = `${location.origin}/?sala=${view.code}`, n = view.players.length, isIn = (p: string) => view.players.some(x => x.id === p)
  const seen = useRef(n); useEffect(() => { if (n > seen.current) { sfx.ok(); show([view.players.at(-1)!.id], 2) } seen.current = n }, [n])
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: 'Meia-Noite e Cinco', text: `A festa é na sala ${view.code}. Entra aí:`, url }); else { await navigator.clipboard.writeText(url); setOk('Link copiado') } } catch { /* fechou a janela */ }
  }
  return <Screen theme="noite"><Clock /><p class="round">Sua sala</p><div class="code">{view.code}</div><Btn kind="paper" onClick={share}>{ok || 'Mandar o link no grupo'}</Btn>
    <div class="row lobby">{PEOPLE.map(p => <div><Face p={p.id} size={58} off={!isIn(p.id)} /><b>{p.name}</b></div>)}</div>
    {me ? <><div class="seg" role="group" aria-label="Duração"><button class={pick.length === FULL.length ? 'on' : ''} onClick={() => setPick(FULL)}>Noite completa<i>uns 70 min</i></button><button class={pick.join() === QUICK.join() ? 'on' : ''} onClick={() => setPick(QUICK)}>Rapidinha<i>uns 30 min</i></button></div>
      <ul class="menu">{FULL.map(g => <li><button aria-pressed={pick.includes(g)} class={`t-${THEME[g]} ` + (pick.includes(g) ? '' : 'out')} onClick={() => setPick(FULL.filter(x => x === g ? !pick.includes(g) : pick.includes(x)))}><b>{GAMES[g].name}</b><span>{GAMES[g].tag}</span></button></li>)}</ul>
      <div class="sticky"><Btn disabled={n < 3 || !pick.length} onClick={() => send({ type: 'start', lineup: pick })}>{n < 3 ? `Faltam ${3 - n} para começar` : n < 5 ? `Começar com ${n}` : 'Começar a noite'}</Btn></div></> : <p class="lead">Telão ligado. A festa começa nos celulares.</p>}</Screen>
}
function Intro() {
  const { view, d, me, submit } = useGame(), g = GAMES[d.game as GameId]
  const [ask, setAsk] = useState(false)
  useEffect(() => { sfx.intro(); if (d.game === 'seria') loadFace() }, [])
  const ok = async () => { unlock(); setAsk(true)
    if (d.game === 'taca') await enableTilt()
    if (d.game === 'sopro' || d.game === 'galinha') await openMic()
    if (d.game === 'careta' || d.game === 'seria') await openCam()
    setAsk(false); submit(true) }
  return <Screen theme={THEME[d.game as GameId]} cls="intro"><div class="rays" /><p class="round">Jogo {view.step} de {view.total}</p>
    <div class="label"><h1><Pop text={g.name} /></h1><p>{g.tag}</p></div><ol class="how">{g.how.map(h => <li>{h}</li>)}</ol>
    {me && !view.isIn ? <Btn onClick={ok} disabled={ask}>{ask ? 'Aceite a permissão aí' : g.go}</Btn> : <Waiting text="Tem gente lendo as regras bem devagar" />}</Screen>
}
function Board() {
  const { view, d } = useGame(), [up, setUp] = useState(false), max = Math.max(1, ...view.players.map(p => p.score))
  useEffect(() => { const t = setTimeout(() => { setUp(true); sfx.whoosh() }, 350); const w = [...view.players].sort((a, b) => (d.gain[b.id] ?? 0) - (d.gain[a.id] ?? 0))[0]; const u = setTimeout(() => show([w.id], 3), 1500); return () => { clearTimeout(t); clearTimeout(u) } }, [])
  const lead = [...view.players].sort((a, b) => b.score - a.score)
  return <Screen theme="noite"><p class="round">Depois de {view.step} de {view.total}</p><h1>{lead[0].score === lead[1]?.score ? 'Empate. Resolvam no tapa' : `${nameOf(lead[0].id)} está se achando`}</h1>
    <div class="sky">{view.players.map(p => { const v = up ? p.score : p.score - (d.gain[p.id] ?? 0); return <div class="lane" style={{ '--pc': PEOPLE.find(x => x.id === p.id)!.color } as any}><div class="ship" style={{ bottom: `${v / max * 66}%` }}><em>{d.gain[p.id] ? '+' + d.gain[p.id] : ''}</em><Face p={p.id} size={54} /><b><Num v={p.score} from={p.score - (d.gain[p.id] ?? 0)} ms={1500} delay={350} /></b><i /></div><span>{nameOf(p.id)}</span></div> })}</div>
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
function Awards() {
  const { view, d, me, send } = useGame(), l = useMemo(() => [...view.players].sort((a, b) => b.score - a.score), [view.at]), [open, setOpen] = useState(0)
  useEffect(() => { show(l.map(p => p.id), 14, 330); const t = setInterval(() => { if (!document.hidden) show([l[Math.floor(Math.random() * l.length)].id], 1) }, 2600); return () => clearInterval(t) }, [])
  return <Screen theme="noite" cls="awards"><p class="round">A noite é de</p><Face p={l[0].id} size={170} /><h1>{l.filter(p => p.score === l[0].score).map(p => nameOf(p.id)).join(' e ')}</h1><p class="lead">{l[0].score} pontos. Vai ficar insuportável até março.</p>
    <ol class="rank">{l.map((p, i) => <li style={{ '--pc': PEOPLE.find(x => x.id === p.id)!.color } as any}><Face p={p.id} size={64} /><div><b>{d.titles[p.id]?.[0]}</b><span>{nameOf(p.id)}, {p.score} pontos</span><p>{d.titles[p.id]?.[1]}</p></div><em>{i + 1}º</em></li>)}</ol>
    {!!d.wishes.length && <section class="wishes"><h2>As profecias</h2>{d.wishes.map((w: any, i: number) => i < open ? <article key={w.from}><Face p={w.to} size={48} /><p>{w.text}</p><span>de {nameOf(w.from)} para {nameOf(w.to)}</span></article> : null)}
      {open < d.wishes.length ? <Btn kind="paper" onClick={() => { setOpen(open + 1); sfx.ok(); show([d.wishes[open].from], 1) }}>Abrir a de {nameOf(d.wishes[open].to)}</Btn> : <p class="hint">Guarde o link desta sala. As profecias ficam aqui para conferir no fim do ano que vem.</p>}</section>}
    {me && <button class="link" onClick={() => { if (confirm('Voltar para a sala e jogar de novo? Estas profecias serão apagadas quando a próxima noite começar.')) send({ type: 'again', at: view.at }) }}>Jogar outra noite</button>}</Screen>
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
  const r = useRoom(code, sess, why => { session.del(code); if (why === 'missing') leave('Essa sala não existe. Confira o código.'); else { setSess(null); setNote('Outro celular entrou no seu lugar.') } })
  const { view } = r
  const join = async (pid: Pid, force = false) => { unlock(); try { const x = await api({ op: 'join', code, pid, force }); const s = { pid, token: x.token }; session.set(code, s); setNote(''); setSess(s) } catch (e: any) { setNote(e.message === 'taken' ? `${nameOf(pid)} acabou de entrar.` : e.message) } }
  useEffect(() => { let l: any; const f = async () => { try { if (!document.hidden) l = await (navigator as any).wakeLock?.request('screen') } catch { /* sem suporte */ } }; f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); l?.release?.() } }, [sess?.token])
  const game = view?.game; useEffect(() => { if (game !== 'sopro' && game !== 'galinha') closeMic(); if (game !== 'careta' && game !== 'seria') closeCam() }, [game])
  const cam = view?.cam; useEffect(() => { if (cam) prefetchFace() }, [cam])
  const theme = view ? view.game ? view.k === 'board' ? 'noite' : THEME[view.game] : view.k === 'confess' && !view.isIn ? 'papel' : 'noite' : 'noite', prev = useRef(['noite', 'noite'])
  if (prev.current[1] !== theme) prev.current = [prev.current[1], theme]
  if (!view) return <Screen theme="noite"><div class="mid"><p class="lead">{r.offline ? 'Sem conexão. Tentando de novo...' : 'Abrindo a sala...'}</p></div></Screen>
  const toast = r.err || note || (r.offline ? 'Sem conexão. Tentando voltar...' : '')
  if (!sess && !tv) return <>{toast && <div class="toast" role="alert">{toast}</div>}<Who code={code} taken={view.players.map(p => p.id)} join={join} watch={() => { unlock(); setTv(true) }} /></>
  const S = SCREENS[view.k] ?? Lobby
  return <Game.Provider value={{ view, photos: r.photos, send: r.send, photo: r.photo, snap: r.snap }}><Bar />{toast && <div class="toast" role="alert">{toast}</div>}<div class={'stage' + (theme === 'noite' ? ' night' : '')} style={{ '--from': INKS[prev.current[0]] } as any} key={'t' + theme}><S key={view.k === 'hold' || view.k === 'count' ? 'fim' : view.at} /></div></Game.Provider>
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
initFx(); setBoom(() => sfx.boom())
addEventListener('pointerdown', e => {
  unlock()
  // tocar no céu solta o fogo de quem está jogando
  if ((e.target as Element).closest?.('.t-noite') && !(e.target as Element).closest('button,input,label,a,.hot')) {
    const c = new URLSearchParams(location.search).get('sala'), me = c && session.get(c)?.pid
    burst(e.clientX, e.clientY, me || ALL[Math.floor(Math.random() * 5)], .7); sfx.boom()
  }
})
render(<App />, document.getElementById('app')!)
