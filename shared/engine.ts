// Motor do jogo: funções puras sobre o estado da sala. Só o servidor roda isto.
import { BOMBS, LEGACY, CHARGES, DIALS, FACES, FULL, LINES, GAMES, ORDERS, PAIRS, PIDS, PRIZES, QUESTIONS, SCENES, TASKS, WORDS, type GameId, type Pid } from './content.js'

export type Stroke = { c: number; w: number; p: number[] }
type Player = { token: string; score: number; photoV: number; name?: string }
type Conf = { answers: string[]; dial: number; wish: string }
type Phase = { k: string; at: number; end: number | null; d: any; in: Record<string, any>; rx?: { n: number; p: string; e: number; t: number }[] }
export type State = {
  code: string
  players: Partial<Record<Pid, Player>>
  lineup: GameId[]
  i: number
  ph: Phase
  qs: string[]
  dials: Partial<Record<Pid, number>>
  target: Partial<Record<Pid, Pid>>
  conf: Partial<Record<Pid, Conf>>
  g: { gain: Record<string, number>; r: number; rounds: any[] }
  stats: Record<string, Record<string, number>>
  used: { bombs: number[]; pairs: number[]; charges: number[] }
  log?: Moment[]
  bots?: Pid[]
  prize?: number
  test?: boolean
  night?: number
}
type Active = Set<string>
/** Um momento da noite, guardado para a retrospectiva. */
export type Moment =
  | { t: 'voz'; q: string; text: string; who: string; fooled: number }
  | { t: 'boom'; who: string; cat: string; hops: number; from?: string | null }
  | { t: 'taca'; who: string; v: number }
  | { t: 'sopro'; who: string; v: number }
  | { t: 'galinha'; who: string; v: number }
  | { t: 'meia'; who: string; v: number; target: number }
  | { t: 'riso'; who: string; v: number; all: boolean }
  | { t: 'arte'; who: string; cap: string; strokes: Stroke[]; ok: number }
  | { t: 'careta'; face: string; key: string; who: string[]; best: string[] }
  | { t: 'penetra'; who: string; word: string; odd: string; caught: boolean }
  | { t: 'juri'; who: string; charge: string; words: string[]; cond: boolean; guilty: number; free: number }
  | { t: 'placar'; game: GameId; scores: Record<string, number> }

