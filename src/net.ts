import { useEffect, useRef, useState } from 'preact/hooks'
import type { View } from '../shared/engine'
import type { Pid } from '../shared/content'

let offset = 0, best = Infinity
/** Hora do servidor, para todos os celulares contarem juntos. */
export const now = () => Date.now() + offset
export async function api(body: any): Promise<any> {
  const t = Date.now()
  const r = await fetch('/api/game', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) })
  const j = await r.json().catch(() => ({ error: 'Sem resposta do servidor.' }))
  const rt = Date.now() - t
  if (j.now && rt < best + 30) { best = Math.min(best, rt); offset = j.now - (t + rt / 2) }
  if (j.error) throw Object.assign(new Error(j.error), { status: r.status })
  return j
}
const key = (code: string) => 'sala-' + code
export const session = {
  get: (code: string): { pid: Pid; token: string } | null => { try { return JSON.parse(localStorage.getItem(key(code)) ?? 'null') } catch { return null } },
  set: (code: string, v: any) => localStorage.setItem(key(code), JSON.stringify(v)),
  del: (code: string) => localStorage.removeItem(key(code)),
}
export type Send = (m: any) => Promise<boolean>
export function useRoom(code: string, sess: { pid: Pid; token: string } | null, onGone: (why: 'kicked' | 'missing') => void) {
  const [view, setView] = useState<View | null>(null), [photos, setPhotos] = useState<Record<string, string>>({})
  const [offline, setOffline] = useState(false), [err, setErr] = useState('')
  const v = useRef<number | null>(null), sig = useRef('')
  const take = (r: any) => {
    if (r.kicked) return onGone('kicked')
    if (r.view && (v.current === null || r.v >= v.current)) { v.current = r.v; setView(r.view) }
  }
  useEffect(() => {
    let stop = false, tm: any, fails = 0, k = ''
    v.current = null; setView(null)
    const loop = async () => {
      try {
        const r = await api({ op: 'poll', code, v: v.current, pid: sess?.pid, token: sess?.token })
        if (stop) return
        if (r.view) k = r.view.k
        take(r); fails = 0; setOffline(false)
      } catch (e: any) {
        if (stop) return
        if (e.message === 'Sala não encontrada.') return onGone('missing')
        if (++fails > 2) setOffline(true)
      }
      if (!stop) tm = setTimeout(loop, document.hidden ? 4000 : fails ? 1500 : k === 'pavio.play' || k === 'hold' || k === 'count' ? 350 : 800)
    }
    loop()
    const wake = () => { if (!document.hidden) { clearTimeout(tm); loop() } }
    document.addEventListener('visibilitychange', wake)
    return () => { stop = true; clearTimeout(tm); document.removeEventListener('visibilitychange', wake) }
  }, [code, sess?.token])
  const want = view ? view.players.map(p => p.id + p.photoV).join() : ''
  useEffect(() => {
    if (!want || want === sig.current) return
    let live = true
    api({ op: 'photos', code }).then(r => { if (live) { sig.current = want; setPhotos(r.photos) } }).catch(() => {})
    return () => { live = false }
  }, [want])
  const call = async (body: any) => {
    for (let i = 0; ; i++) try { take(await api({ code, token: sess?.token, ...body })); return true } catch (e: any) {
      // tropeço de rede: tenta de novo; recusa do jogo: mostra o motivo
      if (e.status !== 400 && i < 3) { await new Promise(r => setTimeout(r, 400 * (i + 1))); continue }
      setErr(e.message); setTimeout(() => setErr(''), 3500); return false
    }
  }
  return { view, photos, offline, err, send: ((m: any) => call({ op: 'act', m })) as Send, photo: (data: string) => call({ op: 'photo', data }), snap: (data: string, at: number) => call({ op: 'snap', data, at }) }
}
