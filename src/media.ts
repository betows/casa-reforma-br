// Microfone, câmera e detecção de sorriso. Tudo é processado no próprio celular.
let mic: { s: MediaStream; ac: AudioContext; an: AnalyserNode; f: Uint8Array<ArrayBuffer>; t: Float32Array<ArrayBuffer> } | null = null
let cam: MediaStream | null = null
const alive = (s?: MediaStream | null) => !!s?.getTracks().some(t => t.readyState === 'live')

export async function openMic() {
  if (alive(mic?.s)) return true
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    const ac = new AudioContext(); await ac.resume()
    const an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .3; ac.createMediaStreamSource(s).connect(an)
    mic = { s, ac, an, f: new Uint8Array(an.frequencyBinCount), t: new Float32Array(an.fftSize) }
    return true
  } catch { return false }
}
export const hasMic = () => alive(mic?.s)
export function closeMic() { mic?.s.getTracks().forEach(t => t.stop()); mic?.ac.close().catch(() => {}); mic = null }
/** Volume de 0 a 1 e força de sopro (grave turbulento bem em cima do microfone). */
export function hear() {
  if (!mic) return { vol: 0, blow: 0 }
  mic.an.getFloatTimeDomainData(mic.t); mic.an.getByteFrequencyData(mic.f)
  let e = 0; for (const v of mic.t) e += v * v
  const db = 20 * Math.log10(Math.sqrt(e / mic.t.length) + 1e-6), hz = mic.ac.sampleRate / mic.an.fftSize
  let lo = 0; const n = Math.max(3, Math.round(300 / hz)); for (let i = 1; i <= n; i++) lo += mic.f[i]
  return { vol: Math.max(0, Math.min(1, (db + 42) / 34)), blow: Math.max(0, Math.min(1, (lo / n - 165) / 75)) * Math.max(0, Math.min(1, (db + 34) / 14)) }
}

export async function openCam() {
  if (alive(cam)) return true
  try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }); return true } catch { return false }
}
export const camStream = () => alive(cam) ? cam : null
export function closeCam() { cam?.getTracks().forEach(t => t.stop()); cam = null }

type Face = { detectForVideo: (v: HTMLVideoElement, t: number) => { faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[] } }
let face: Promise<Face | null> | null = null
/** Baixa o detector antes da hora para o jogo começar na hora certa. */
export const prefetchFace = () => { for (const u of ['/mp/vision_wasm_internal.js', '/mp/vision_wasm_internal.wasm', '/face.task']) fetch(u, { priority: 'low' } as any).then(r => r.arrayBuffer()).catch(() => {}) }
export function loadFace() {
  return face ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision'), fs = await FilesetResolver.forVisionTasks('/mp')
    const opt = (delegate: 'GPU' | 'CPU') => ({ baseOptions: { modelAssetPath: '/face.task', delegate }, runningMode: 'VIDEO' as const, numFaces: 1, outputFaceBlendshapes: true })
    return await FaceLandmarker.createFromOptions(fs, opt('GPU')).catch(() => FaceLandmarker.createFromOptions(fs, opt('CPU'))) as Face
  })().catch(e => { console.warn('sem detector de rosto', e); face = null; return null })
}
/** Sorriso de 0 a 1, ou null se não há rosto na imagem. */
export function smile(f: Face, v: HTMLVideoElement) {
  const c = f.detectForVideo(v, performance.now()).faceBlendshapes?.[0]?.categories
  if (!c) return null
  const g = (n: string) => c.find(x => x.categoryName === n)?.score ?? 0
  return (g('mouthSmileLeft') + g('mouthSmileRight')) / 2
}
