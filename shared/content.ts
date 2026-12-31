export type Pid = 'roberto' | 'jesus' | 'mariane' | 'nathan' | 'isadora'
export const PEOPLE: { id: Pid; name: string; color: string; fire: string }[] = [
  { id: 'roberto', name: 'Roberto', color: '#ff5a36', fire: 'Crisântemo' },
  { id: 'jesus', name: 'Jesus', color: '#ffc21a', fire: 'Chorão' },
  { id: 'mariane', name: 'Mariane', color: '#3ddc97', fire: 'Palmeira' },
  { id: 'nathan', name: 'Nathan', color: '#4cb8ff', fire: 'Saturno' },
  { id: 'isadora', name: 'Isadora', color: '#ff7ac6', fire: 'Espiral' },
]
export const PIDS = PEOPLE.map(p => p.id)
export const nameOf = (id?: string | null) => PEOPLE.find(p => p.id === id)?.name ?? '???'

export type GameId = 'taca' | 'voz' | 'pavio' | 'regua' | 'meia' | 'retrato' | 'penetra' | 'tribunal' | 'sopro' | 'galinha' | 'careta' | 'seria'
export const GAMES: Record<GameId, { name: string; tag: string; how: string[]; min: number; go: string }> = {
  taca: { name: 'Taça Cheia', tag: 'Seu celular virou bandeja', min: 1, go: 'Encher minha taça',
    how: ['Levanta do sofá, preguiça, e deite o celular na palma da mão, tela para cima.', 'O jogo vai dar ordens. Todo mundo obedece ao mesmo tempo.', 'Inclinou, derramou. O que sobrar vira ponto. O que cair, você seca.'] },
  voz: { name: 'Voz Anônima', tag: 'Deu merda: as confissões vazaram', min: 4, go: 'Pode ler',
    how: ['A confissão aparece aos pedaços, com tarja de polícia. Quanto antes você acertar, mais vale.', 'Às vezes é o contrário: a gente dá o nome, você acha o podre.', 'Resposta não volta atrás. Se for sua, faça a egípcia: cada trouxa enganado vira ponto seu.'] },
  pavio: { name: 'Pavio Curto', tag: 'Desarma, joga e reza', min: 4, go: 'Acender',
    how: ['A bomba cai no seu celular com um desafio relâmpago: cortar fio, sacudir, esmurrar, fazer conta, falar bobagem.', 'Cumpriu? Jogue em alguém. Errou? O pavio encurta.', 'Quem está de fora pode jogar gasolina uma vez por rodada. Seja péssimo.'] },
  regua: { name: 'Régua da Verdade', tag: 'Você conhece mesmo essa gente?', min: 3, go: 'Medir',
    how: ['Cada pessoa já deu uma nota secreta para si no confessionário.', 'Arraste o ponteiro até a nota que você acha que ela deu.', 'Quanto mais perto, mais pontos.'] },
  meia: { name: 'Meia-Noite às Cegas', tag: 'O relógio vai sumir', min: 2, go: 'Confio em mim',
    how: ['A contagem começa e, de repente, some.', 'Continue contando na cabeça, se tiver sobrado alguma coisa aí dentro.', 'Toque na tela no zero de verdade. Cada rodada tem uma sacanagem diferente, e a gente avisa qual.'] },
  retrato: { name: 'Retrato Falado', tag: 'Desenhe mal, mas desenhe com fé', min: 6, go: 'Pegar o lápis',
    how: ['Você recebe em segredo uma pessoa do grupo numa situação ridícula.', 'Desenhe em 75 segundos. Escrever não vale.', 'O grupo escolhe a legenda certa. Desenho entendido rende pontos para os dois lados.'] },
  penetra: { name: 'Penetra na Festa', tag: 'Tem gente aqui sem convite', min: 6, go: 'Ver minha palavra',
    how: ['Todo mundo recebe a mesma palavra, menos uma pessoa. E ela não sabe.', 'Na sua vez, dê uma pista curta em voz alta. Vaga demais levanta suspeita, óbvia demais entrega a palavra.', 'Depois, votem em quem parece estar na festa errada.'] },
  sopro: { name: 'Apaga Essa Porra', tag: 'Pulmão ou vergonha', min: 1, go: 'Liberar o microfone',
    how: ['O bolo está pegando fogo. Sopre no microfone, embaixo do celular.', 'As velas são daquelas desgraçadas que reacendem.', 'São 25 segundos. Quem apagar mais, ganha. Cuspir é por sua conta.'] },
  galinha: { name: 'Galinha Tenor', tag: 'Ela só voa se você gritar', min: 4, go: 'Aquecer a garganta',
    how: ['Uma pessoa por vez. Gritou, a galinha sobe. Calou, ela cai.', 'Desvie dos rojões e vá o mais longe que a dignidade permitir.', 'Quem assiste pode soltar um bode no caminho, uma vez por voo.'] },
  careta: { name: 'Imitação Barata', tag: 'Sua cara vai virar prova', min: 3, go: 'Liberar a câmera',
    how: ['O jogo pede uma cara. Você tem poucos segundos para achar ela aí dentro.', 'A câmera dispara sozinha, na hora que ela quiser.', 'O grupo vota na melhor atuação. Não existe segunda foto.'] },
  seria: { name: 'Cara de Enterro', tag: 'Riu, morreu', min: 2, go: 'Estou de luto',
    how: ['A câmera vigia a sua boca. Sorriu, está fora.', 'Quem for sorteado lê a frase em voz alta, com a cara mais séria do mundo.', 'A imagem não sai do seu celular. A vergonha sai.'] },
  tribunal: { name: 'Tribunal do Réveillon', tag: 'Ninguém vira o ano impune', min: 5, go: 'Ordem no recinto',
    how: ['O jogo lê uma acusação e o grupo aponta alguém.', 'A pessoa acusada se defende em voz alta e precisa enfiar três palavras absurdas no meio.', 'O júri decide. Absolvição vale muito ponto.'] },
}
export const FULL: GameId[] = ['taca', 'voz', 'pavio', 'galinha', 'regua', 'careta', 'meia', 'retrato', 'sopro', 'penetra', 'seria', 'tribunal']
export const QUICK: GameId[] = ['taca', 'voz', 'galinha', 'pavio', 'careta', 'seria']

