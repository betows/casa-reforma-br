import test from 'node:test'
import assert from 'node:assert/strict'
import { act, newState, snapped, tick, view, type State } from '../shared/engine.ts'
import { nextBot, runBots } from '../shared/bots.ts'
import { FULL, PIDS, type Pid } from '../shared/content.ts'

const val = (s: State, p: Pid): any => {
  const other = PIDS.find(q => q !== p && s.players[q])!
  switch (s.ph.k) {
    case 'confess': return { answers: ['segredo-' + p, 'b', 'c'], dial: 40, wish: 'sorte' }
    case 'taca.play': return 70
    case 'voz.guess': return s.g.rounds[s.g.r].kind === 'qual' ? 0 : other
    case 'penetra.vote': case 'tribunal.vote': return other
    case 'regua.guess': return 50
    case 'meia.play': return 300
    case 'retrato.draw': return [{ c: 0, w: 6, p: [1, 1, 50, 50] }]
    case 'sopro.play': return 12
    case 'galinha.play': return 200
    case 'seria.play': return p === 'jesus' ? 9000 : 40000
    case 'careta.vote': return other
    case 'retrato.guess': return 0
    default: return true
  }
}
const setup = (n: number) => {
  const s = newState('ABCD', 0), a = new Set<string>()
  for (const p of PIDS.slice(0, n)) { s.players[p] = { token: 't' + p, score: 0, photoV: 0, name: 'Nome ' + p }; a.add(p) }
  return { s, a }
}
for (const n of [3, 4, 5, 8]) for (const mode of ['todos respondem', 'ninguém responde']) test(`noite completa: ${n} pessoas, ${mode}`, () => {
  for (let run = 0; run < 40; run++) {
    const { s, a } = setup(n); let now = 1000; const seen = new Set<string>()
    act(s, a, 'roberto', { type: 'start', lineup: FULL }, now)
    for (let i = 0; i < 600 && s.ph.k !== 'awards'; i++) {
      now += 500; const { k, at } = s.ph; seen.add(k)
      for (const p of PIDS.slice(0, n)) {
        const v = view(s, p)
        assert.ok(!JSON.stringify(v).includes('"token"'))
        if (k === 'voz.guess') assert.equal((v.d as any).author, undefined); if (k === 'voz.guess') assert.equal((v.d as any).right, undefined)
        if (k === 'penetra.talk' || k === 'penetra.vote') assert.equal((v.d as any).penetra, undefined)
        if (k === 'pavio.play') assert.equal(v.end, null)
        if (k === 'retrato.guess') assert.equal((v.d as any).right, undefined)
      }
      if (k !== 'awards') assert.equal((view(s, null).d as any).log, undefined)
      if (k !== 'penetra.vote') assert.ok(Object.keys(view(s, 'roberto').d).length, k + ' sem dados')
      if (mode === 'todos respondem') for (const p of PIDS.slice(0, n)) {
        if (k === 'careta.snap') { if (s.ph.at === at) snapped(s, a, p, at, now); continue }
        try { act(s, a, p, k === 'hold' ? { type: 'hold', on: true, at } : { type: 'in', v: val(s, p), at }, now) } catch (e: any) { assert.match(e.message, /sua|seu|próprio|vez|sobre você/) }
      }
      if (s.ph.at === at) { now = s.ph.end!; tick(s, a, now) }
    }
    assert.equal(s.ph.k, 'awards')
    const log = (view(s, null).d as any).log
    assert.equal(log.filter((m: any) => m.t === 'placar').length, FULL.length)
    if (mode === 'todos respondem') for (const t of ['voz', 'boom', 'taca', 'sopro', 'galinha', 'meia', 'riso', 'arte', 'careta', 'penetra', 'juri']) assert.ok(log.some((m: any) => m.t === t), t)
    for (const g of FULL) if (mode === 'todos respondem') assert.ok([...seen].some(x => x.startsWith(g + '.')), g)
    assert.equal(Object.keys(s.ph.d.titles).length, n)
    for (const p of Object.values(s.players)) assert.ok(Number.isInteger(p!.score))
  }
})
test('bomba: só quem segura passa, e ação atrasada é ignorada', () => {
  const { s, a } = setup(5)
  act(s, a, 'roberto', { type: 'start', lineup: ['pavio'] }, 0)
  act(s, a, 'roberto', { type: 'skip', at: s.ph.at }, 10); act(s, a, 'roberto', { type: 'skip', at: s.ph.at }, 20)
  assert.equal(s.ph.k, 'pavio.play')
  const h = s.ph.d.holder as Pid, o = PIDS.filter(p => p !== h)
  act(s, a, o[0], { type: 'pass', to: o[1], at: s.ph.at }, 9000); assert.equal(s.ph.d.holder, h)
  act(s, a, h, { type: 'pass', to: o[1], at: 1 }, 9000); assert.equal(s.ph.d.holder, h)
  act(s, a, h, { type: 'pass', to: o[1], at: s.ph.at }, 9000); assert.equal(s.ph.d.holder, o[1])
})
test('contagem volta se alguém soltar', () => {
  const { s, a } = setup(3); s.ph = { k: 'hold', at: 5, end: 99, d: { breaks: 0 }, in: {} }
  for (const p of a) act(s, a, p as Pid, { type: 'hold', on: true, at: 5 }, 6)
  assert.equal(s.ph.k, 'count')
  act(s, a, 'jesus', { type: 'hold', on: false, at: s.ph.at }, 7)
  assert.equal(s.ph.k, 'hold'); assert.equal(s.ph.d.broke, 'jesus')
})

