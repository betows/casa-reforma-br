import { useState } from 'preact/hooks'
import { type Pid } from '../../shared/content'
import { nameOf } from '../cast'
import { Btn, Face, Screen, Waiting, colorOf, printSelfie, useGame } from '../ui'

const HINTS = ['A verdade, sem cagaço. Ninguém sabe que é você. Ainda.', 'Sem assinar. O jogo vai ler isso em voz alta.', 'Quanto mais específico, maior a vergonha.']
export function Dial({ v, set, lo, hi, color }: { v: number; set?: (n: number) => void; lo: string; hi: string; color?: string }) {
  return <div class="dial" style={{ '--v': v, '--pc': color ?? '#ffc21a' } as any}>
    <output>{v}</output>
    <input type="range" min={0} max={100} value={v} disabled={!set} aria-label="Nota de 0 a 100" onInput={e => set?.(+(e.target as HTMLInputElement).value)} />
    <div class="ends"><span>{lo}</span><span>{hi}</span></div>
  </div>
}
export function Confess() {
  const { view, d, me, photos, photo, submit } = useGame(), key = `rascunho-${view.code}-${view.at}`
  const [f, setF] = useState<{ step: number; answers: string[]; dial: number; wish: string }>(() => {
    try { return JSON.parse(localStorage.getItem(key)!) || 0 } catch { return 0 as any }
  })
  const c = f || { step: 0, answers: ['', '', ''], dial: 50, wish: '' }
  const [busy, setBusy] = useState(false), [bad, setBad] = useState('')
  const up = (o: any) => { const n = { ...c, ...o }; setF(n); try { localStorage.setItem(key, JSON.stringify(n)) } catch { /* sem espaço */ } }
  if (!me) return <Screen theme="papel"><div class="mid"><h1>Confessionário aberto</h1><p class="lead">Cada pessoa está contando segredos no próprio celular. Espiou, morreu.</p><Waiting /></div></Screen>
  if (view.isIn) return <Screen theme="noite"><div class="mid"><h1>Agora já era</h1><p class="lead">Seus podres estão com a gente. Solte uns fogos no céu para esquecer.</p><Waiting text="Tem gente com muito pecado para digitar" /></div></Screen>
  const q = c.step - 1, next = () => up({ step: c.step + 1 })
  const file = async (e: any) => {
    const x = e.target.files?.[0]; if (!x) return
    setBusy(true); setBad('')
    try { if (await photo(await printSelfie(x, colorOf(me)))) next() } catch { setBad('Não consegui abrir essa foto. Tente outra.') }
    setBusy(false)
  }
  return <Screen theme="papel"><p class="round">Confessionário, {c.step + 1} de 6</p>
    {c.step === 0 && <div class="mid"><h1>Primeiro, sua cara no rótulo</h1><Face p={me} size={190} />
      <p class="lead">Faça a pior careta que conseguir. Ela vai te perseguir o jogo inteiro.</p>
      <label class={'btn' + (busy ? ' busy' : '')}><span>{busy ? 'Imprimindo...' : photos[me] ? 'Trocar a selfie' : 'Tirar selfie'}</span><input type="file" accept="image/*" capture="user" onChange={file} disabled={busy} /></label>
      {bad && <p role="alert">{bad}</p>}
      <button class="link" onClick={next}>{photos[me] ? 'Ficou ótima, continuar' : 'Pular a foto'}</button></div>}
    {q >= 0 && q < 3 && <form class="mid" key={q} onSubmit={e => { e.preventDefault(); if (c.answers[q].trim()) next() }}>
      <h1 class="q">{d.qs[q]}</h1>
      <textarea rows={3} maxLength={110} autoFocus aria-label={d.qs[q]} placeholder="Confesse aqui" value={c.answers[q]} onInput={e => up({ answers: c.answers.map((a, i) => i === q ? (e.target as any).value : a) })} />
      <p class="hint">{HINTS[q]}</p>
      <Btn type="submit" disabled={!c.answers[q].trim()}>Confessar</Btn>
      <button type="button" class="link" onClick={next}>Só falo com meu advogado</button></form>}
    {c.step === 4 && <div class="mid"><h1 class="q">{d.dial[0]}</h1><Dial v={c.dial} set={dial => up({ dial })} lo={d.dial[1]} hi={d.dial[2]} color={colorOf(me)} />
      <p class="hint">Sem mentir para si. O grupo vai tentar adivinhar e julgar.</p><Btn onClick={next}>Essa é a minha nota</Btn></div>}
    {c.step >= 5 && <form class="mid" onSubmit={e => { e.preventDefault(); submit({ answers: c.answers, dial: c.dial, wish: c.wish }) }}>
      {d.target && <Face p={d.target as Pid} size={110} />}
      <h1 class="q">Faça uma profecia para {nameOf(d.target)} no ano que vem</h1>
      <textarea rows={3} maxLength={140} aria-label="Sua profecia" placeholder="Até março, vai..." value={c.wish} onInput={e => up({ wish: (e.target as any).value })} />
      <p class="hint">Só será aberta no fim da noite, com sua assinatura.</p>
      <Btn type="submit" disabled={!c.wish.trim()}>Lacrar</Btn></form>}
    {c.step > 0 && <button class="link back" onClick={() => up({ step: c.step - 1 })}>Voltar</button>}
  </Screen>
}