export const QUESTIONS = [
  'Qual foi a compra mais burra que você fez este ano?',
  'Que mentira você contou este ano e está sustentando até hoje?',
  'Qual foi a pior ideia que você teve sem nem ter bebido?',
  'Que música você canta berrando e nega na delegacia?',
  'O que você faz em casa que, se filmassem, você mudava de país?',
  'Que talento completamente inútil você tem orgulho de ter?',
  'Por qual motivo te expulsariam do BBB na primeira semana?',
  'Que assunto você finge que entende só balançando a cabeça?',
  'Qual é a sua desculpa oficial para dar o cano nos outros?',
  'Qual foi o maior mico que você passou e achou que ninguém viu?',
  'Qual seria o título da sua biografia não autorizada?',
  'Qual foi a última coisa ridícula que te fez chorar?',
  'Por qual motivo idiota você já ficou de mal com alguém?',
  'Que promessa de ano novo você faz todo ano, na maior cara de pau?',
  'Se a sua geladeira desse entrevista, qual podre ela contaria?',
  'O que você faria com o celular desbloqueado de alguém daqui por cinco minutos?',
  'Qual foi a mensagem que você mandou e quis jogar o celular no mar?',
  'O que você já comeu escondido para não ter que dividir?',
  'Qual é a coisa mais velha e nojenta que você se recusa a jogar fora?',
  'Que opinião sua faria este grupo te expulsar agora?',
  'O que tem na sua gaveta da bagunça que ninguém consegue explicar?',
  'Qual foi a sua maior gambiarra dentro de casa?',
  'O que você faz no mercado que irrita quem vai junto?',
  'Qual foi a última coisa que você quebrou e não contou para ninguém?',
  'Qual pedido de delivery te dá vergonha do entregador?',
  'Que tarefa de casa você finge que não viu?',
  'Qual aparelho você bate para funcionar?',
]

