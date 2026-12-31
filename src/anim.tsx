import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { nameOf } from '../shared/content'
import { confetti, reduced } from './fx'
import { buzz, sfx } from './sound'
import { Face, colorOf, useGame } from './ui'

/** Título em que cada letra cai com mola. */
export function Pop({ text, delay = 0 }: { text: string; delay?: number }) {
  let i = 0
  return <span aria-label={text} role="img">{text.split(' ').map(w => <span class="w" aria-hidden="true">{[...w].map(c => <i class="l" style={{ animationDelay: delay + i++ * 34 + 'ms' }}>{c}</i>)}</span>)}</span>
}
/** Número que sobe contando, com freio no final. */
export function Num({ v, from = 0, ms = 900, delay = 0, suffix = '' }: { v: number; from?: number; ms?: number; delay?: number; suffix?: string }) {
  const [n, set] = useState(reduced ? v : from)
  useEffect(() => {
    if (reduced) return
    let r = 0; const t0 = performance.now() + delay
    const f = (t: number) => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); set(Math.round(from + (v - from) * (1 - (1 - k) ** 4))); if (k < 1) r = requestAnimationFrame(f) }
    r = requestAnimationFrame(f); return () => cancelAnimationFrame(r)
  }, [v])
  return <>{n}{suffix}</>
}
/** Suspense: os rostos giram, desaceleram e batem no resultado. */
export function Roulette({ to, size = 150, children, party = true }: { to: string; size?: number; children: ComponentChildren; party?: boolean }) {
  const { view } = useGame(), ps = view.players.map(p => p.id as string), [cur, setCur] = useState(ps[0]), [done, setDone] = useState(reduced), el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced) return
    let i = 0, tm: any; const steps = 13
    const f = () => {
      if (i >= steps) {
        setCur(to); setDone(true); sfx.bigBoom(); buzz([30, 30, 120])
        if (party) { const r = el.current!.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, colorOf(to)) }
        return
      }
      setCur(ps[(i + ps.indexOf(to) + 1) % ps.length]); sfx.tick(); i++; tm = setTimeout(f, 55 + (i / steps) ** 3 * 330)
    }
    tm = setTimeout(f, 250); return () => clearTimeout(tm)
  }, [])
  return <><div ref={el} class={'roul ' + (done ? 'hit' : 'spin')} style={{ '--pc': colorOf(cur) } as any}><Face key={done ? 'fim' : cur} p={cur} size={size} /></div>
    {done ? <div class="after">{children}</div> : <div class="after wait"><h1>...</h1></div>}<span class="sr" aria-live="polite">{done ? nameOf(to) : ''}</span></>
}
