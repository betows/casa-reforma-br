# Meia-Noite e Cinco

Party game de fim de ano para jogar no celular: Roberto, Jesus, Mariane, Nathan e Isadora.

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

No fim, todo mundo segura o pavio junto para o ano virar, e as profecias são abertas.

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

`shared/engine.ts` tem as regras (só no servidor; `view()` decide o que cada celular pode ver), `api/game.ts` é a única função e `src/` é a interface. `npm test` simula noites inteiras.
