import { cpSync, mkdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
// o detector de rosto é servido pelo próprio site, sem depender de CDN
mkdirSync('public/mp', { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync('node_modules/@mediapipe/tasks-vision/wasm/' + f, 'public/mp/' + f)
export default defineConfig({ plugins: [preact()], build: { target: 'es2020' } })
