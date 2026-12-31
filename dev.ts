// Servidor local: Vite + a mesma função da Vercel. Precisa de DATABASE_URL.
import { createServer } from 'node:http'
import { createServer as vite } from 'vite'
import { POST } from './api/game.ts'
const v = await vite({ server: { middlewareMode: true, hmr: false }, appType: 'spa' })
createServer(async (req, res) => {
  if (req.url !== '/api/game') return v.middlewares(req, res)
  const parts: Buffer[] = []
  for await (const c of req) parts.push(c as Buffer)
  const r = await POST(new Request('http://x/', { method: 'POST', body: Buffer.concat(parts).toString() }))
  res.writeHead(r.status, { 'content-type': 'application/json' }).end(await r.text())
}).listen(5173, () => console.log('http://localhost:5173'))
