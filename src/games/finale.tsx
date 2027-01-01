import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { GAMES, type Pid } from '../../shared/content'
import { nameOf } from '../cast'
import type { Moment } from '../../shared/engine'
import { Num, Pop } from '../anim'
import { confetti, money, show } from '../fx'
import { api } from '../net'
import { buzz, sfx } from '../sound'
import { Btn, Emblem, Face, Screen, colorOf, useGame, useNow } from '../ui'
import { Work } from './retrato'

const reais = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
const LAST = ['levou a lanterna e ainda tropeçou nela', 'quase não passou vergonha', 'subiu no pódio de penetra', 'ficou no quase, que é pior']
const pick = <T,>(a: T[], n: number) => a[Math.abs(n) % a.length]

/* ---------- Cerimônia ---------- */
export function Awards() {
  const { view, d, me } = useGame(), l = useMemo(() => [...view.players].sort((a, b) => b.score - a.score), [view.at])
  const win = l.filter(p => p.score === l[0].score), tail = l.slice(Math.max(2, win.length)).reverse()
  const t = useNow(150) - view.at, tReveal = 3500 + tail.length * 2600, tWin = tReveal + 5200
  // quem abre o link depois vai direto ao resultado
  const [late] = useState(t > tWin + 4000), [recap, setRecap] = useState(late && !me), [open, setOpen] = useState(late ? 99 : 0), [busy, setBusy] = useState(false)
  const stage = late || t >= tWin ? 99 : t < 3500 ? -1 : Math.floor((t - 3500) / 2600)
  useEffect(() => {
    if (stage === 99) { if (!late) { sfx.bigBoom(); buzz([80, 40, 80, 40, 400]) } if (view.prize) money(); win.forEach(p => confetti(innerWidth / 2, innerHeight * .35, colorOf(p.id), 90)); show(win.map(p => p.id), 10, 380) }
    else if (stage >= 0 && stage < tail.length) { sfx.bad(); buzz(60) }
  }, [Math.min(stage, 99) === 99 ? 99 : Math.min(stage, tail.length)])
  const duel = stage !== 99 && stage >= tail.length, beat = Math.floor(t / Math.max(110, 420 - (t - tReveal) / 14))
  useEffect(() => { if (duel) sfx.tick() }, [duel && beat])
  if (recap) return <Recap close={() => setRecap(false)} ranking={l} />
  if (stage < 99) return <Screen theme="noite"><div class="mid">
    {stage < 0 ? <><h1><Pop text={view.prize ? `E os ${reais(view.prize)} vão para...` : 'E quem ganhou foi...'} /></h1><p class="lead">Do pior para o menos pior. Sem choro.</p></>
      : !duel ? <div class="fall" key={stage}><Face p={tail[stage].id} size={190} /><h1>{l.length - stage}º: {nameOf(tail[stage].id)}</h1><p class="lead">{tail[stage].score} pontos, {pick(LAST, stage)}.</p></div>
        : <><h1>Sobrou essa gente</h1><div class="duel">{l.slice(0, Math.max(2, win.length)).map((p, i, a) => <div class={beat % a.length === i ? 'lit' : ''}><Face p={p.id} size={130} /><b>{nameOf(p.id)}</b></div>)}</div><p class="lead">{view.prize ? 'Alguém sai daqui com o dinheiro. O resto paga o gelo.' : 'Não vale dinheiro. Vale encher o saco por um ano.'}</p></>}</div></Screen>
  const again = async () => { setBusy(true); try { location.href = '/?sala=' + (await api({ op: 'create' })).code } catch { setBusy(false) } }
  return <Screen theme="noite" cls="awards" scroll><p class="round">O topo da noite, segundo a matemática</p><div class="row">{win.map(p => <Face p={p.id} size={win.length > 1 ? 120 : 180} />)}</div><h1>{win.map(p => nameOf(p.id)).join(' e ')}</h1>
    <div class="cheque"><span>Vale</span><b>{view.prize ? reais(view.prize / win.length) : 'Respeito'}</b><span>{!view.prize ? 'Não paga boleto, mas aquece o coração' : win.length > 1 ? 'para cada, ou tudo no par ou ímpar' : 'O resto do grupo que se vire com o Pix'}</span></div>
    <p class="lead">{l[0].score} pontos. Vai ficar insuportável até março.</p>
    <Btn onClick={() => { sfx.whoosh(); setRecap(true) }}>Ver a retrospectiva</Btn>
    <ol class="rank">{l.map((p, i) => <li style={{ '--pc': colorOf(p.id) } as any}><Face p={p.id} size={64} /><div><b>{d.titles[p.id]?.[0]}</b><span>{nameOf(p.id)}, <Num v={p.score} ms={1400} delay={i * 90} /> pontos</span><p>{d.titles[p.id]?.[1]}</p></div><em>{l.findIndex(x => x.score === p.score) + 1}º</em></li>)}</ol>
    {!!d.wishes.length && <section class="wishes"><h2>As profecias</h2>{d.wishes.slice(0, open).map((w: any) => <article key={w.from}><Face p={w.to} size={48} /><p>{w.text}</p><span>de {nameOf(w.from)} para {nameOf(w.to)}</span></article>)}
      {open < d.wishes.length ? <Btn kind="paper" onClick={() => { setOpen(open + 1); sfx.ok(); show([d.wishes[open].from], 1) }}>Abrir a de {nameOf(d.wishes[open].to)}</Btn> : <p class="hint">Guarde o link desta sala. As profecias e a retrospectiva ficam aqui para cobrar no fim do ano que vem.</p>}</section>}
    {me && <button class="link" disabled={busy} onClick={again}>Abrir outra sala para mais uma noite</button>}</Screen>
}

