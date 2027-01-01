import type { View } from '../shared/engine'
// quem está na sala aberta agora; a Room atualiza antes de desenhar cada tela
let cast: View['players'] = []
export const setCast = (p: View['players']) => { cast = p }
export const nameOf = (id?: string | null) => cast.find(p => p.id === id)?.name ?? '???'
