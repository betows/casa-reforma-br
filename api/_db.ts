import pg from 'pg'
// pg devolve bigint como string; aqui são milissegundos e cabem em number
pg.types.setTypeParser(20, Number)
let pool: pg.Pool | undefined
export function db() {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 })
    // o Neon encerra conexões ociosas; sem este ouvinte, isso derrubaria o processo
    pool.on('error', e => console.warn('conexão ociosa encerrada:', e.message))
  }
  return pool
}