export const DIALS: [string, string, string][] = [
  ['Quanto tempo você dura num apocalipse zumbi?', 'morro procurando o carregador', 'mando nos sobreviventes'],
  ['Qual é o seu nível de drama com 37,2 de febre?', 'nem notei', 'já dividi a herança'],
  ['Um segredo guardado com você está...', 'no grupo da família', 'enterrado comigo'],
  ['Quão bem você dança depois da terceira taça?', 'chamam o SAMU', 'abrem a roda'],
  ['Quando você diz "tô chegando", onde você está?', 'no banho', 'na porta, com gelo'],
  ['Quanto você precisa ter razão numa discussão?', 'deixo pra lá', 'volto três dias depois com provas'],
  ['Quão forte você é contra uma promoção?', 'comprei duas', 'sou uma rocha'],
  ['Quão perto você está de largar tudo e vender coco na praia?', 'odeio areia', 'já escolhi o facão'],
  ['Qual é o seu nível na cozinha?', 'queimei um miojo', 'me chama de chef, porra'],
  ['Quanto você stalkeia alguém antes de conhecer?', 'vou às cegas', 'sei o CPF do cachorro'],
  ['Quanto você quer ganhar este jogo?', 'vim pela comida', 'acabo amizade se precisar'],
  ['Quão rápido você perdoa um +4 no Uno?', 'já esqueci', 'está no meu testamento'],
  ['Qual é a sua dignidade média às 4 da manhã?', 'não encontrada', 'impecável'],
  ['Quanto você aguenta um áudio de 6 minutos?', 'apago sem ouvir', 'ouço e respondo com um de 8'],
  ['Quanto tempo a roupa limpa mora na cadeira do seu quarto?', 'dobro na hora', 'a cadeira já virou armário'],
  ['Quanto você manda no controle do ar-condicionado?', 'aceito o que vier', 'é meu e está no 17'],
  ['Quão rápido você responde o grupo da família?', 'silenciado até 2090', 'bom dia com figurinha às 6h'],
  ['Sua coragem de abrir o app do banco em janeiro?', 'só com oração', 'abro cantando'],
]

export const BOMBS = [
  'Desculpas de merda para não lavar a louça', 'Motivos para fugir de uma festa sem dar tchau',
  'Coisas que alguém deste grupo diria num áudio de 6 minutos', 'Promessas que morrem até 4 de janeiro',
  'Coisas nojentas que moram no fundo de uma bolsa', 'Nomes horríveis para um cachorro', 'Frases que dão medo de ouvir no elevador',
  'O que pular no lugar das sete ondas', 'Presentes de amigo secreto que acabam com a amizade', 'Músicas que todo mundo canta errado e com confiança',
  'Coisas que ficam uma péssima ideia às 3 da manhã', 'Elogios que na verdade são ofensa',
  'Nomes de drinks que te derrubam só de ler', 'O que nunca dizer num primeiro encontro', 'Coisas para gritar quando a uva-passa aparece no arroz',
  'O que não dizer para a sogra na ceia', 'Mensagens para nunca mandar bebendo', 'Motivos para te barrarem na porta do céu',
  'Merdas que {n} faria se ganhasse na Mega da Virada', 'Títulos de filme ruim sobre a vida de {n}', 'Profissões secretas de {n}',
  'Motivos para {n} aparecer no Cidade Alerta', 'Superpoderes inúteis que combinam com {n}', 'O que {n} grita na montanha-russa',
  'Coisas que {n} faria no primeiro dia na presidência', 'Coisas que Jesus fala ao vivo na Kick para três pessoas',
  'Coisas que todo casal briga no mercado', 'Desculpas para não ir ao almoço de domingo', 'Coisas que somem dentro de casa', 'O que se fala quando o Wi-Fi cai',
  'Frases que toda mãe repete', 'Coisas que o vizinho faz só para irritar', 'Motivos para brigar pelo controle remoto', 'Coisas que ninguém faz na segunda-feira',
  'Vantagens de Nathan ser solteiro', 'O que Roberto e Isadora discutem no carro', 'O que Jesus e Mariane pedem no delivery e se arrependem',
]