/* ---------- Retrospectiva em stories ---------- */
type Slide = { theme: string; ms?: number; body: ComponentChildren }
function build(log: Moment[], faces: Record<string, string>, ranking: { id: string; score: number }[], prize: number): Slide[] {
  const of = <K extends Moment['t']>(t: K) => log.filter((m): m is Extract<Moment, { t: K }> => m.t === t), out: Slide[] = []
  const add = (theme: string, body: ComponentChildren, ms = 6500) => out.push({ theme, body, ms })
  const N = (p: string) => nameOf(p)
  add('noite', <><h1 class="huge"><Pop text="A noite em que ninguém prestou" /></h1><div class="row">{ranking.map(p => <Face p={p.id} size={62} />)}</div><p class="lead">Um documentário baseado em fatos lamentáveis.</p></>, 5500)
  const spill = of('taca')[0]
  if (spill) add('amarelo', <><p class="lead">Tudo começou com uma taça cheia e uma pessoa sem coordenação.</p><Face p={spill.who} size={170} /><h1>{N(spill.who)} terminou com {spill.v}%</h1><p class="lead">{spill.v < 40 ? 'O chão agradece e pede mais uma.' : 'E ainda assim foi o pior resultado. Que grupo sóbrio.'}</p></>)
  const voz = [...of('voz')].sort((a, b) => b.fooled - a.fooled)
  voz.slice(0, 4).forEach((v, i) => add('vermelho', <><p class="lead">{v.q}</p><blockquote class={v.text.length > 75 ? 'long' : v.text.length > 40 ? 'half' : ''}>{v.text}</blockquote><Face p={v.who} size={120} /><h1>{N(v.who)}, meu povo</h1><p class="lead">{v.fooled ? `Enganou ${v.fooled}. ` : 'Todo mundo sabia. '}{pick(['O grupo nunca mais será o mesmo.', 'A terapia começa segunda.', 'Isso ficou gravado. Sinto muito.', 'E falou isso por livre e espontânea vontade.'], i)}</p></>, 8000))
  const hens = [...of('galinha')].sort((a, b) => b.v - a.v)
  if (hens[0]) add('ceu', <><p class="lead">Aí a gente achou que era boa ideia gritar com uma galinha.</p><Face p={hens[0].who} size={150} /><h1>{N(hens[0].who)} berrou por <Num v={hens[0].v} ms={1600} delay={500} suffix=" m" /></h1>{hens.length > 1 && <p class="lead">Já a galinha de {N(hens.at(-1)!.who)} caiu em {hens.at(-1)!.v} m e pediu demissão.</p>}</>)
  const booms = of('boom'), n: Record<string, number> = {}; booms.forEach(b => { n[b.who] = (n[b.who] ?? 0) + 1 })
  booms.slice(0, 3).forEach((b, i) => add('noite', <><p class="lead">O tema era fácil:</p><h1 class="q">{b.cat}</h1><div class="shake"><Face p={b.who} size={180} /></div><h1>{N(b.who)} travou e explodiu</h1><p class="lead">{n[b.who] > 1 ? `Aconteceu ${n[b.who]} vezes. Não aprende.` : pick([`Depois de ${b.hops} passadas, sobrou para quem merecia.`, 'O cérebro pediu para sair mais cedo.', 'Segundos de silêncio pela criatividade.'], i)}</p></>, 5500))
  of('careta').forEach(c => {
    const best = c.best[0], img = (p: string) => faces[`${c.key}:${p}`], ord = [...c.who].sort((a, b) => +c.best.includes(b) - +c.best.includes(a))
    add('menta', <><p class="lead">Pedimos a cara de quem</p><h1 class="q">{c.face}</h1><div class="wall album">{ord.map((p, i) => <div class={'polaroid' + (c.best.includes(p) ? ' win' : '')} style={{ '--i': i, '--rot': [-4, 3, -2, 5, -3][i] + 'deg' } as any}>{img(p) ? <img src={img(p)} alt={'Careta de ' + N(p)} /> : <span class="blank"><Emblem p={p as Pid} /></span>}<b>{N(p)}</b></div>)}</div>{best && <h2>{c.best.map(N).join(' e ')}: talento ou pedido de socorro?</h2>}</>, 9000)
  })
  const late = [...of('meia')].sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0]
  if (late) add('breu', <><p class="lead">Bastava contar até {late.target}.</p><Face p={late.who} size={150} /><h1>{N(late.who)} errou por {(Math.abs(late.v) / 1000).toFixed(1).replace('.', ',')} s</h1><p class="lead">{late.v < 0 ? 'Vive no futuro. Ansiedade tem nome.' : 'Ainda está em novembro.'}</p></>)
  of('arte').forEach((a, i) => add('papel', <><p class="lead">Acervo permanente do Louvre do Paraguai</p><Work s={a.strokes} /><h1 class="q">{a.cap}</h1><p class="by"><Face p={a.who} size={40} /> {N(a.who)}, {a.ok ? `${a.ok} ${a.ok === 1 ? 'pessoa entendeu' : 'pessoas entenderam'}` : pick(['ninguém entendeu', 'a perícia segue sem respostas', 'nem quem desenhou entendeu'], i)}</p></>, 7500))
  const lung = of('sopro')[0]
  if (lung) add('laranja', <><Face p={lung.who} size={170} /><h1>{N(lung.who)} apagou <Num v={lung.v} ms={1600} delay={400} /> velas</h1><p class="lead">O bolo ficou incomível. Era cuspe de ponta a ponta.</p></>)
  of('penetra').forEach(p => add('verde', <><p class="lead">Todo mundo falando de</p><h1>{p.word}</h1><Face p={p.who} size={150} /><h2>E {N(p.who)}, na maior inocência, falando de {p.odd}</h2><p class="lead">{p.caught ? 'Foi expulsão imediata.' : 'E ninguém percebeu. Parabéns aos detetives.'}</p></>))
  const laugh = of('riso')[0]
  if (laugh) add('luto', laugh.all ? <><h1>Ninguém riu no enterro</h1><p class="lead">Um grupo de psicopatas, conforme suspeitávamos.</p></> : <><p class="lead">Era só ficar sério.</p><Face p={laugh.who} size={170} /><h1>{N(laugh.who)} aguentou {Math.max(1, Math.round(laugh.v / 1000))} {Math.round(laugh.v / 1000) > 1 ? 'segundos' : 'segundo'}</h1><p class="lead">Proibimos a entrada em velórios.</p></>)
  of('juri').forEach(j => add('rosa', <><p class="lead">Acusação: {j.charge}</p><div class={'verdict ' + (j.cond ? 'c' : 'a')}><Face p={j.who} size={180} /><strong>{j.cond ? 'CULPA' : 'ABSOLVIÇÃO'}</strong></div><h1>{N(j.who)}, {j.guilty} a {j.free}</h1><p class="lead">A defesa usou as palavras {j.words.join(', ')}. {j.cond ? 'Não ajudou.' : 'E funcionou, vergonhosamente.'}</p></>, 7000))
  const race = of('placar')
  if (race.length > 1) add('noite', <Race steps={race} prize={prize} />, 2200 + race.length * 1100)
  const best = ranking.filter(p => p.score === ranking[0].score)
  add('noite', <><p class="lead">E no fim, contra todas as expectativas...</p><div class="row">{best.map(p => <Face p={p.id} size={150} />)}</div><h1 class="huge">{best.map(p => N(p.id)).join(' e ')}</h1><div class="cheque"><span>Levou</span><b>{prize ? reais(prize / best.length) : 'A honra'}</b><span>e a amizade, por enquanto</span></div></>, 9000)
  return out
}
/** Corrida: os rostos avançam pela pista a cada jogo. */
function Race({ steps, prize }: { steps: Extract<Moment, { t: 'placar' }>[]; prize: number }) {
  const [i, setI] = useState(0), s = steps[i], M = Math.max(1, ...Object.values(steps.at(-1)!.scores))
  useEffect(() => { if (i >= steps.length - 1) return; const t = setTimeout(() => { setI(i + 1); sfx.tick() }, 1050); return () => clearTimeout(t) }, [i])
  return <><p class="lead">{prize ? `A corrida pelos ${reais(prize)}` : 'A corrida pela honra'}</p><h1 class="q" key={i}>{GAMES[s.game].name}</h1><div class="race">{Object.keys(s.scores).map(p => <div><i style={{ '--pc': colorOf(p), transform: `scaleX(${.12 + s.scores[p] / M * .88})` } as any} /><span style={{ left: `calc((100% - 3.4rem) * ${.12 + s.scores[p] / M * .88} - 52px)` }}><Face p={p} size={52} /></span><b>{s.scores[p]}</b></div>)}</div></>
}
function Recap({ close, ranking }: { close: () => void; ranking: { id: string; score: number }[] }) {
  const { d, view, photos } = useGame(), [faces, setFaces] = useState<Record<string, string> | null>(null), [i, setI] = useState(0), [hold, setHold] = useState(false), [msg, setMsg] = useState('')
  const down = useRef(0), bar = useRef<HTMLElement>(null), el = useRef(0)
  const key = (d.log as Moment[]).find((m): m is Extract<Moment, { t: 'careta' }> => m.t === 'careta')?.key.split('.')[0]
  useEffect(() => { if (!key) return setFaces({}); api({ op: 'photos', code: view.code, face: key + '.' }).then(r => setFaces(r.photos)).catch(() => setFaces({})) }, [])
  const slides = useMemo(() => faces ? build(d.log, faces, ranking, view.prize) : [], [faces]), s = slides[i], end = i === slides.length - 1
  const go = (n: number) => { if (n < 0 || n >= slides.length) return; el.current = 0; setI(n); sfx.whoosh() }
  useEffect(() => { el.current = 0; if (s && end) { if (view.prize) money(30); confetti(innerWidth / 2, innerHeight / 3, colorOf(ranking[0].id)) } }, [i, !!s])
  useEffect(() => {
    if (!s) return
    let r = 0, last = performance.now()
    const f = (t: number) => { if (!hold && !document.hidden) el.current += t - last; last = t; const k = Math.min(1, el.current / s.ms!); if (bar.current) bar.current.style.transform = `scaleX(${k})`; if (k >= 1) { if (!end) return go(i + 1) } r = requestAnimationFrame(f) }
    r = requestAnimationFrame(f); return () => cancelAnimationFrame(r)
  }, [i, hold, !!s])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [i, slides])
  if (!s) return <Screen theme="noite"><div class="mid"><h1>Rebobinando a vergonha...</h1></div></Screen>
  const save = async () => { setMsg('Montando...'); try { setMsg(await poster(ranking, d.titles, photos, view.prize)) } catch { setMsg('Não deu para gerar a imagem.') } }
  return <div class="recap"><div class="segs">{slides.map((_, k) => <span key={k}><i ref={k === i ? bar as any : undefined} key={k === i ? 'on' : 'off'} style={{ transform: `scaleX(${k < i ? 1 : 0})` }} /></span>)}</div><button class="ico x" aria-label="Fechar a retrospectiva" onClick={close}>✕</button>
    <div class={'reel' + (hold ? ' hold' : '')} onPointerDown={e => { if ((e.target as Element).closest('button')) return; down.current = Date.now(); setHold(true) }} onPointerUp={e => { setHold(false); if (!down.current) return; const tap = Date.now() - down.current < 260; down.current = 0; if (tap) go(e.clientX < innerWidth * .33 ? i - 1 : i + 1) }} onPointerCancel={() => { setHold(false); down.current = 0 }} onContextMenu={e => e.preventDefault()}>
      <Screen key={i} theme={s.theme} cls="nosel slide"><div class="mid">{s.body}{end && <><Btn onClick={save}>{msg || 'Salvar o pôster da noite'}</Btn><button class="link" onClick={() => go(0)}>Ver de novo</button></>}</div></Screen></div></div>
}
/** Pôster vertical com a classificação, para mandar no grupo. */
async function poster(rank: { id: string; score: number }[], titles: Record<string, [string, string]>, photos: Record<string, string>, prize: number) {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!
  await document.fonts.load('80px Shrikhand')
  x.fillStyle = '#e8352e'; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, 520); x.fillStyle = '#f04c40'
  for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-130, -2000); x.lineTo(130, -2000); x.fill() } x.restore()
  x.textAlign = 'center'; const T = (t: string, y: number, s: number, col: string, max = 960) => { x.font = `${s}px Shrikhand`; x.fillStyle = col; x.fillText(t, W / 2, y, max) }
  T('Meia-Noite e Cinco', 150, 92, '#ffc21a')
  const face = async (p: string, cx: number, cy: number, r: number) => {
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#0a1c2e'; x.fill(); x.clip()
    if (photos[p]) { const im = new Image(); im.src = photos[p]; await im.decode(); x.drawImage(im, cx - r, cy - r, r * 2, r * 2) } else { x.strokeStyle = colorOf(p as Pid); x.lineWidth = r * .1; for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .3, cy + Math.sin(a) * r * .3); x.lineTo(cx + Math.cos(a) * r * .75, cy + Math.sin(a) * r * .75); x.stroke() } }
    x.restore(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.lineWidth = r * .08; x.strokeStyle = colorOf(p as Pid); x.stroke()
  }
  const win = rank.filter(p => p.score === rank[0].score); for (let i = 0; i < win.length; i++) await face(win[i].id, W / 2 + (i - (win.length - 1) / 2) * 360, 510, win.length > 1 ? 160 : 260)
  T(win.map(p => nameOf(p.id)).join(' e '), 920, 130, '#fff3d6'); T(prize ? `levou ${reais(prize / win.length)}` : 'levou a noite', 1010, 64, '#ffc21a')
  const gap = Math.min(144, 800 / rank.length), q = gap / 144; let y = 1130; for (const p of rank) {
    x.fillStyle = '#fff3d6'; x.fillRect(70, y - 60 * q, W - 140, 126 * q); await face(p.id, 150, y + 3 * q, 48 * q); x.textAlign = 'left'; x.fillStyle = '#0a1c2e'; x.font = `${46 * q}px Shrikhand`; x.fillText(nameOf(p.id), 225, y); x.font = `700 ${36 * q}px "Barlow Condensed"`; x.fillText(titles[p.id]?.[0] ?? '', 225, y + 44 * q, 520); x.textAlign = 'right'; x.font = `${54 * q}px Shrikhand`; x.fillText(String(p.score), W - 100, y + 20 * q); x.textAlign = 'center'; y += gap
  }
  const blob = await new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error()), 'image/png')), f = new File([blob], 'meia-noite-e-cinco.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch { /* fechou a janela */ } return 'Salvar o pôster da noite' }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'Pôster salvo'
}
