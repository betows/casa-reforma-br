import { randomBytes, randomInt } from 'node:crypto'
import type { PoolClient } from 'pg'
import { db } from './_db.js'
import { GameError, act, nameIn, newState, snapped, tick, view, type State } from '../shared/engine.js'
import { nextBot, runBots } from '../shared/bots.js'
import { MAX_NAME, PIDS, type Pid } from '../shared/content.js'

const ALIVE = 20_000
const LETTERS = 'ABCDEFGHJKLMNPRSTUVXZ'
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } })

async function active(c: { query: PoolClient['query'] }, code: string, now: number) {
  const r = await c.query('select pid from seen where code=$1 and at>$2', [code, now - ALIVE])
  return new Set<string>(r.rows.map((x: any) => x.pid))
}
const who = (s: State, token: unknown): Pid | null =>
  typeof token === 'string' && token ? PIDS.find(p => s.players[p]?.token === token) ?? null : null

const soonest = (a: number | null, b: number | null) => a === null ? b : b === null ? a : Math.min(a, b)

/** Trava a sala, aplica a mudança e grava se algo mudou. */
async function change(code: string, now: number, fn: (s: State, a: Set<string>, c: PoolClient) => unknown) {
  const c = await db().connect()
  try {
    await c.query('begin')
    const r = await c.query('select state, version from rooms where code=$1 for update', [code])
    if (!r.rowCount) throw new GameError('Sala não encontrada.')
    const s: State = r.rows[0].state, before = JSON.stringify(s)
    const a = await active(c, code, now)
    s.bots?.forEach(p => a.add(p))
    const late = tick(s, a, now)
    await fn(s, a, c)
    if (s.bots?.length) runBots(s, a, now)
    let v: number = r.rows[0].version
    if (late || JSON.stringify(s) !== before) {
      v++
      await c.query('update rooms set state=$2, version=$3, next_at=$4 where code=$1', [code, JSON.stringify(s), v, soonest(s.ph.end, nextBot(s))])
    }
    await c.query('commit')
    return { s, v }
  } catch (e) { await c.query('rollback').catch(() => {}); throw e } finally { c.release() }
}

