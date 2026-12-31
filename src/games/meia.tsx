import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../shared/content'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Face, Ready, Round, Screen, Waiting, useFit, useGame, useNow } from '../ui'

const LIES = ['JÁ!', 'Agora, vai!', 'Dorme não', 'Quase', 'Perdeu!', 'Ainda não', 'Certeza, animal?', 'Vai, medroso']
const TRICK: Record<string, [string, string]> = {
  some: ['O relógio vai sumir', 'Os números apagam no meio. Continue contando na cabeça.'],
  corre: ['O relógio bebeu', 'No meio ele fica bêbado e acelera. Ignore e siga o seu ritmo.'],
  caos: ['O relógio vai te xingar', 'Os números somem e ele começa a gritar mentira. Não caia.'],
}
const el0 = (start: number, t: number) => t >= start
export function Meia() {
  const { d, me, view, submit } = useGame(), t = useNow(50), [tap, setTap] = useState<number | null>(null), done = useRef(false), mode = d.mode === 'mente' ? 'corre' : d.mode
  const fit = useFit(el0(d.start, t))
  const zero = d.start + d.target * 1000, left = zero - t, el = t - d.start
  const go = (v: number | null) => { if (done.current) return; done.current = true; setTap(v); submit(v) }
  useEffect(() => { if (me && !view.isIn && left < -6500) go(null) }, [left < -6500])
  const vis = el < d.hide * 1000, sec = Math.floor(el / 1000), drunk = Math.ceil(d.target - d.hide - (el / 1000 - d.hide) * 1.7)
  useEffect(() => { if (el >= 0 && vis) sfx.tick() }, [sec, vis])
  useEffect(() => { if (el >= 0 && !vis && left > -3000) { sfx.bad(); buzz(50) } }, [vis])
  if (!me || view.isIn || done.current) return <Screen theme="breu"><div class="mid">{tap !== null ? <h1>Toque registrado</h1> : <h1>Contando no escuro</h1>}<p class="lead">Faça cara de nada. Tem gente contando nos dedos ainda.</p><Waiting /></div></Screen>
  if (el < 0) return <Screen theme="breu"><Round /><div class="mid"><h1>{TRICK[mode][0]}</h1><p class="lead">{TRICK[mode][1]}</p><p class="lead"><b>Toque quando der {d.target} segundos.</b></p><div class="big bump" key={Math.ceil(-el / 1000)}>{Math.ceil(-el / 1000)}</div><p class="hint">para começar</p></div></Screen>
  const show = vis ? String(Math.ceil(left / 1000)) : mode === 'corre' && drunk > 0 ? String(drunk) : mode === 'caos' ? LIES[(sec * 5 + d.target) % LIES.length] : '?'
  return <button ref={fit} class={'screen t-breu blind ' + (vis ? 'ok' : 'm-' + mode + ' s' + sec % 3)} onPointerDown={() => { if (el > 1000) { buzz(40); sfx.boom(); go(Math.round(now() - zero)) } }}>
    <Round /><div class="dialno"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" />{vis && <circle class="arc" cx="100" cy="100" r="92" pathLength={1} style={{ strokeDashoffset: Math.min(1, el / (d.target * 1000)) }} />}</svg><strong key={show} class={show.length > 2 ? 'word' : ''}>{show}</strong></div>
    <p class="lead">{vis ? 'Decore o ritmo...' : mode === 'corre' ? 'Relógio bêbado. Não confie nele.' : mode === 'caos' ? 'É mentira dele. Conta na cabeça!' : 'Continua contando na cabeça!'}</p><p class="hint">Toque em qualquer lugar no zero, aos {d.target} segundos</p></button>
}
export function MeiaShow() {
  const { d } = useGame(), l = Object.entries(d.err as Record<string, number>).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))
  const M = Math.max(1500, ...l.map(x => Math.abs(x[1])))
  return <Screen theme="breu"><Round /><div class="mid"><h1>{l[0] ? `${nameOf(l[0][0])} errou por ${(Math.abs(l[0][1]) / 1000).toFixed(2).replace('.', ',')} s` : 'Ninguém tocou. Vocês dormiram?'}</h1>
    <div class="line"><i /><span>cedo</span><span>meia-noite</span><span>tarde</span></div>
    <div class="taps">{l.map(([p, v]) => <div><span style={{ left: `${50 + v / M * 32}%` }}><Face p={p} size={44} /></span><b>{v > 0 ? '+' : ''}{(v / 1000).toFixed(2).replace('.', ',')}</b></div>)}</div><Ready /></div></Screen>
}
