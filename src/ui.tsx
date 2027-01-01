import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { EMOJI, PEOPLE, type Pid } from '../shared/content'
import { nameOf } from './cast'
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

const RAYS: Record<Pid, [number, number, number]> = { roberto: [16, 20, 44], jesus: [12, 12, 46], mariane: [7, 16, 45], nathan: [10, 26, 36], isadora: [9, 18, 45], cometa: [13, 12, 46], cascata: [11, 8, 40], estrela: [10, 12, 46] }
/** Emblema de fogos da pessoa, usado enquanto não há selfie. */
export function Emblem({ p }: { p: Pid }) {
  const [n, a, b] = RAYS[p], c = colorOf(p)
  return <svg viewBox="-50 -50 100 100" class="emblem"><rect x="-50" y="-50" width="100" height="100" fill="#0a1c2e" />
    <g stroke={c} stroke-width={p === 'mariane' ? 8 : 4.5} stroke-linecap="round" fill="none">
      {Array.from({ length: n }, (_, i) => {
        const t = i / n * Math.PI * 2 - Math.PI / 2, u = t + (p === 'isadora' ? .7 : 0), x = Math.cos, y = Math.sin
        if (p === 'cometa') { const q = -2.35 + (i / (n - 1) - .5) * 1.5, L = 62 - Math.abs(i - 6) * 5; return <path d={`M${20 + x(q) * 10} ${20 + y(q) * 10}L${20 + x(q) * L} ${20 + y(q) * L}`} /> }
        if (p === 'cascata') { const X = (i - 5) * 7.2, T = -24 + Math.abs(i - 5) * 2.4; return <path d={`M${X * .5} ${T}Q${X} ${T} ${X} ${34 - Math.abs(i - 5) * 3.6}`} /> }
        if (p === 'estrela') return <path d={i % 2 ? `M${x(t) * 11} ${y(t) * 11}L${x(t) * 20} ${y(t) * 20}` : `M${x(t) * 12} ${y(t) * 12}L${x(t) * 41} ${y(t) * 41}`} />
        return <path d={p === 'jesus' ? `M${x(t) * a} ${y(t) * a}Q${x(t) * 36} ${y(t) * 36} ${x(t) * 38} ${y(t) * 34 + 14}` : `M${x(t) * a} ${y(t) * a}L${x(u) * b * .82} ${y(u) * b * .82}`} />
      })}
      {p === 'nathan' && <ellipse rx="44" ry="13" transform="rotate(-22)" stroke="#fff3d6" stroke-width="4" />}
    </g><circle cx={p === 'cometa' ? 20 : 0} cy={p === 'cometa' ? 20 : p === 'cascata' ? -25 : 0} r={p === 'nathan' ? 15 : p === 'cometa' ? 11 : 7} fill={p === 'nathan' || p === 'cometa' ? c : '#fff3d6'} /></svg>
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
  return <><Reacts />{me && !view.isIn ? <Btn onClick={() => submit(true)}>{label}</Btn> : <Waiting text="Continua quando todo mundo tocar" />}</>
}
export function Pick({ list, onPick, chosen, verb = 'Votar em' }: { list: string[]; onPick: (p: string) => void; chosen?: string; verb?: string }) {
  return <div class={'pick n' + list.length}>{list.map(p =>
    <button class={chosen === p ? 'on' : ''} aria-label={`${verb} ${nameOf(p)}`} onClick={() => onPick(p)}><Face p={p} size={84} /><b>{nameOf(p)}</b></button>)}</div>
}
export const Votes = ({ votes, k }: { votes: Record<string, any>; k: any }) =>
  <span class="votes">{Object.keys(votes).filter(p => votes[p] === k).map(p => <Face p={p} size={30} />)}</span>
/** Encolhe a tela por igual até caber no celular, sem rolagem nem botão escondido. */
export function useFit(on = true) {
  const ref = useRef<any>(null)
  useLayoutEffect(() => {
    const el = ref.current as HTMLElement | null; if (!on || !el) return
    let cur = 1, raf = 0
    const set = (z: number) => { cur = z; el.style.setProperty('--z', String(z)); (el.style as any).zoom = String(z); el.style.minHeight = z === 1 ? '' : `calc(100dvh / ${z})` }
    const ok = () => document.documentElement.scrollHeight <= innerHeight + 1
    const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '') && (document.activeElement as HTMLInputElement).type !== 'range'
    const fit = (reset: boolean) => {
      if (typing()) return // o teclado aberto muda a altura; não é hora de encolher
      if (reset && cur !== 1) set(1)
      if (ok()) return
      let lo = .56, hi = cur; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; set(m); ok() ? lo = m : hi = m }
      set(Math.floor(lo * 100) / 100)
    }
    fit(true)
    const again = (r: boolean) => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => fit(r)) }
    const m = new MutationObserver(() => again(false)); m.observe(el, { childList: true, subtree: true })
    const rs = () => again(true); addEventListener('resize', rs); document.fonts?.ready.then(() => again(true))
    return () => { m.disconnect(); removeEventListener('resize', rs); cancelAnimationFrame(raf); set(1) }
  }, [on])
  return ref
}
export const Screen = ({ theme, children, cls = '', scroll }: { theme: string; children: ComponentChildren; cls?: string; scroll?: boolean }) => <main ref={useFit(!scroll)} class={`screen t-${theme} ${cls}`}>{children}</main>
export const Round = () => { const { view } = useContext(Game); return view.rs > 1 ? <p class="round">{view.r} de {view.rs}</p> : null }
export const others = (v: View) => v.players.map(p => p.id as string).filter(p => p !== v.me)