export const SCENES = [
  'pulando sete ondas de salto alto e caindo na segunda', 'perdendo uma briga para um peru de Natal', 'sendo estátua numa praça cheia de pombo',
  'fugindo de um ganso armado', 'casando com uma air fryer', 'cobrando dinheiro do Papai Noel', 'na capa de uma revista de pesca, sem peixe',
  'surfando numa pizza de calabresa', 'dormindo em pé no show da virada', 'tentando fazer baliza com um disco voador', 'cantando ópera no chuveiro sem água',
  'estourando o champanhe na própria cara', 'num desfile de carnaval de uma pessoa só', 'passeando com um dragão na coleira', 'fazendo ioga em cima de um camelo puto da vida',
  'fugindo com a travessa inteira de coxinha', 'levando nocaute do despertador', 'virando super-herói de pijama e pantufa',
  'travando a coluna no meio da dança', 'chorando abraçando um botijão de gás', 'fazendo reunião de status no meio de uma luta de boxe',
  'discutindo com o GPS e perdendo', 'carregando todas as sacolas do mercado de uma vez', 'montando um guarda-roupa sem manual', 'brigando com o lençol de elástico',
  'esperando o motoboy no frio de pijama', 'fugindo da louça pela janela', 'tentando matar uma barata voadora com um chinelo',
]

export const PAIRS: [string, string][] = [
  ['Champanhe', 'Cerveja'], ['Roda-gigante', 'Montanha-russa'], ['Amigo secreto', 'Festa surpresa'], ['Uva-passa', 'Azeitona'],
  ['Fogos de artifício', 'Trovão'], ['Feijoada', 'Churrasco'], ['Karaokê', 'Chuveiro'], ['Ressaca', 'Gripe'], ['Hotel', 'Hospital'],
  ['Casamento', 'Velório'], ['Pijama', 'Moletom'], ['Coxinha', 'Pastel'], ['Dentista', 'Depilação'], ['Novela', 'Barraco'],
  ['Academia', 'Escada'], ['Panetone', 'Bolo'], ['Sogra', 'Síndico'], ['Ex', 'Boleto'], ['Áudio longo', 'Podcast'], ['Banheiro químico', 'Elevador'],
  ['Louça', 'Roupa suja'], ['Mercado', 'Farmácia'], ['Ar-condicionado', 'Ventilador'], ['Grupo da família', 'Grupo do condomínio'], ['Delivery', 'Marmita'], ['Aniversário de namoro', 'Dia dos Namorados'],
]

export const CHARGES = [
  'dizer "tô chegando" ainda de toalha', 'visualizar, rir sozinho e deixar no vácuo', 'comer a última fatia e ajudar a procurar',
  'escolher o restaurante e reclamar do restaurante', 'mandar "precisamos conversar" e ir dormir', 'cantar tudo errado com a confiança de quem compôs',
  'roncar no filme inteiro e depois criticar o final', 'postar a única foto em que só essa pessoa saiu bem', 'inventar regra nova quando está perdendo',
  'marcar uma reunião que podia ser um áudio de 8 segundos', 'criar o grupo da viagem e não ir na viagem', 'soltar um pum e olhar feio para outra pessoa', 'sumir na hora de rachar a conta',
  'gritar "última!" e pedir mais quatro', 'começar a dieta às 23h59 com um pastel na mão', 'mandar mensagem para ex e chamar de encerramento de ciclo',
  'usar o banheiro da visita e não avisar que era melhor esperar',
  'dizer "tanto faz" e recusar as sete opções de jantar', 'deixar um dedinho de suco na jarra para não ter que lavar', 'apertar soneca nove vezes com gente dormindo do lado',
  'começar a série em casal e assistir ao próximo episódio escondido', 'guardar a panela suja dentro do forno', 'pôr o ar no 17 e pedir coberta',
  'trocar o rolo de papel e deixar em cima do rolo vazio', 'dizer "não quero" e comer metade da batata dos outros',
]
export const WORDS = [
  'capivara', 'boleto', 'betoneira', 'coentro', 'ventilador', 'pochete', 'furadeira', 'maionese', 'karatê', 'submarino',
  'cartório', 'flamingo', 'lasanha', 'pantufa', 'dinossauro', 'chinelo', 'sanfona', 'imposto', 'horóscopo', 'pamonha', 'bigode', 'trampolim',
]