export class GameError extends Error {}
const rnd = (n: number) => Math.floor(Math.random() * n)
export function shuffle<T>(a: readonly T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
export const nameIn = (s: State, p?: string | null) => s.players[p as Pid]?.name ?? LEGACY[p as Pid] ?? '???'
const joined = (s: State) => PIDS.filter(p => s.players[p])
const here = (s: State, a: Active) => { const l = joined(s).filter(p => a.has(p)); return l.length >= 2 ? l : joined(s) }

export function newState(code: string, now: number): State {
  return {
    code, players: {}, lineup: FULL, i: -1, ph: { k: 'lobby', at: now, end: null, d: {}, in: {} },
    qs: [], dials: {}, target: {}, conf: {}, g: { gain: {}, r: 0, rounds: [] }, stats: {}, used: { bombs: [], pairs: [], charges: [] }, prize: 0,
  }
}

const go = (s: State, now: number, k: string, secs: number | null, d: any = {}) => {
  // "at" identifica a etapa; precisa ser sempre crescente para recusar ações atrasadas
  s.ph = { k, at: Math.max(now, s.ph.at + 1), end: secs === null ? null : now + secs * 1000, d, in: {} }
}
const add = (s: State, p: string, n: number) => {
  const pl = s.players[p as Pid]
  if (!pl) return
  n = Math.round(n); pl.score += n; s.g.gain[p] = (s.g.gain[p] ?? 0) + n
}
const note = (s: State, m: Moment) => { (s.log ??= []).push(m) }
const faceKey = (s: State) => `${s.night ?? 0}.${s.i}.${s.g.r}`
const ends = (o: Record<string, number>) => Object.entries(o).sort((a, b) => a[1] - b[1])
const stat = (s: State, p: string, key: string, n = 1) => { (s.stats[p] ??= {})[key] = (s.stats[p][key] ?? 0) + n }
const draw = (used: number[], size: number) => {
  let free = Array.from({ length: size }, (_, i) => i).filter(i => !used.includes(i))
  if (!free.length) { used.length = 0; free = Array.from({ length: size }, (_, i) => i) }
  const x = free[rnd(free.length)]; used.push(x); return x
}
const tally = (votes: Record<string, any>) => {
  const n: Record<string, number> = {}
  for (const v of Object.values(votes)) n[v] = (n[v] ?? 0) + 1
  return n
}
const top = (n: Record<string, number>) => {
  const m = Math.max(0, ...Object.values(n))
  return m ? Object.keys(n).filter(k => n[k] === m) : []
}

export function start(s: State, now: number, lineup: GameId[]) {
  if (joined(s).length < 3) throw new GameError('Precisa de pelo menos 3 pessoas na sala.')
  s.lineup = lineup.filter((g, i) => g in GAMES && lineup.indexOf(g) === i)
  if (!s.lineup.length) throw new GameError('Escolha pelo menos um jogo.')
  s.log = []; s.night = now
  s.i = -1; s.conf = {}; s.stats = {}; s.target = {}
  for (const p of joined(s)) s.players[p]!.score = 0
  s.qs = shuffle(QUESTIONS).slice(0, 3)
  const d = shuffle(DIALS.map((_, i) => i)); PIDS.forEach((p, i) => { s.dials[p] = d[i] })
  const ring = shuffle(joined(s)); ring.forEach((p, i) => { s.target[p] = ring[(i + 1) % ring.length] })
  go(s, now, 'confess', 480)
}

function nextGame(s: State, now: number) {
  if (s.i >= 0 && s.i < s.lineup.length) note(s, { t: 'placar', game: s.lineup[s.i], scores: Object.fromEntries(joined(s).map(p => [p, s.players[p]!.score])) })
  s.i++
  s.g = { gain: {}, r: 0, rounds: [] }
  if (s.i >= s.lineup.length) return go(s, now, 'hold', 90, { breaks: 0 })
  go(s, now, 'intro', 90, { game: s.lineup[s.i] })
}
const endGame = (s: State, now: number) => go(s, now, 'board', 25)

function beginGame(s: State, a: Active, now: number) {
  const ps = here(s, a), id = s.lineup[s.i], g = s.g
  if (id === 'taca') g.rounds = [{ orders: shuffle(ORDERS).slice(0, 5) }]
  if (id === 'voz') {
    const conf = shuffle(joined(s).filter(p => s.conf[p]?.answers.some(Boolean)))
    g.rounds = conf.map((p, i) => {
      const c = s.conf[p]!.answers, ok = [0, 1, 2].filter(q => c[q]), q = ok.includes(i % 3) ? i % 3 : ok[rnd(ok.length)]
      const base = { q: s.qs[q], text: c[q], author: p }
      // rodada invertida: três confissões da mesma pergunta, só uma é da pessoa
      const fake = shuffle(conf.filter(o => o !== p).map(o => s.conf[o]!.answers[q]).filter(x => x && x !== c[q])).slice(0, 2)
      if (i % 2 === 0 || fake.length < 2) return { ...base, kind: 'quem' }
      const opts = shuffle([c[q], ...fake]); return { ...base, kind: 'qual', opts, right: opts.indexOf(c[q]) }
    })
  }
  if (id === 'pavio') g.rounds = [0, 1, 2, 3].map(() => ({ cat: BOMBS[draw(s.used.bombs, BOMBS.length)].replace('{n}', nameIn(s, ps[rnd(ps.length)])) }))
  if (id === 'regua') g.rounds = shuffle(joined(s).filter(p => s.conf[p])).map(p => ({ who: p, dial: s.dials[p], value: s.conf[p]!.dial }))
  if (id === 'meia') g.rounds = [{ target: 10, hide: 4, mode: 'some' }, { target: 13, hide: 4, mode: 'corre' }, { target: 12, hide: 3, mode: 'caos' }]
  if (id === 'retrato') {
    const ring = shuffle(ps), sc = shuffle(SCENES)
    g.rounds = ring.map((p, i) => ({ artist: p, subject: ring[(i + 1) % ring.length], scene: sc[i], strokes: [] }))
  }
  if (id === 'penetra') g.rounds = [0, 1].map(() => {
    const p = ps[rnd(ps.length)] // pode repetir: ninguém está a salvo na segunda rodada
    const pair = shuffle(PAIRS[draw(s.used.pairs, PAIRS.length)])
    return { word: pair[0], odd: pair[1], penetra: p, order: shuffle(ps) }
  })
  if (id === 'tribunal') g.rounds = [0, 1].map(() => ({ charge: CHARGES[draw(s.used.charges, CHARGES.length)], words: shuffle(WORDS).slice(0, 3) }))
  if (id === 'sopro') g.rounds = [{}]
  if (id === 'galinha') g.rounds = shuffle(ps).map(p => ({ who: p }))
  if (id === 'careta') g.rounds = shuffle(FACES).slice(0, 2).map(face => ({ face }))
  if (id === 'seria') {
    const lines = shuffle(LINES), out: any[] = []
    while (out.length < 8) for (const p of shuffle(ps)) if (out.length < 8) out.push({ p, text: lines[out.length] })
    g.rounds = [{ lines: out }]
  }
  if (!g.rounds.length) return nextGame(s, now)
  beginRound(s, a, now)
}

function beginRound(s: State, a: Active, now: number) {
  const id = s.lineup[s.i], r = s.g.rounds[s.g.r]
  if (id === 'taca') { const st = now + 5000; return go(s, now, 'taca.play', 40, { start: st, until: st + 30000 }) }
  if (id === 'sopro') { const st = now + 4500; return go(s, now, 'sopro.play', 33, { start: st, until: st + 25000 }) }
  if (id === 'galinha') { const st = now + 4500; return go(s, now, 'galinha.play', 40, { start: st, until: st + 32000, sab: [] }) }
  if (id === 'careta') return go(s, now, 'careta.snap', 24, { shot: now + 7000 + rnd(3500) })
  if (id === 'seria') { const st = now + 9000; return go(s, now, 'seria.play', 52, { start: st, until: st + 40000 }) }
  if (id === 'voz') return go(s, now, 'voz.guess', 35)
  if (id === 'pavio') {
    const ps = here(s, a)
    return go(s, now, 'pavio.play', 26 + rnd(24), { holder: ps[rnd(ps.length)], from: null, since: now + 3000, hops: 0, task: TASKS[rnd(TASKS.length)], seed: rnd(1e6), gas: [], miss: 0 })
  }
  if (id === 'regua') return go(s, now, 'regua.guess', 35)
  if (id === 'meia') return go(s, now, 'meia.play', 5 + r.target + 8, { start: now + 5000 })
  if (id === 'retrato') return go(s, now, 'retrato.draw', 81, { until: now + 78000 })
  if (id === 'penetra') return go(s, now, 'penetra.talk', 180)
  return go(s, now, 'tribunal.vote', 35)
}

function nextRound(s: State, a: Active, now: number) {
  s.g.r++
  if (s.g.r >= s.g.rounds.length) return endGame(s, now)
  if (s.lineup[s.i] === 'retrato') return go(s, now, 'retrato.guess', 35)
  beginRound(s, a, now)
}

/** Quanto vale acertar a confissão depois de t milissegundos. */
export const vozWorth = (t: number) => Math.round(160 - 110 * Math.max(0, Math.min(1, (t - 1500) / 15000)))

/** Quem precisa agir para a etapa terminar antes do prazo. */
function awaited(s: State, a: Active): string[] {
  const ps = here(s, a), r = s.g.rounds[s.g.r]
  switch (s.ph.k) {
    case 'lobby': case 'pavio.play': case 'count': case 'awards': return ['*nunca*']
    case 'regua.guess': return ps.filter(p => p !== r.who)
    case 'galinha.play': return [r.who]
    case 'voz.guess': return r.kind === 'qual' ? ps.filter(p => p !== r.author) : ps
    case 'retrato.guess': return ps.filter(p => p !== r.artist)
    case 'tribunal.def': return [s.ph.d.accused]
    case 'tribunal.verdict': return ps.filter(p => p !== s.ph.d.accused)
    default: return ps
  }
}
const complete = (s: State, a: Active) => {
  const w = awaited(s, a)
  if (s.ph.k === 'hold') return joined(s).filter(p => a.has(p)).length > 0 && w.every(p => s.ph.in[p] === true)
  return w.every(p => p in s.ph.in)
}

function resolve(s: State, a: Active, now: number) {
  const { k, d } = s.ph, inn = s.ph.in, g = s.g, r = g.rounds[g.r]
  switch (k) {
    case 'confess': return nextGame(s, now)
    case 'intro': return beginGame(s, a, now)
    case 'board': return nextGame(s, now)
    case 'taca.play': {
      const best = Math.max(0, ...Object.values(inn) as number[])
      for (const [p, v] of Object.entries(inn)) { add(s, p, v * 1.5 + (v === best && v > 0 ? 50 : 0)); stat(s, p, 'spill', 100 - v) }
      if (ends(inn)[0]) note(s, { t: 'taca', who: ends(inn)[0][0], v: ends(inn)[0][1] })
      return go(s, now, 'taca.show', 14, { res: inn })
    }
    case 'sopro.play': {
      const best = Math.max(0, ...Object.values(inn) as number[])
      for (const [p, v] of Object.entries(inn)) { add(s, p, best ? v / best * 120 + (v === best ? 40 : 0) : 0); stat(s, p, 'blow', v) }
      if (best) note(s, { t: 'sopro', who: ends(inn).at(-1)![0], v: best })
      return go(s, now, 'sopro.show', 14, { res: inn })
    }
    case 'galinha.play': {
      const m = inn[r.who] ?? 0; r.m = m
      add(s, r.who, m / 2); stat(s, r.who, 'sing', m)
      if (m < 300) for (const p of d.sab) add(s, p, 25)
      note(s, { t: 'galinha', who: r.who, v: m })
      return go(s, now, 'galinha.show', 9, { m, sab: d.sab, best: g.rounds.filter((x: any) => x.m !== undefined).sort((x: any, y: any) => y.m - x.m)[0].who })
    }
    case 'careta.snap': {
      const who = Object.keys(inn).filter(p => inn[p])
      return who.length < 2 ? nextRound(s, a, now) : go(s, now, 'careta.vote', 40, { who })
    }
    case 'careta.vote': {
      const n = tally(inn)
      for (const p of Object.keys(n)) { add(s, p, n[p] * 70); stat(s, p, 'face', n[p]) }
      note(s, { t: 'careta', face: r.face, key: faceKey(s), who: d.who, best: top(n) })
      return go(s, now, 'careta.show', 14, { who: d.who, votes: inn, best: top(n) })
    }
    case 'seria.play': {
      const full = d.until - d.start
      for (const [p, v] of Object.entries(inn)) { add(s, p, v / full * 100 + (v >= full ? 60 : 0)); stat(s, p, 'poker', v); if (v < full) stat(s, p, 'laugh', full - v) }
      if (ends(inn)[0]) note(s, { t: 'riso', who: ends(inn)[0][0], v: ends(inn)[0][1], all: ends(inn)[0][1] >= full })
      return go(s, now, 'seria.show', 14, { res: inn, full })
    }
    case 'voz.guess': {
      let fooled = 0
      for (const [p, v] of Object.entries(inn)) {
        if (p === r.author) continue
        const ok = r.kind === 'qual' ? v.v === r.right : v.v === r.author
        if (ok) { add(s, p, vozWorth(v.t)); stat(s, p, 'hits') } else { fooled++; stat(s, r.author, 'fooled') }
      }
      add(s, r.author, fooled * 50)
      note(s, { t: 'voz', q: r.q, text: r.text, who: r.author, fooled })
      return go(s, now, 'voz.show', 15, { votes: Object.fromEntries(Object.entries(inn).map(([p, x]) => [p, x.v])), author: r.author, fooled })
    }
    case 'pavio.play': {
      stat(s, d.holder, 'boom')
      for (const p of here(s, a)) if (p !== d.holder) add(s, p, 50)
      note(s, { t: 'boom', who: d.holder, cat: r.cat, hops: d.hops, from: d.from })
      return go(s, now, 'pavio.show', 12, { holder: d.holder, hops: d.hops, from: d.from, gas: d.gas ?? [] })
    }
    case 'regua.guess': {
      const pts: Record<string, number> = {}
      for (const [p, v] of Object.entries(inn)) {
        if (p === r.who) continue
        const off = Math.abs(v - r.value)
        pts[p] = Math.max(0, 100 - off * 2) + (off <= 3 ? 50 : 0); add(s, p, pts[p]); stat(s, p, 'off', off)
        if (off <= 10) stat(s, p, 'hits')
      }
      if (Object.values(pts).some(v => v >= 80)) add(s, r.who, 40)
      return go(s, now, 'regua.show', 14, { guesses: inn, value: r.value, pts })
    }
    case 'meia.play': {
      const err = Object.fromEntries(Object.entries(inn).filter(([, v]) => v !== null)) as Record<string, number>
      const best = Math.min(...Object.values(err).map(Math.abs))
      for (const p of joined(s)) stat(s, p, 'clock', p in err ? Math.min(5000, Math.abs(err[p])) : 5000)
      for (const [p, v] of Object.entries(err)) add(s, p, Math.max(0, 100 - Math.abs(v) / 25) + (Math.abs(v) === best ? 50 : 0))
      const far = Object.entries(err).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]
      if (far) note(s, { t: 'meia', who: far[0], v: far[1], target: r.target })
      return go(s, now, 'meia.show', 13, { err })
    }
    case 'retrato.draw': {
      g.rounds.forEach((x: any) => { x.strokes = inn[x.artist] ?? [] })
      const ps = joined(s)
      g.rounds = g.rounds.filter((x: any) => x.strokes.length)
      if (!g.rounds.length) return endGame(s, now)
      const scenes = SCENES
      for (const x of g.rounds) {
        const other = shuffle(ps.filter(p => p !== x.subject)), sc = shuffle(scenes.filter(y => y !== x.scene))
        const right = [x.subject, x.scene]
        const opts = shuffle([right, [x.subject, sc[0]], [other[0], x.scene], [other[1] ?? other[0], sc[1]]])
        x.options = opts.map(([p, y]) => `${nameIn(s, p)} ${y}`); x.right = opts.indexOf(right)
      }
      g.r = 0
      return go(s, now, 'retrato.guess', 35)
    }
    case 'retrato.guess': {
      let ok = 0
      for (const [p, v] of Object.entries(inn)) if (p !== r.artist && v === r.right) { ok++; add(s, p, 100); stat(s, p, 'hits') }
      add(s, r.artist, ok * 50); stat(s, r.artist, 'art', ok)
      note(s, { t: 'arte', who: r.artist, cap: r.options[r.right], strokes: r.strokes, ok })
      return go(s, now, 'retrato.show', 12, { votes: inn, right: r.right })
    }
    case 'penetra.talk': return go(s, now, 'penetra.vote', 40)
    case 'penetra.vote': {
      const n = tally(inn), t = top(n), caught = t.length === 1 && t[0] === r.penetra
      for (const [p, v] of Object.entries(inn)) if (p !== r.penetra && v === r.penetra) { add(s, p, 100); stat(s, p, 'hits') }
      if (!caught) { add(s, r.penetra, 200); stat(s, r.penetra, 'escaped') }
      note(s, { t: 'penetra', who: r.penetra, word: r.word, odd: r.odd, caught })
      return go(s, now, 'penetra.show', 16, { votes: inn, caught, penetra: r.penetra, word: r.word, odd: r.odd })
    }
    case 'tribunal.vote': {
      const t = top(tally(inn)), ps = here(s, a), accused = t.length ? t[rnd(t.length)] : ps[rnd(ps.length)]
      stat(s, accused, 'accused')
      return go(s, now, 'tribunal.def', 60, { accused, votes: tally(inn) })
    }
    case 'tribunal.def': return go(s, now, 'tribunal.verdict', 25, { accused: d.accused })
    case 'tribunal.verdict': {
      const vs = Object.entries(inn).filter(([p]) => p !== d.accused), guilty = vs.filter(([, v]) => v).length, free = vs.length - guilty
      const cond = guilty > free
      if (cond) stat(s, d.accused, 'guilty'); else add(s, d.accused, 200)
      if (guilty !== free) for (const [p, v] of vs) if (v === cond) add(s, p, 50)
      note(s, { t: 'juri', who: d.accused, charge: r.charge, words: r.words, cond, guilty, free })
      return go(s, now, 'tribunal.show', 12, { accused: d.accused, guilty, free, cond })
    }
    case 'sopro.show': case 'galinha.show': case 'careta.show': case 'seria.show':
    case 'taca.show': case 'voz.show': case 'pavio.show': case 'regua.show': case 'meia.show':
    case 'retrato.show': case 'penetra.show': case 'tribunal.show': return nextRound(s, a, now)
    case 'hold': return go(s, now, 'count', 11, { all: complete(s, a), breaks: d.breaks })
    case 'count': return go(s, now, 'awards', null, { titles: titles(s) })
  }
}