/** Selfie em quadrado, com cor viva, um banho leve da tinta da pessoa e retícula só na borda. */
export async function printSelfie(file: Blob, color: string): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const im = new Image(); im.src = url; await im.decode()
    const S = 400, c = document.createElement('canvas'); c.width = c.height = S
    const x = c.getContext('2d', { willReadFrequently: true })!, m = Math.min(im.width, im.height)
    x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.width - m) / 2, (im.height - m) * .35, m, m, 0, 0, S, S)
    const px = x.getImageData(0, 0, S, S), a = px.data, h = new Array(256).fill(0), lum = (i: number) => a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11
    for (let i = 0; i < a.length; i += 4) h[lum(i) | 0]++
    // níveis automáticos com limite, para salvar foto escura de festa sem estourar
    let lo = 0, hi = 255, n = 0; while (n < S * S * .01) n += h[lo++]; n = 0; while (n < S * S * .01) n += h[hi--]
    lo = Math.min(lo, 60); hi = Math.max(hi, 150); const k = 255 / (hi - lo), rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
    for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) {
      const i = (y * S + q) * 4, r = Math.hypot(q - S / 2, y - S / 2) / (S / 2), L = Math.max(0, Math.min(255, (lum(i) - lo) * k))
      const dot = Math.hypot((q + y) * .7071 / 9 % 1 - .5, ((q - y) * .7071 / 9 + 1000) % 1 - .5) < (r - .82) * 1.1
      for (let z = 0; z < 3; z++) {
        const v = Math.max(0, Math.min(255, (a[i + z] - lo) * k)), sat = L + (v - L) * 1.2
        a[i + z] = dot ? rgb[z] : sat * .86 + (rgb[z] * (.25 + L / 255 * .75)) * .14
      }
    }
    x.putImageData(px, 0, 0)
    for (const q of [.86, .74, .6, .4]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 88000) return d }
    return c.toDataURL('image/jpeg', .25)
  } finally { URL.revokeObjectURL(url) }
}
/** Botões de reação: voam na tela de todo mundo. */
export function Reacts() {
  const { view, me, send } = useGame(), last = useRef(0)
  if (!me) return null
  return <div class="reacts" role="group" aria-label="Reagir">{EMOJI.map((e, i) => <button aria-label={'Reagir com ' + e} onClick={() => { if (Date.now() - last.current < 380) return; last.current = Date.now(); buzz(15); sfx.tap(); send({ type: 'rx', e: i, at: view.at }) }}>{e}</button>)}</div>
}
/** Reações recebidas, desenhadas por cima de tudo. */
export function Flying() {
  const { view } = useGame(), seen = useRef({ at: view.at, n: view.rx.at(-1)?.n ?? 0 }), [fly, setFly] = useState<{ id: string; e: number; p: string; x: number; r: number }[]>([])
  useEffect(() => {
    if (seen.current.at !== view.at) seen.current = { at: view.at, n: 0 }
    const fresh = view.rx.filter(r => r.n > seen.current.n); if (!fresh.length) return
    seen.current.n = view.rx.at(-1)!.n
    const add = fresh.map(r => ({ id: view.at + '.' + r.n, e: r.e, p: r.p, x: 8 + Math.random() * 74, r: Math.random() * 60 - 30 }))
    setFly(f => [...f, ...add].slice(-14)); setTimeout(() => setFly(f => f.filter(x => !add.includes(x))), 2300)
  }, [view.rx.at(-1)?.n, view.at])
  return <div class="flying" aria-hidden="true">{fly.map(f => <span key={f.id} class={f.e === 0 ? 'splat' : ''} style={{ left: f.x + '%', '--r': f.r + 'deg', top: f.e === 0 ? 18 + Math.abs(f.r) + '%' : undefined } as any}><b>{EMOJI[f.e]}</b><Face p={f.p} size={30} /></span>)}</div>
}
