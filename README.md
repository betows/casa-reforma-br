# Meia-Noite e Cinco

Party game para jogar no navegador do celular, de 3 a 8 pessoas. Cada um entra com o próprio nome.

Um abre a sala e manda o link. Cada pessoa passa pelo **confessionário** (selfie, três confissões, uma nota e uma profecia) e os jogos usam esse material contra o grupo.

| Jogo | O que acontece |
| --- | --- |
| Taça Cheia | O celular vira bandeja: obedeça às ordens sem derramar (sensor de movimento) |
| Voz Anônima | De quem é esta confissão? |
| Pavio Curto | Fale algo do tema e jogue a bomba em outro celular |
| Régua da Verdade | Adivinhe a nota que a pessoa deu para si |
| Meia-Noite às Cegas | O relógio some e mente; toque exatamente no zero |
| Retrato Falado | Desenhe uma pessoa do grupo numa situação ridícula |
| Penetra na Festa | Uma pessoa recebeu a palavra errada e não sabe |
| Tribunal do Réveillon | Defesa em voz alta com três palavras absurdas |
| Galinha Tenor | A galinha voa enquanto você grita no microfone; os outros soltam bodes |
| Apaga Essa Porra | Sopre no microfone para apagar velas que reacendem |
| Imitação Barata | Careta na câmera, disparo surpresa, votação |
| Cara de Enterro | A câmera detecta o sorriso: riu, saiu |

Som e vídeo são processados no próprio celular. Só a selfie e as fotos da Imitação Barata vão para o banco. Quem negar uma permissão joga pela alternativa de toque.

No fim, todo mundo segura o pavio junto para o ano virar, e as profecias são abertas.

Depois vêm a cerimônia do prêmio (escolhido na sala; opções em `PRIZES`, no `shared/content.ts`) e a retrospectiva em stories, que ficam salvas no link da sala.

Para testar sozinho, abra `/?teste=1`: robôs ocupam as outras vagas (`shared/bots.ts`).

## Mudar os textos

Perguntas, acusações, temas da bomba e desenhos ficam em `shared/content.ts`. É só acrescentar linhas às listas. `{n}` vira o nome de alguém.

## Rodar

```bash
npm install
```

```bash
psql "$DATABASE_URL" -f schema.sql
```

```bash
DATABASE_URL=postgres://... npm run dev
```

`shared/engine.ts` tem as regras (só no servidor; `view()` decide o que cada celular pode ver), `api/game.ts` é a única função e `src/` é a interface. A detecção de sorriso usa o [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0). `npm test` simula noites inteiras.