export const ORDERS = [
  'Troque de mão, sem frescura', 'Fique num pé só, tipo flamingo', 'Dê uma volta completa, sem cair', 'Agacha e levanta. Se o joelho deixar',
  'Marche igual soldado', 'Ande como quem precisa muito do banheiro', 'Encare alguém sem rir', 'Bandeja lá em cima!', 'Brinde de cotovelo com alguém', 'Cinco passos para trás. Cuidado com o sofá',
]

export const FACES = [
  'pisou descalço no cocô do cachorro, no escuro', 'viu a fatura do cartão de dezembro', 'está segurando um pum no elevador lotado',
  'mandou áudio falando mal da pessoa para a própria pessoa', 'mordeu a coxinha e o recheio era uva-passa', 'está com o olho cheio de xampu e não acha a toalha',
  'recebeu meia de presente e precisa fingir alegria', 'ouviu a tia perguntar do emprego na ceia', 'soltou o celular e está vendo ele cair em câmera lenta',
  'acabou de lembrar que deixou o ferro ligado', 'está espirrando faz 40 segundos e o espirro não vem', 'ganhou no bicho e não pode contar para ninguém',
  'ouviu "a gente precisa conversar" no meio do jantar', 'abriu o pote de sorvete e era feijão', 'acordou e percebeu que não era sábado', 'viu a visita chegando com a casa de pernas para o ar',
]
export const LINES = [
  'O pepino pediu demissão.', 'Minha tia foi mordida por um pão.', 'Senhoras e senhores, o meu pé dormiu primeiro.', 'O tamanduá não aceita Pix.',
  'Eu não peidei. Foi o futuro.', 'Doutor, eu comi o termômetro?', 'Enterraram o vovô com o controle da televisão.', 'O pombo sabe o que você fez.',
  'Meu advogado é uma capivara, e ela é ótima.', 'Briguei com a maçaneta e ela ganhou.', 'Quem botou chinelo no peru?', 'O padre pediu para eu parar de aplaudir.',
  'Passei hidratante. Era maionese.', 'A cegonha me trouxe e pediu reembolso.', 'O gato assinou o contrato.', 'Eu vi o Papai Noel no Serasa.',
  'O meu joelho esquerdo se chama Cláudio.', 'A geladeira me chamou de caloteiro.', 'Silêncio. O queijo está ouvindo.', 'Com licença, isso é um sofá ou o seu tio?',
  'Amor, a máquina de lavar foi embora.', 'O boleto me mandou bom dia.', 'Achei uma meia. Ela pediu asilo.', 'O pote era de sorvete. Era feijão. Eu chorei.', 'O síndico me bloqueou na vida real.',
  'O micro-ondas apitou e eu pedi desculpa.',
]

/** Prêmio de quem vencer a noite, em reais. */
export const PRIZE = 100

/** Desafios relâmpago da bomba. O sorteio repete os mais divertidos. */
export const TASKS = ['fio', 'soco', 'fala', 'sacode', 'conta', 'ordem', 'fio', 'soco'] as const
export type Task = typeof TASKS[number]
export const EMOJI = ['🍅', '😂', '💩', '👏', '🔥']

export const COUPLES: [Pid, Pid][] = [['roberto', 'isadora'], ['jesus', 'mariane']]
/** O par da pessoa, ou null para quem está solteiro. */
export const partnerOf = (p?: string | null): Pid | null => { const c = COUPLES.find(x => x.includes(p as Pid)); return c ? c[0] === p ? c[1] : c[0] : null }