async function handle(b: any) {
  const now = Date.now()
  if (b.op === 'create') {
    for (let i = 0; i < 8; i++) {
      const code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
      const r = await db().query('insert into rooms(code,state) values($1,$2) on conflict do nothing', [code, JSON.stringify({ ...newState(code, now), ...(b.test ? { test: true } : {}) })])
      if (r.rowCount) return { code }
    }
    throw new GameError('Não consegui abrir uma sala. Tente de novo.')
  }
  const code = String(b.code ?? '').toUpperCase().slice(0, 4)
  const out = (s: State, v: number, p: Pid | null) => ({ v, now: Date.now(), view: view(s, p) })

  if (b.op === 'join') {
    if (b.pid && !PIDS.includes(b.pid)) throw new GameError('Lugar inválido.')
    const name = String(b.name ?? '').replace(/[^\p{L}\p{N}\p{M}\p{Emoji_Presentation} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim()
    let pid: Pid = b.pid; const token = randomBytes(18).toString('base64url')
    const { s, v } = await change(code, now, async (s, _a, c) => {
      const free = (p: Pid) => !s.players[p] || !!s.bots?.includes(p)
      if (b.force) { // voltando ao próprio lugar por outro celular
        const old = s.players[pid]; if (!old) throw new GameError('Esse lugar está vazio. Entre com o seu nome.')
        old.token = token
      } else {
        if (!name) throw new GameError('Escreva o seu nome para entrar.')
        if (PIDS.some(p => !free(p) && nameIn(s, p).toLowerCase() === name.toLowerCase())) throw new GameError('Já tem alguém com esse nome. Use um apelido.')
        // se o fogo escolhido acabou de ser pego, fica com o próximo livre
        if (!pid || !free(pid)) { const p = PIDS.find(free); if (!p) throw new GameError('A sala encheu: cabem 8 pessoas. Dá para assistir.'); pid = p }
        const old = s.players[pid]; s.players[pid] = { token, name, score: old?.score ?? 0, photoV: 0 }
      }
      if (s.test) { // sala de teste: robôs ocupam as vagas livres
        s.bots = s.bots ? s.bots.filter(p => p !== pid) : PIDS.filter(p => p !== pid && !s.players[p]).slice(0, 4)
        for (const [i, p] of s.bots.entries()) s.players[p] ??= { name: ['Robô Zé', 'Robô Bia', 'Robô Tião', 'Robô Lu'][i], token: randomBytes(18).toString('base64url'), score: 0, photoV: 0 }
      }
      await c.query('insert into seen values($1,$2,$3) on conflict(code,pid) do update set at=$3', [code, pid, now])
    })
    return { token, pid, ...out(s, v, pid) }
  }
  if (b.op === 'poll') {
    let r = await db().query('select version, next_at, case when version is distinct from $2 or next_at<=$3::bigint then state end as state from rooms where code=$1', [code, b.v ?? null, now])
    if (!r.rowCount) throw new GameError('Sala não encontrada.')
    // presença: "me" só serve para manter a pessoa como ativa e exige o token quando o estado é lido
    let { state: s, version: v, next_at } = r.rows[0] as { state: State | null; version: number; next_at: number | null }
    if (PIDS.includes(b.pid) && b.token) {
      await db().query(`update seen set at=$3::bigint where code=$1 and pid=$2 and at<$3::bigint-4000
        and exists(select 1 from rooms where code=$1 and state->'players'->$2->>'token'=$4)`, [code, b.pid, now, b.token])
    }
    if (!s) return { v, now: Date.now() }
    if (next_at !== null && next_at <= now) ({ s, v } = await change(code, now, () => {}))
    const p = who(s, b.token)
    return b.token && !p ? { ...out(s, v, null), kicked: true } : out(s, v, p)
  }
  if (b.op === 'photos') {
    const r = await db().query("select pid, data from photos where code=$1 and pid like $2", [code, b.face ? `x:${String(b.face).replace(/[^0-9.]/g, '')}%` : '%'])
    return { photos: Object.fromEntries(r.rows.filter((x: any) => b.face || !x.pid.startsWith('x:')).map((x: any) => [x.pid.replace('x:', ''), x.data])) }
  }
  const { s, v } = await change(code, now, async (s, a, c) => {
    const p = who(s, b.token)
    if (!p) throw new GameError('Você saiu desta sala. Entre de novo.')
    a.add(p)
    if (b.op === 'photo' || b.op === 'snap') {
      if (typeof b.data !== 'string' || b.data.length > 90_000 || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(b.data)) throw new GameError('Foto inválida.')
      const pid = b.op === 'snap' ? `x:${snapped(s, a, p, b.at, now)}:${p}` : p
      await c.query('insert into photos values($1,$2,$3) on conflict(code,pid) do update set data=$3', [code, pid, b.data])
      if (b.op === 'photo') s.players[p]!.photoV = now
    } else if (b.op === 'act') act(s, a, p, b.m ?? {}, now)
    else throw new GameError('Operação desconhecida.')
  })
  const p = who(s, b.token)
  return p ? out(s, v, p) : { ...out(s, v, null), kicked: true } // saiu da sala por vontade própria
}

export async function POST(req: Request) {
  try {
    const raw = await req.text()
    if (raw.length > 400_000) return json({ error: 'Grande demais.' }, 413)
    return json(await handle(JSON.parse(raw)))
  } catch (e) {
    if (e instanceof GameError) return json({ error: e.message }, 400)
    if (e instanceof SyntaxError) return json({ error: 'Pedido inválido.' }, 400)
    console.error(e)
    return json({ error: 'O servidor tropeçou. Tentando de novo.' }, 500)
  }
}

/** Checagem de saúde: confirma que a função enxerga o banco e as três tabelas. */
export async function GET() {
  try {
    const t = Date.now()
    await db().query('select 1 from rooms r left join seen s using(code) left join photos p using(code) limit 1')
    return json({ ok: true, ms: Date.now() - t })
  } catch (e) { console.error(e); return json({ ok: false }, 500) }
}