const TITLES: [string, 1 | -1, string, string][] = [
  ['boom', 1, 'Ímã de bomba', 'Se tem merda acontecendo, está na sua mão.'],
  ['fooled', 1, 'Cara de pau profissional', 'Mente olhando no olho. Escondam as carteiras.'],
  ['clock', -1, 'Relógio suíço', 'Conta segundos melhor que micro-ondas. Dom inútil, porém dom.'],
  ['laugh', 1, 'Hiena oficial', 'Ri de qualquer merda. Inclusive desta.'],
  ['sing', 1, 'Galinha de ouro', 'Os vizinhos já ligaram. Duas vezes.'],
  ['blow', 1, 'Pulmão de borracheiro', 'Enche pneu de caminhão no sopro.'],
  ['face', 1, 'Oscar de pior cara', 'Nem precisou atuar.'],
  ['poker', 1, 'Coração de geladeira', 'Não ri nem em velório de palhaço.'],
  ['guilty', 1, 'Ficha suja', 'Foi culpa sua. Seja lá o que for.'],
  ['spill', 1, 'Mão de manteiga', 'O chão está mais bêbado que todo mundo.'],
  ['escaped', 1, 'Penetra VIP', 'Entrou sem convite, comeu tudo e levou marmita.'],
  ['art', 1, 'Picasso de guardanapo', 'Desenha com o pé, mas a gente entende.'],
  ['hits', 1, 'Detetive da turma', 'Sabe demais sobre todo mundo. Isso é meio criminoso.'],
  ['off', -1, 'Telepatia ligada', 'Leu a mente de geral e viu coisa que não queria.'],
  ['spill', -1, 'Bandeja de ouro', 'Cai a casa, cai o reboco, a taça não cai.'],
  ['accused', 1, 'Pessoa de interesse', 'Sumiu a coxinha? Todo mundo olha para você.'],
]
function titles(s: State) {
  const out: Record<string, [string, string]> = {}
  for (const [key, dir, t, sub] of TITLES) {
    const c = joined(s).filter(p => !out[p] && s.stats[p]?.[key] !== undefined && (dir < 0 || s.stats[p][key] > 0))
      .sort((x, y) => dir * (s.stats[y][key] - s.stats[x][key]))
    if (c[0]) out[c[0]] = [t, sub]
  }
  const rest = shuffle<[string, string]>([['Santidade suspeita', 'Não fez nada de errado. Ninguém acredita.'], ['Planta decorativa', 'Esteve presente. Temos testemunhas.'],
    ['Só vim comer', 'E comeu. Missão cumprida, porra.'], ['Agente infiltrado da NASA', 'Ninguém entendeu o que fez aqui, mas respeitamos.'], ['Reserva de luxo', 'Entrou aos 44 do segundo tempo e errou o gol.']])
  for (const p of joined(s)) out[p] ??= rest.pop() ?? ['Figurante de peso', 'Sem essa pessoa, a foto ficava torta.']
  return out
}

