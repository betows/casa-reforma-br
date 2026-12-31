import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../../shared/content'
import { now } from '../net'
import { buzz, sfx } from '../sound'
import { Face, Ready, Round, Screen, Waiting, useGame, useNow } from '../ui'

const LIES = ['JÁ!', 'Agora, vai!', 'Passou...', 'Dorme não', 'Quase', 'Certeza, animal?', 'Perdeu!', 'Ainda não']
export function Meia() {
  const { d, me, view, submit } = useGame(), t = useNow(50), [tap, setTap] = useState<number | null>(null), done = useRef(false)
  const zero = d.start + d.target * 1000, left = zero - t, el = t - d.start
  const go = (v: number | null) => { if (done.current) return; done.current = true; setTap(v); submit(v) }
  useEffect(() => { if (me && !view.isIn && left < -6500) go(null) }, [left < -6500])
  const vis = el < d.hide * 1000, sec = Math.floor(el / 1000)
  useEffect(() => { if (el >= 0 && vis) sfx.tick() }, [sec, vis])
  if (!me || view.isIn || done.current) return <Screen theme="breu"><div class="mid">{tap !== null ? <h1>Toque registrado</h1> : <h1>Contando no escuro</h1>}<p class="lead">Faça cara de nada. Tem gente contando nos dedos ainda.</p><Waiting /></div></Screen>
  let show = ''
  if (el < 0) show = 'Prepare-se'
  else if (vis) show = String(Math.ceil(left / 1000))
  else if (d.mode === 'mente') show = String(Math.max(1, Math.ceil(d.target - d.hide - (el / 1000 - d.hide) * 1.55 + Math.sin(sec * 2.4) * 1.6)))
  else if (d.mode === 'caos') show = LIES[(sec * 5 + d.target) % LIES.length]
  return <button class={'screen t-breu blind ' + (!vis && el > 0 ? 'm-' + d.mode + ' s' + sec % 3 : '')} onPointerDown={() => { if (el > 1000) { buzz(40); sfx.boom(); go(Math.round(now() - zero)) } }}>
    <Round /><strong class={show.length > 2 ? 'word' : ''}>{show}</strong><p class="lead">Toque em qualquer lugar quando chegar no zero ({d.target} segundos)</p></button>
}
export function MeiaShow() {
  const { d } = useGame(), l = Object.entries(d.err as Record<string, number>).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))
  const M = Math.max(1500, ...l.map(x => Math.abs(x[1])))
  return <Screen theme="breu"><Round /><div class="mid"><h1>{l[0] ? `${nameOf(l[0][0])} errou por ${(Math.abs(l[0][1]) / 1000).toFixed(2).replace('.', ',')} s` : 'Ninguém tocou. Vocês dormiram?'}</h1>
    <div class="line"><i /><span>cedo</span><span>meia-noite</span><span>tarde</span></div>
    <div class="taps">{l.map(([p, v]) => <div><span style={{ left: `${50 + v / M * 32}%` }}><Face p={p} size={44} /></span><b>{v > 0 ? '+' : ''}{(v / 1000).toFixed(2).replace('.', ',')}</b></div>)}</div><Ready /></div></Screen>
}
