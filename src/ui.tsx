import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import { PEOPLE, nameOf, type Pid } from '../shared/content'
import type { View } from '../shared/engine'
import { now, type Send } from './net'
import { buzz, sfx } from './sound'

export type Ctx = { view: View; photos: Record<string, string>; send: Send; photo: (d: string) => Promise<boolean>; snap: (d: string, at: number) => Promise<boolean> }
export const Game = createContext<Ctx>(null as any)
export const useGame = () => {
  const c = useContext(Game), { view } = c
  return { ...c, d: view.d as any, me: view.me, submit: (v: any) => { sfx.tap(); buzz(12); return c.send({ type: 'in', v, at: view.at }) } }
}
export const colorOf = (p: string) => PEOPLE.find(x => x.id === p)?.color ?? '#fff'

const RAYS: Record<Pid, [number, number, number]> = { roberto: [16, 20, 44], jesus: [12, 12, 46], mariane: [7, 16, 45], nathan: [10, 26, 36], isadora: [9, 18, 45] }
/** Emblema de fogos da pessoa, usado enquanto não há selfie. */
export function Emblem({ p }: { p: Pid }) {
  const [n, a, b] = RAYS[p], c = colorOf(p)
  return <svg viewBox="-50 -50 100 100" class="emblem"><rect x="-50" y="-50" width="100" height="100" fill="#0a1c2e" />
    <g stroke={c} stroke-width={p === 'mariane' ? 8 : 4.5} stroke-linecap="round" fill="none">
      {Array.from({ length: n }, (_, i) => {
        const t = i / n * Math.PI * 2 - Math.PI / 2, u = t + (p === 'isadora' ? .7 : 0), x = Math.cos, y = Math.sin
        return <path d={p === 'jesus' ? `M${x(t) * a} ${y(t) * a}Q${x(t) * 36} ${y(t) * 36} ${x(t) * 38} ${y(t) * 34 + 14}` : `M${x(t) * a} ${y(t) * a}L${x(u) * b * .82} ${y(u) * b * .82}`} />
      })}
      {p === 'nathan' && <ellipse rx="44" ry="13" transform="rotate(-22)" stroke="#fff3d6" stroke-width="4" />}
    </g><circle r={p === 'nathan' ? 15 : 7} fill={p === 'nathan' ? c : '#fff3d6'} /></svg>
}
export function Face({ p, size = 56, off }: { p: string; size?: number; off?: boolean }) {
  const { photos } = useContext(Game) ?? { photos: {} as Record<string, string> }
  return <span class={'face' + (off ? ' off' : '')} style={{ width: size + 'px', height: size + 'px', '--pc': colorOf(p) } as any}>
    {photos?.[p] ? <img src={photos[p]} alt={nameOf(p)} draggable={false} /> : <Emblem p={p as Pid} />}</span>
}
export const Btn = ({ children, onClick, disabled, kind = '', type }: { children: ComponentChildren; onClick?: () => void; disabled?: boolean; kind?: string; type?: string }) =>
  <button type={(type ?? 'button') as any} class={'btn ' + kind} disabled={disabled} onClick={onClick}><span>{children}</span></button>

export function useNow(ms = 100) {
  const [, f] = useState(0)
  useEffect(() => { const t = setInterval(() => f(x => x + 1), ms); return () => clearInterval(t) }, [ms])
  return now()
}
/** Cronômetro em forma de pavio queimando. */
export function Fuse() {
  const { view } = useContext(Game), t = useNow(150), w = useRef(0)
  if (view.end === null) return <div class="fuse" />
  const left = Math.max(0, view.end - t), k = Math.min(1, left / Math.max(1, view.end - view.at)), s = Math.ceil(left / 1000)
  if (s !== w.current) { w.current = s; if (s <= 5 && s > 0 && !view.k.endsWith('show') && !['board', 'intro', 'meia.play', 'count'].includes(view.k)) sfx.tick() }
  if (view.k === 'meia.play') return <div class="fuse" />
  return <div class={'fuse' + (s <= 5 ? ' hot' : '')} role="timer"><i style={{ width: k * 100 + '%' }}><b /></i><em>{s > 99 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s}</em></div>
}
/** Quem já respondeu. */
export function Waiting({ text = 'Esperando o resto da turma', only }: { text?: string; only?: string[] }) {
  const { view } = useContext(Game), l = view.players.filter(p => !only || only.includes(p.id))
  return <div class="waiting"><div class="row">{l.map(p => <Face p={p.id} size={44} off={!p.done} />)}</div><p>{text}</p></div>
}
export function Ready({ label = 'Continuar' }: { label?: string }) {
  const { view, submit, me } = useGame()
  return me && !view.isIn ? <Btn onClick={() => submit(true)}>{label}</Btn> : <Waiting text="Continua quando todo mundo tocar" />
}
export function Pick({ list, onPick, chosen, verb = 'Votar em' }: { list: string[]; onPick: (p: string) => void; chosen?: string; verb?: string }) {
  return <div class={'pick n' + list.length}>{list.map(p =>
    <button class={chosen === p ? 'on' : ''} aria-label={`${verb} ${nameOf(p)}`} onClick={() => onPick(p)}><Face p={p} size={84} /><b>{nameOf(p)}</b></button>)}</div>
}
export const Votes = ({ votes, k }: { votes: Record<string, any>; k: any }) =>
  <span class="votes">{Object.keys(votes).filter(p => votes[p] === k).map(p => <Face p={p} size={30} />)}</span>
export const Screen = ({ theme, children, cls = '' }: { theme: string; children: ComponentChildren; cls?: string }) => <main class={`screen t-${theme} ${cls}`}>{children}</main>
export const Round = () => { const { view } = useContext(Game); return view.rs > 1 ? <p class="round">{view.r} de {view.rs}</p> : null }
export const others = (v: View) => v.players.map(p => p.id as string).filter(p => p !== v.me)

/** Selfie recortada em quadrado e impressa em duas tintas, com retícula. */
export async function printSelfie(file: Blob, color: string): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const im = new Image(); im.src = url; await im.decode()
    const S = 240, c = document.createElement('canvas'); c.width = c.height = S
    const x = c.getContext('2d', { willReadFrequently: true })!, m = Math.min(im.width, im.height)
    x.drawImage(im, (im.width - m) / 2, (im.height - m) * .35, m, m, 0, 0, S, S)
    const px = x.getImageData(0, 0, S, S), a = px.data, L = new Float32Array(S * S), h = new Array(256).fill(0)
    for (let i = 0; i < S * S; i++) { L[i] = a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11; h[L[i] | 0]++ }
    let lo = 0, hi = 255, n = 0; while (n < S * S * .03) n += h[lo++]; n = 0; while (n < S * S * .03) n += h[hi--]
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), ink = [10, 28, 46], paper = [255, 243, 214], cell = 4
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
      const i = yy * S + xx, l = Math.max(0, Math.min(1, (L[i] - lo) / Math.max(30, hi - lo)))
      const u = (xx + yy) * .7071 / cell % 1 - .5, w = ((xx - yy) * .7071 / cell + 1000) % 1 - .5, dot = Math.hypot(u, w) * .5
      const o = l + dot - .18 < .36 ? ink : l + dot * 1.4 - .25 < .7 ? rgb : paper
      a[i * 4] = o[0]; a[i * 4 + 1] = o[1]; a[i * 4 + 2] = o[2]
    }
    x.putImageData(px, 0, 0)
    for (const q of [.8, .6, .4]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 88000) return d }
    return c.toDataURL('image/jpeg', .2)
  } finally { URL.revokeObjectURL(url) }
}