/** Avança prazos vencidos. Devolve true se algo mudou. */
export function tick(s: State, a: Active, now: number) {
  let changed = false
  // uma etapa por vez: se todo mundo sumiu por um tempo, a festa espera em vez de correr sozinha
  if (s.ph.end !== null && now >= s.ph.end) { resolve(s, a, now); changed = true }
  return changed
}

const int = (v: any, lo: number, hi: number) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new GameError('Valor inválido.')
  return Math.max(lo, Math.min(hi, Math.round(v)))
}
const text = (v: any, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const person = (s: State, v: any): Pid => { if (!s.players[v as Pid]) throw new GameError('Pessoa inválida.'); return v }

function clean(s: State, p: Pid, v: any, now: number): any {
  const r = s.g.rounds[s.g.r]
  switch (s.ph.k) {
    case 'confess': {
      const c = { answers: [0, 1, 2].map(i => text(v?.answers?.[i], 110)), dial: int(v?.dial, 0, 100), wish: text(v?.wish, 140) }
      s.conf[p] = c; return true
    }
    case 'taca.play': return int(v, 0, 100)
    case 'sopro.play': return int(v, 0, 300)
    case 'galinha.play': if (p !== r.who) throw new GameError('Não é a sua vez.'); return int(v, 0, 320)
    case 'careta.snap': return false // a foto entra por snap()
    case 'careta.vote': if (v === p) throw new GameError('Votar em si é feio até para você.'); if (!s.ph.d.who.includes(v)) throw new GameError('Pessoa inválida.'); return v
    case 'seria.play': return p in s.ph.in ? s.ph.in[p] : int(v, 0, s.ph.d.until - s.ph.d.start)
    case 'voz.guess': {
      if (p in s.ph.in) return s.ph.in[p]
      if (r.kind === 'qual' && p === r.author) throw new GameError('Essa é sobre você. Fica na sua.')
      return { v: r.kind === 'qual' ? int(v, 0, 2) : person(s, v), t: now - s.ph.at }
    }
    case 'regua.guess': if (p === r.who) throw new GameError('Essa régua é sua.'); return int(v, 0, 100)
    case 'meia.play': return v === null ? null : int(v, -20000, 20000)
    case 'retrato.draw': {
      if (!Array.isArray(v)) throw new GameError('Desenho inválido.')
      let left = 9000
      return v.slice(0, 400).map((x: any): Stroke => {
        const pts = (Array.isArray(x?.p) ? x.p : []).slice(0, left).map((n: any) => int(n, 0, 500)); left -= pts.length
        return { c: int(x?.c, 0, 6), w: int(x?.w, 1, 40), p: pts }
      }).filter((x: Stroke) => x.p.length >= 2)
    }
    case 'retrato.guess': if (p === r.artist) throw new GameError('O desenho é seu.'); return int(v, 0, 3)
    case 'penetra.vote': case 'tribunal.vote': if (v === p) throw new GameError('Não vale votar em si.'); return person(s, v)
    case 'tribunal.verdict': if (p === s.ph.d.accused) throw new GameError('Você não vota no próprio caso.'); return !!v
    default: return true
  }
}

export function act(s: State, a: Active, p: Pid, m: any, now: number) {
  if (s.ph.k === 'lobby') {
    if (m.type === 'leave') { delete s.players[p]; return }
    if (m.type === 'prize') { if (PRIZES.includes(m.v)) s.prize = m.v; return }
  }
  if (m.type === 'start') { if (s.ph.k !== 'lobby') return; return start(s, now, Array.isArray(m.lineup) ? m.lineup : FULL) }
  if (m.at !== s.ph.at) return // ação de uma etapa que já passou
  const k = s.ph.k
  if (m.type === 'skip') { if (k !== 'lobby' && k !== 'awards') resolve(s, a, now); return }
  if (m.type === 'skipGame') { if (s.i >= 0 && s.i < s.lineup.length) nextGame(s, now); return }
  if (m.type === 'pass') {
    const d = s.ph.d
    if (k !== 'pavio.play' || d.holder !== p || m.to === p || now < d.since) return
    add(s, p, 10)
    d.from = p; d.holder = person(s, m.to); d.since = now + 500; d.hops++; d.task = TASKS[rnd(TASKS.length)]; d.seed = rnd(1e6); return
  }
  if (m.type === 'miss' || m.type === 'gas') { // errar o desafio ou jogar gasolina encurta o pavio
    const d = s.ph.d
    if (k !== 'pavio.play' || (m.type === 'miss') !== (d.holder === p) || (m.type === 'gas' && d.gas?.includes(p))) return
    if (m.type === 'gas') (d.gas ??= []).push(p); else d.miss = (d.miss ?? 0) + 1
    s.ph.end = Math.max(now + 1200, s.ph.end! - (m.type === 'gas' ? 2500 : 1800)); return
  }
  if (m.type === 'rx') {
    const l = s.ph.rx ?? [], n = (l.at(-1)?.n ?? 0) + 1
    if (!(m.e >= 0 && m.e < 5) || l.some(x => x.p === p && now - x.t < 350)) return
    s.ph.rx = [...l, { n, p, e: Math.floor(m.e), t: now }].slice(-10); return
  }
  if (m.type === 'goat') {
    if (k === 'galinha.play' && p !== s.g.rounds[s.g.r].who && !s.ph.d.sab.includes(p)) s.ph.d.sab.push(p)
    return
  }
  if (m.type === 'hold') {
    if (k === 'hold') { s.ph.in[p] = !!m.on; if (complete(s, a)) resolve(s, a, now) }
    else if (k === 'count' && !m.on && s.ph.d.all && s.ph.d.breaks < 3) go(s, now, 'hold', 60, { breaks: s.ph.d.breaks + 1, broke: p })
    return
  }
  if (m.type === 'in') {
    if (['lobby', 'pavio.play', 'hold', 'count', 'awards'].includes(k)) return
    if (k === 'tribunal.def' && p !== s.ph.d.accused) return
    s.ph.in[p] = clean(s, p, m.v, now)
    if (complete(s, a)) resolve(s, a, now)
  }
}

/** A foto da careta já foi guardada pelo servidor: registra a participação. */
export function snapped(s: State, a: Active, p: Pid, at: number, now: number) {
  const key = faceKey(s)
  if (s.ph.k !== 'careta.snap' || s.ph.at !== at) throw new GameError('O tempo dessa foto acabou.')
  s.ph.in[p] = true
  if (complete(s, a)) resolve(s, a, now)
  return key
}

/** O que cada celular pode ver. Tudo que é segredo fica no servidor. */
export function view(s: State, p: Pid | null) {
  const { k, at, d } = s.ph, r = s.g.rounds[s.g.r], me = p ?? ''
  let x: any = {}
  switch (k) {
    case 'confess': x = { qs: s.qs, dial: p && DIALS[s.dials[p] ?? 0], target: p && (s.target[p] ?? null) }; break
    case 'intro': x = { game: d.game }; break
    case 'board': x = { gain: s.g.gain, next: s.lineup[s.i + 1] ?? null }; break
    case 'taca.play': x = { ...d, orders: r.orders }; break
    case 'voz.guess': x = r.kind === 'qual' ? { kind: r.kind, q: r.q, who: r.author, opts: r.opts, yours: r.author === me } : { kind: 'quem', q: r.q, text: r.text, yours: r.author === me }; break
    case 'voz.show': x = { ...d, q: r.q, text: r.text, kind: r.kind, opts: r.opts, right: r.right }; break
    case 'pavio.play': case 'pavio.show': x = { ...d, cat: r.cat }; break
    case 'regua.guess': case 'regua.show': x = { ...d, who: r.who, dial: DIALS[r.dial] }; break
    case 'meia.play': case 'meia.show': x = { ...d, target: r.target, hide: r.hide, mode: r.mode }; break
    case 'retrato.draw': { const m = s.g.rounds.find((y: any) => y.artist === me); x = { until: d.until, subject: m?.subject, scene: m?.scene }; break }
    case 'retrato.guess': case 'retrato.show': x = { ...d, artist: r.artist, strokes: r.strokes, options: r.options }; break
    case 'penetra.talk': x = { word: p && r.order.includes(p) ? (p === r.penetra ? r.odd : r.word) : null, order: r.order }; break
    case 'penetra.show': case 'taca.show': case 'sopro.play': case 'sopro.show': case 'seria.show': x = d; break
    case 'galinha.play': case 'galinha.show': x = { ...d, who: r.who }; break
    case 'careta.snap': case 'careta.vote': case 'careta.show': x = { ...d, face: r.face, key: faceKey(s) }; break
    case 'seria.play': x = { ...d, lines: r.lines }; break
    case 'tribunal.vote': x = { charge: r.charge }; break
    case 'tribunal.def': case 'tribunal.verdict': case 'tribunal.show': x = { ...d, charge: r.charge, words: r.words }; break
    case 'hold': case 'count': x = { ...d, on: s.ph.in }; break
    case 'awards': x = {
      titles: d.titles, log: s.log ?? [],
      wishes: joined(s).filter(q => s.conf[q]?.wish && s.target[q]).map(q => ({ from: q, to: s.target[q], text: s.conf[q]!.wish })),
    }; break
  }
  return {
    code: s.code, me: p, k, at, end: k === 'pavio.play' ? null : d.until ?? s.ph.end,
    game: s.i >= 0 && s.i < s.lineup.length ? s.lineup[s.i] : null, step: s.i + 1, total: s.lineup.length, cam: s.lineup.includes('seria'), test: !!s.test,
    r: s.g.r + 1, rs: s.g.rounds.length, d: x, mine: s.ph.in[me], rx: s.ph.rx?.map(({ n, p, e }) => ({ n, p, e })) ?? [], isIn: me in s.ph.in,
    prize: s.prize ?? 100, players: joined(s).map(q => ({ id: q, name: nameIn(s, q), score: s.players[q]!.score, photoV: s.players[q]!.photoV, done: q in s.ph.in, bot: !!s.bots?.includes(q) })),
  }
}
export type View = ReturnType<typeof view>