test('sala de teste: robôs jogam a noite inteira com uma pessoa parada', () => {
  for (let run = 0; run < 20; run++) {
    const { s, a } = setup(5); s.bots = PIDS.filter(p => p !== 'roberto'); let now = 1000; const acted = new Set<string>()
    act(s, a, 'roberto', { type: 'start', lineup: FULL }, now)
    for (let i = 0; i < 4000 && s.ph.k !== 'awards'; i++) {
      const b = nextBot(s); assert.ok(b === null || Number.isInteger(b)); now = Math.max(now + 1, Math.min(s.ph.end!, b ?? Infinity))
      if (now >= s.ph.end!) tick(s, a, now)
      const k = s.ph.k; runBots(s, a, now); if (Object.keys(s.ph.in).length > 1) acted.add(k)
    }
    assert.equal(s.ph.k, 'awards')
    for (const k of ['taca.play', 'voz.guess', 'careta.vote', 'penetra.vote', 'tribunal.verdict', 'retrato.guess', 'meia.play', 'sopro.play']) assert.ok(acted.has(k), k)
    assert.ok(s.log!.some(m => m.t === 'boom' && m.hops > 0)); assert.ok(s.log!.some(m => m.t === 'arte'))
  }
})

test('bomba: errar e jogar gasolina encurtam o pavio, sem repetir gasolina', () => {
  const { s, a } = setup(5)
  act(s, a, 'roberto', { type: 'start', lineup: ['pavio'] }, 0); act(s, a, 'roberto', { type: 'skip', at: s.ph.at }, 10); act(s, a, 'roberto', { type: 'skip', at: s.ph.at }, 20)
  const h = s.ph.d.holder as Pid, o = PIDS.find(p => p !== h)!, e = s.ph.end!, at = s.ph.at
  act(s, a, o, { type: 'gas', at }, 100); act(s, a, o, { type: 'gas', at }, 100); act(s, a, h, { type: 'gas', at }, 100); assert.equal(s.ph.end, e - 2500)
  act(s, a, h, { type: 'miss', at }, 100); act(s, a, o, { type: 'miss', at }, 100); assert.equal(s.ph.end, e - 4300)
})

test('nomes, prêmio e sala antiga', () => {
  const { s, a } = setup(5), at = s.ph.at, P = (p: string) => view(s, null).players.find(x => x.id === p)!
  assert.equal(P('jesus').name, 'Nome jesus'); assert.equal(view(s, null).prize, 0)
  act(s, a, 'mariane', { type: 'leave', at }, 1); assert.equal(view(s, null).players.length, 4)
  act(s, a, 'nathan', { type: 'prize', v: 200, at }, 1); act(s, a, 'nathan', { type: 'prize', v: 999, at }, 1); assert.equal(view(s, null).prize, 200)
  const old = setup(5).s; for (const p of Object.values(old.players)) { delete p!.name } delete old.prize
  const v = view(old, null); assert.deepEqual(v.players.map(p => p.name), ['Roberto', 'Jesus', 'Mariane', 'Nathan', 'Isadora']); assert.equal(v.prize, 100)
})
