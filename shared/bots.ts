// Robôs da sala de teste: preenchem as vagas para uma pessoa jogar sozinha.
import { type Pid } from './content.js'
import { act, nameIn, snapped, type State, type Stroke } from './engine.js'

const LIES = ['Comprei uma esteira e virou varal', 'Disse que estava no trânsito e estava na piscina', 'Entrei em reunião de pijama', 'Discuti com a air fryer e perdi',
  'Fingi que entendi o Pix parcelado', 'Comi o presente do amigo secreto', 'Chorei com comercial de margarina', 'Dei bom dia para um manequim', 'Escondi a coxinha dentro da pia']
const WISHES = ['vai adotar três gatos e culpar o algoritmo.', 'vai ficar rico por 40 minutos.', 'vai brigar com um totem de fast-food e perder.', 'vai virar meme numa cidade que nem conhece.']
/** Número estável por robô e por etapa, para o tempo de reação não mudar a cada consulta. */
const h = (s: State, p: string, n: number) => { let x = s.ph.at % 99991; for (const c of p) x = (x * 31 + c.charCodeAt(0)) % 99991; return (x * 7919 % 99991) % n }

function due(s: State, p: Pid): number | null {
  const { k, d, at } = s.ph, r = s.g.rounds[s.g.r], q = h(s, p, 1000) / 1000
  if (k === 'pavio.play') return d.holder === p ? d.since + 1500 + ((h(s, p, 1700) + d.hops * 613) % 2200) : null
  if (p in s.ph.in) return null
  switch (k) {
    case 'lobby': case 'count': case 'awards': return null
    case 'taca.play': case 'sopro.play': return d.until
    case 'seria.play': return q > .7 ? d.until : d.start + 5000 + q * 40000
    case 'galinha.play': return p === r.who ? d.start + 7000 + q * 8000 : d.sab.includes(p) || q > .5 ? null : d.start + 1500 + q * 5000
    case 'careta.snap': return d.shot + q * 1500
    case 'meia.play': return d.start + r.target * 1000 + (q - .5) * 4000
    case 'voz.guess': return r.kind === 'qual' && p === r.author ? null : at + 5000 + q * 9000
    case 'regua.guess': return p === r.who ? null : at + 3000 + q * 5000
    case 'retrato.guess': return p === r.artist ? null : at + 3000 + q * 5000
    case 'retrato.draw': return at + 9000 + q * 6000
    case 'tribunal.def': return p === d.accused ? at + 9000 : null
    case 'tribunal.verdict': return p === d.accused ? null : at + 2500 + q * 3000
    case 'penetra.talk': return at + 7000
    default: return at + (/show|board|intro|hold/.test(k) ? 900 : 2500) + q * 3500
  }
}
export function nextBot(s: State) {
  const l = (s.bots ?? []).map(p => due(s, p)).filter((x): x is number => x !== null)
  return l.length ? Math.ceil(Math.min(...l)) : null
}
function doodle(q: number): Stroke[] {
  const c = (x: number, y: number, r: number) => Array.from({ length: 26 }, (_, i) => [Math.round(x + r * Math.cos(i / 4)), Math.round(y + r * Math.sin(i / 4))]).flat()
  return [{ c: 0, w: 8, p: c(250, 140, 62) }, { c: 0, w: 8, p: [250, 202, 240 + q % 20, 340, 180, 450] }, { c: 0, w: 8, p: [243, 340, 320, 445] }, { c: 1, w: 8, p: [130, 210 + q % 90, 248, 250, 380, 190 + q % 110] }, { c: 3, w: 9, p: c(228, 128, 7) }, { c: 3, w: 9, p: c(274, 128, 7) }, { c: 1, w: 7, p: [215, 160, 250, 178 + q % 14, 285, 158] }, { c: q % 6, w: 18, p: c(90 + q % 320, 380, 40) }]
}
export function runBots(s: State, a: Set<string>, now: number) {
  for (let guard = 0; guard < 12; guard++) {
    const p = (s.bots ?? []).find(b => { const t = due(s, b); return t !== null && t <= now })
    if (!p) return
    const { k, d, at } = s.ph, r = s.g.rounds[s.g.r], q = h(s, p, 1000), ps = Object.keys(s.players) as Pid[], o = ps.filter(x => x !== p), one = o[Math.floor(Math.random() * o.length)]
    if (k === 'pavio.play') { act(s, a, p, { type: 'pass', to: o.filter(x => x !== d.from || o.length < 2)[Math.floor(Math.random() * (o.length - (d.from && d.from !== p ? 1 : 0)))] ?? one, at }, now); continue }
    if (k === 'careta.snap') { snapped(s, a, p, at, now); continue }
    if (k === 'hold') { act(s, a, p, { type: 'hold', on: true, at }, now); continue }
    if (k === 'galinha.play' && p !== r.who) { act(s, a, p, { type: 'goat', at }, now); continue }
    const v = k === 'confess' ? { answers: [0, 1, 2].map(i => LIES[(q + i * 4) % LIES.length]), dial: q % 101, wish: `${nameIn(s, s.target[p])} ${WISHES[q % WISHES.length]}` }
      : k === 'taca.play' ? 15 + q % 75 : k === 'sopro.play' ? 12 + q % 40 : k === 'galinha.play' ? 30 + q % 150 : k === 'seria.play' ? Math.max(0, Math.min(d.until, now) - d.start)
      : k === 'meia.play' ? Math.round(now - d.start - r.target * 1000) : k === 'retrato.draw' ? doodle(q) : k === 'retrato.guess' ? q % 4 : k === 'regua.guess' ? q % 101
      : k === 'voz.guess' && r.kind === 'qual' ? q % 3
      : k === 'tribunal.verdict' ? q % 2 === 0 : k === 'careta.vote' ? d.who.filter((x: string) => x !== p)[q % Math.max(1, d.who.length - (d.who.includes(p) ? 1 : 0))] : /vote|voz.guess/.test(k) ? one : true
    act(s, a, p, { type: 'in', v, at }, now)
    if (s.ph.at === at && !(p in s.ph.in)) return // recusado: evita repetir à toa
  }
}
