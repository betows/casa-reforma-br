import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../shared/content'
import { Num, Roulette } from '../anim'
import { camStream, loadFace, smile } from '../media'
import { api, now } from '../net'
import { buzz, sfx } from '../sound'
import { Btn, Emblem, Face, Ready, Round, Screen, Votes, Waiting, colorOf, printSelfie, useGame, useNow } from '../ui'

function useVideo(on: boolean) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { const s = camStream(); if (on && s && ref.current) { ref.current.srcObject = s; ref.current.play().catch(() => {}) } }, [on])
  return ref
}
/* ---------- Imitação Barata ---------- */
export function Careta() {
  const { d, me, view, snap, submit } = useGame(), t = useNow(60), play = !!me && !view.isIn, cam = !!camStream(), v = useVideo(play && cam), done = useRef(false), [flash, setFlash] = useState(false), [img, setImg] = useState('')
  const send = async (b: Blob) => { const s = await printSelfie(b, colorOf(me!)); setImg(s); await snap(s, view.at) }
  const shoot = () => {
    if (done.current) return; done.current = true; setFlash(true); sfx.boom(); buzz(80)
    const e = v.current!, c = document.createElement('canvas'), m = Math.min(e.videoWidth, e.videoHeight)
    if (!m) { submit(false); return }
    c.width = c.height = 480; const x = c.getContext('2d')!; x.translate(480, 0); x.scale(-1, 1); x.drawImage(e, (e.videoWidth - m) / 2, (e.videoHeight - m) / 2, m, m, 0, 0, 480, 480)
    c.toBlob(b => b ? send(b).catch(() => submit(false)) : submit(false), 'image/jpeg', .9)
  }
  useEffect(() => { if (play && cam && t >= d.shot) shoot() }, [t >= d.shot])
  const sec = Math.ceil((d.shot - t) / 1000)
  useEffect(() => { if (play && cam && sec > 0 && sec <= 6) sfx.tick() }, [sec])
  return <Screen theme="menta"><Round /><p class="lead">Faça a cara de quem</p><h1 class="q">{d.face}</h1>
    {!play && !img ? <div class="mid"><Waiting text="Revelando as provas do crime" /></div>
      : img ? <><div class="polaroid"><img src={img} alt="Sua careta" /></div><Waiting text="Ficou horrível. Perfeito." /></>
        : cam ? <><div class={'lens' + (flash ? ' flash' : '')}><video ref={v} muted playsInline autoplay /><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" pathLength={1} style={{ strokeDashoffset: Math.max(0, Math.min(1, 1 - (d.shot - t) / 8000)) }} /></svg></div><h2>{sec > 5 ? 'Segura a careta...' : 'Vai a qualquer momento'}</h2></>
          : <div class="mid"><label class="btn"><span>Abrir a câmera</span><input type="file" accept="image/*" capture="user" onChange={e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f && !done.current) { done.current = true; send(f).catch(() => { done.current = false }) } }} /></label><button class="link" onClick={() => submit(false)}>Não vou passar por isso</button></div>}</Screen>
}
export function CaretaVote({ show }: { show?: boolean }) {
  const { d, me, view, submit } = useGame(), [ph, setPh] = useState<Record<string, string>>({})
  useEffect(() => { let on = true; api({ op: 'photos', code: view.code, face: d.key + ':' }).then(r => { if (on) setPh(Object.fromEntries(Object.entries(r.photos).map(([k, v]) => [k.split(':')[1], v as string]))) }).catch(() => {}); return () => { on = false } }, [])
  const best = d.best?.[0]
  const wall = <div class={'wall n' + d.who.length}>{d.who.map((p: string, i: number) => <button class={'polaroid ' + (show ? d.best.includes(p) ? 'win' : 'lose' : view.mine === p ? 'on' : '')} style={{ '--i': i, '--rot': [-3, 2.4, -1.6, 3.2, -2.2][i] + 'deg' } as any} disabled={show || p === me || !me} aria-label={'Votar em ' + nameOf(p)} onClick={() => submit(p)}>{ph[p] ? <img src={ph[p]} alt={'Careta de ' + nameOf(p)} /> : <span class="blank"><Emblem p={p as any} /></span>}<b>{nameOf(p)}</b>{show && <Votes votes={d.votes} k={p} />}</button>)}</div>
  return <Screen theme="menta" cls="tight"><Round /><p class="lead">Quem melhor fez a cara de quem</p><h1 class="q">{d.face}</h1>
    {show ? best ? <div class="mid"><Roulette to={best} size={90}><h2>{d.best.map(nameOf).join(' e ')} {d.best.length > 1 ? 'precisam' : 'precisa'} de ajuda</h2>{wall}<Ready /></Roulette></div> : <div class="mid">{wall}<Ready /></div> : <>{wall}<Waiting text="Vote na cara mais convincente" /></>}</Screen>
}
/* ---------- Cara de Enterro ---------- */
export function Seria() {
  const { d, me, view, submit } = useGame(), t = useNow(100), play = !!me && !view.isIn, cam = !!camStream(), v = useVideo(play && cam), full = d.until - d.start
  const [m, setM] = useState<{ s: number | null; ready: boolean; bad: boolean }>({ s: 0, ready: false, bad: false }), sent = useRef(false), out = useRef(false)
  const end = (ms: number, laughed: boolean) => { if (sent.current) return; sent.current = true; out.current = laughed; if (laughed) { sfx.bad(); buzz([300, 60, 300]) } else sfx.ok(); submit(ms) }
  useEffect(() => {
    if (!play || !cam) return
    let stop = false, tm: any, base = .08, seen = 0, acc = 0, last = 0
    loadFace().then(f => {
      if (stop) return; if (!f) return setM({ s: 0, ready: false, bad: true })
      const loop = () => {
        if (stop) return
        const e = v.current
        if (e && e.readyState >= 2) {
          let s: number | null = null; try { s = smile(f, e) } catch { /* quadro perdido */ }
          const n = now(), dt = last ? Math.min(250, n - last) : 0; last = n
          // antes de começar, aprende a boca neutra da pessoa
          if (n < d.start && s !== null && s < .5) { base = (base * seen + s) / (seen + 1); seen = Math.min(30, seen + 1) }
          const k = s === null ? null : Math.max(0, Math.min(1, (s - base) / .42))
          acc = k !== null && k >= 1 && n > d.start ? acc + dt : Math.max(0, acc - dt * 2)
          setM({ s: k, ready: true, bad: false })
          if (acc > 280) return end(Math.max(0, Math.round(n - d.start)), true)
        }
        tm = setTimeout(loop, 70)
      }
      loop()
    })
    return () => { stop = true; clearTimeout(tm) }
  }, [play, cam])
  useEffect(() => { if (play && t >= d.until) end(full, false) }, [t >= d.until])
  const i = Math.floor((t - d.start) / 5000), line = d.lines[Math.max(0, Math.min(d.lines.length - 1, i))], pre = t < d.start, sec = Math.ceil((d.start - t) / 1000)
  useEffect(() => { if (!pre) sfx.bell() }, [i, pre])
  const lost = view.isIn && view.mine < full
  return <Screen theme="luto" cls="wake"><div class="row">{view.players.map(p => <span class={'mourn' + (p.done && t < d.until ? ' dead' : '')}><Face p={p.id} size={48} /></span>)}</div>
    {pre ? <div class="mid"><h1>Cara séria em {sec}</h1><p class="lead">Olhe para a câmera e fique com a boca parada. O jogo está decorando a sua cara de tédio.</p></div>
      : <div class="mid line" key={i}><p class="lead">{line.p === me ? 'Leia em voz alta, sem rir:' : `${nameOf(line.p)} vai ler:`}</p><blockquote>{line.text}</blockquote></div>}
    {play && cam && <div class="mouth"><div class={'lens small' + (m.s !== null && m.s > .6 ? ' warn' : '')}><video ref={v} muted playsInline autoplay /></div>
      <div class="meter"><b>{m.bad ? 'Detector fora do ar: vale a honra' : !m.ready ? 'Ligando o detector...' : m.s === null ? 'Cadê a sua cara?' : m.s > .6 ? 'TÁ RINDO!' : 'Riso'}</b><span><i style={{ transform: `scaleX(${m.s ?? 0})` }} /></span></div></div>}
    {play ? <button class="link" disabled={pre} onClick={() => end(Math.max(0, Math.round(now() - d.start)), true)}>Ri. Me enterrem.</button> : <h2>{lost ? 'Você riu. Agora faça os outros rirem.' : me ? 'Sobreviveu. Sem alma, mas sobreviveu.' : ''}</h2>}</Screen>
}
export function SeriaShow() {
  const { d } = useGame(), l = Object.entries(d.res as Record<string, number>).sort((a, b) => a[1] - b[1]), first = l[0]
  if (!first || first[1] >= d.full) return <Screen theme="luto"><div class="mid"><h1>Ninguém riu. Vocês estão bem?</h1><Ready /></div></Screen>
  return <Screen theme="luto"><div class="mid"><p class="lead">Primeira pessoa a rir igual hiena</p><Roulette to={first[0]}><h1>{nameOf(first[0])}</h1><div class="bars">{[...l].reverse().map(([p, v], i) => <div><Face p={p} size={44} /><i style={{ '--k': v / d.full, '--pc': colorOf(p), animationDelay: i * 110 + 'ms' } as any} /><b>{v >= d.full ? 'zerou' : <Num v={Math.round(v / 1000)} suffix=" s" />}</b></div>)}</div><Ready /></Roulette></div></Screen>
}
