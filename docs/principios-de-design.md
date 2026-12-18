# Princípios de design do Quest Log

Desde 04/12/2026, todo desenho novo do Quest Log (no canvas ou no código) passa por estes princípios. O objetivo, nas palavras do Renato: deixar tudo o mais confortável possível para os olhos. A identidade visual ([`identidade-visual.md`](identidade-visual.md)) diz **o que** o app usa (cores, fontes, fitas VHS); este documento diz **como** organizar tudo isso numa tela.

Cada princípio tem três partes: o que ele é, a regra que vale no Quest Log e como conferir.

## Fontes

- Os 13 princípios fundamentais do design gráfico, no texto que o Renato trouxe em 04/12/2026: alinhamento, contraste, equilíbrio, hierarquia, cor, espaço em branco, proporção, repetição, ritmo, movimento, ênfase, proximidade e unidade.
- Renata Krusser, *Introdução ao Design Gráfico*, 4ª edição, UnisulVirtual, 2011 ([PDF no Clique Apostilas](https://www.cliqueapostilas.com/Content/apostilas/5b5e06959319ecd0fbac730e681d239b.pdf)): forças visuais, centro óptico, direção do olhar, tipografia, cor e as lições da Bauhaus e do estilo suíço.
- WCAG 2.2, nível AA, para os números de contraste e de alvo de toque (o axe já confere nos testes).
- A lista de livros do [InfoLivros](https://infolivros.org/livros-pdf-gratis/arte/design-grafico/) fica como leitura para aprofundar. Os PDFs não abriram pela ferramenta em 04/12/2026; quando forem lidos, o que trouxerem de novo entra aqui. Os mais úteis para o app são *Design gráfico* (UFSM), *Fundamentos do Design Gráfico* (Klinger Santiago), *Introdução à Teoria da Cor* (Luciana Martha Silveira) e *Teoria e Prática da Cor* (Viviane Gaspar Ribas).

## Os 13 princípios no Quest Log

### 1. Alinhamento

Organizar texto e elementos em bordas comuns, para criar ordem e ligação visual. Krusser lembra que pequenos cuidados com o alinhamento passam confiança, e que uma "margem invisível" deve ligar os elementos.

- **Regra:** cada tela tem uma margem invisível à esquerda, e tudo encosta nela: título da tela, listas, capas, textos. Texto corrido e listas ficam alinhados à esquerda e sem justificar, como no estilo suíço. Centralizado, só em textos curtos que são o único foco (o aviso de prateleira vazia, uma comemoração).
- **Como conferir:** passe uma linha vertical imaginária pela borda esquerda do título da tela; os blocos abaixo dela começam nessa linha ou numa coluna do grid.

### 2. Contraste

Diferenças claras entre os elementos, para destacar o que importa. O contraste não vem só da cor: vem também de tamanho, peso, forma, claro e escuro, muito e pouco (Krusser).

- **Regra:** texto com contraste de pelo menos 4,5:1; texto grande (24 px ou mais, ou 18,5 px em bold) e ícones, pelo menos 3:1. Em cada tela, o contraste mais forte vai para uma coisa só: a ação principal ou o estado atual (a tecla travada, a fita inserida). A cor da mídia nunca aparece sozinha; vem sempre com o símbolo e o nome.
- **Como conferir:** o axe nos testes de ponta a ponta. E a pergunta: "o que chama mais atenção nesta tela é o que mais importa?"

### 3. Equilíbrio

A distribuição do peso visual. Pode ser simétrico (estável, sério) ou assimétrico (mais dinâmico). Krusser observa que o centro óptico fica um pouco acima do centro geométrico e que uma composição com a parte de cima mais pesada parece estranha.

- **Regra:** o Quest Log é assimétrico por padrão (barra, listas e grades encostadas à esquerda). O que fica centralizado sozinho na tela (prateleira vazia, comemoração) vai um pouco acima do meio, no centro óptico, e não no meio exato. O peso fica embaixo: capas e números grandes em cima de textos leves, nunca o contrário.
- **Como conferir:** desfoque a tela (ou aperte os olhos) e veja se algum lado parece "cair".

### 4. Hierarquia

Organizar os elementos pela importância, para o olhar achar logo o que interessa.

- **Regra:** no máximo três níveis de texto por bloco: título, conteúdo e detalhe. Na tela, o título da tela é o maior texto; o título de cada item vem depois (15 a 16 px, bold, creme); mídia, ano e datas são detalhe (12 a 13 px, Texto 2). Uma ação principal por tela; as outras são secundárias.
- **Como conferir:** tire a cor da tela (tons de cinza). A ordem de leitura continua clara?

### 5. Cor

A cor passa emoção e identidade; a teoria das cores diz quais combinam, e a psicologia das cores, o que cada uma transmite. Krusser divide a cor em três aspectos: físico, psicológico e simbólico.

- **Regra:** as cores são só as da identidade visual. O neon é tempero: num mesmo componente, uma cor neon manda e as outras apoiam. A cor de cada mídia e de cada tela é sempre a mesma em todo lugar (o vermelho é sempre filme e Início). Fundos sempre escuros, com luz quente e suave quando há luz (como a capa sob a lâmpada). Cores que precisam ser diferenciadas também mudam de claridade, não só de matiz.
- **Como conferir:** a tela continua compreensível para quem não distingue vermelho de verde? (Símbolo e nome junto da cor.)

### 6. Espaço em branco

O espaço vazio entre e em volta dos elementos dá respiro e organiza. Krusser: vazios mal usados sugerem desorganização; o vazio precisa ser organizado.

- **Regra:** todo espaçamento sai da escala de 4 em 4 px: **4, 8, 12, 16, 24, 32, 40, 48, 64**. O espaço de dentro de um grupo é sempre menor que o espaço entre grupos (veja Proximidade). Nas telas cheias de informação, os passos pequenos (8 a 16); nas telas de destaque, os grandes (32 a 64); 40 é a margem das páginas no computador.
- **No código:** no CSS, `var(--espaco-1)` a `var(--espaco-16)`; nos componentes, as classes do Tailwind com o mesmo número (`gap-3` e `var(--espaco-3)` são 12 px). Valem os números 1, 2, 3, 4, 6, 8, 10, 12 e 16.
- **Exceção:** o desenho dos objetos do app (a fita, a tecla do deck, o estojo da capa, a sombra do eco, um ajuste óptico de 2 px para alinhar um ícone ao texto) usa os pixels que o desenho pede. A escala vale para o espaço entre e em volta das coisas, não para os detalhes de dentro de um objeto.
- **Como conferir:** cada `gap`, `padding` e `margin` do CSS é um valor da escala, ou faz parte do desenho de um objeto.

### 7. Proporção

O tamanho e o peso de cada elemento em relação aos outros. O maior parece mais importante.

- **Regra:** os tamanhos de texto saem de uma escala só: **11, 12, 13, 15, 16, 20, 30, 36, 56 e 72 px** (30 e 36 são os títulos de tela no celular e no computador; 56 e 72, números e display, como na identidade visual).
- **No código:** as classes `text-micro` (11), `text-rotulo` (12), `text-detalhe` (13), `text-item` (15), `text-corpo` (16), `text-subtitulo` (20), `text-titulo-celular` (30), `text-titulo` (36), `text-numero` (56) e `text-display` (72), e no CSS `var(--text-…)` com os mesmos nomes. O `text-xs` (12) e o `text-base` (16) do Tailwind também estão na escala; o `text-sm` (14), o `text-lg` (18) e os tamanhos entre colchetes não. O símbolo ao lado de um texto tem de 1,2 a 1,4 vez o tamanho desse texto (status de 12 px com símbolo de 16 px). Alvos de toque têm pelo menos 44 por 44 px. Capas VHS mantêm a proporção de 2 por 3.
- **Como conferir:** cada `font-size` do CSS e cada `text-[…]` do Tailwind é um valor da escala.

### 8. Repetição

Repetir cores, formas, fontes e componentes cria unidade e reconhecimento.

- **Regra:** a mesma coisa sempre com o mesmo componente: a fita VHS, a tecla do deck, a capa VHS, o LED, o eco. Um estilo que aparece uma vez só é suspeito; ou ele vira componente, ou sai. Uma família de fonte só (Avant Garde), variando tamanho e peso; Krusser alerta que misturar fontes parecidas parece erro.
- **Como conferir:** antes de criar um estilo novo, procure um parecido que já existe.

### 9. Ritmo

A forma como os elementos repetidos se espaçam cria fluidez. O ritmo pode ser regular, aleatório, fluido ou progressivo.

- **Regra:** listas e grades têm ritmo regular: o mesmo espaço entre todos os itens e a mesma altura de capa. Ritmo progressivo só para mostrar progresso (barra de XP, quests).
- **Como conferir:** numa lista, todos os itens têm a mesma distância entre si, mesmo com títulos de uma ou duas linhas.

### 10. Movimento

O caminho do olhar pela tela. Krusser: o olhar ocidental vai da esquerda para a direita e de cima para baixo. No app, movimento é também a animação.

- **Regra:** o caminho é em Z ou em F: o que importa fica em cima e à esquerda. Animações servem para explicar o que aconteceu (a tecla travou, a fita entrou, a capa respondeu ao dedo) e são curtas: resposta ao toque até 0,4 s, troca de tela até 0,6 s. Quem pede para reduzir movimento vê o resultado sem a animação.
- **Como conferir:** toda animação responde a uma ação ou mostra uma mudança de estado; nenhuma fica rodando à toa.

### 11. Ênfase

Destacar o ponto focal principal, usando os outros princípios: cor, contraste, espaço e proporção.

- **Regra:** um ponto focal por tela. O eco completo do logo fica para momentos de vitória (nível novo, conquista); usado em tudo, ele perde a força.
- **Como conferir:** a pessoa diz em 3 segundos o que a tela quer que ela faça?

### 12. Proximidade

Elementos próximos parecem relacionados; elementos afastados, não.

- **Regra:** o rótulo fica colado no que ele nomeia (o nome embaixo da tecla, o status embaixo do título). O espaço entre grupos é pelo menos o dobro do espaço dentro do grupo (por exemplo, 8 px dentro e 16 px entre).
- **Como conferir:** sem as bordas e os fundos, os grupos continuam claros só pelo espaço?

### 13. Unidade

Todos os princípios juntos, para a tela parecer uma peça só. Na Bauhaus, "a forma segue a função"; no estilo suíço, a comunicação é simples e sem ornamento que atrapalhe (Krusser).

- **Regra:** a metáfora da locadora e do VHS é a mesma em todas as telas, e cada detalhe dela tem uma função (a tecla travada diz onde você está; a luz da capa responde ao toque). Enfeite sem função sai.
- **Como conferir:** cada elemento novo responde a "para que serve isto?".

## Regras de UX

Desde 17/12/2026, toda mudança de interface também passa por estas regras. Elas vêm do documento de ajustes feito por uma pessoa especialista em UX, que revisou o app em produção. Os princípios acima dizem como organizar a tela; estas regras dizem como ela **se comporta**.

### 1. Sem clique a mais

- **Regra:** com até cinco opções, elas ficam à vista, com a de agora destacada. Um botão que só serve para mostrar as opções sai. Menu ou janela, só quando as opções não cabem, quando há campos para preencher ou quando a ação precisa de uma pergunta antes.
- **Como conferir:** conte os toques até a ação mais comum da tela. Algum deles só abre caminho para o próximo?
- **No app:** as opções de status na ficha (`MudarStatus.tsx`).

### 2. Toda ação responde na hora

- **Regra:** o toque muda a tela no mesmo instante, em todos os lugares que mostram aquele dado, e não só no botão. Enquanto o servidor grava, a tela diz "salvando…"; se ele recusar, tudo volta, com um aviso do que houve. A mesma ação tem a mesma resposta em todas as telas: o pulinho no que foi escolhido, a troca suave do texto e a vibração curta no celular. Uma borda que muda sozinha não é resposta.
- **Como conferir:** com a rede lenta, toque e olhe a tela inteira. Algum lugar ainda mostra o valor velho? A ação parece feita?
- **No app:** `LinhaDoStatus.tsx` e `MudarStatus.tsx`, com a classe `conteudo-chega` e a animação `capa-pulinho`.

### 3. Um lugar marcado só

- **Regra:** na navegação, a marca segue o endereço da página. Um toque pode acendê-la antes, enquanto a tela carrega, mas essa marca some quando o endereço muda. Nunca há duas opções marcadas.
- **Como conferir:** chegue à tela por todos os caminhos: a barra, um cartão, o botão voltar e o endereço digitado.
- **No app:** `Estante.tsx` e `BarraDeFitas.tsx`.

### 4. Uma grade só por tela

- **Regra:** blocos vizinhos começam na mesma linha. Toda seção tem o seu título, no mesmo estilo, inclusive quando está vazia: o estado vazio é o conteúdo da seção, e não o lugar dela. O link de uma seção ("Ver todas") fica dentro da coluna dela.
- **Como conferir:** olhe a tela vazia, com um item e cheia. Os títulos e os cartões de uma linha começam juntos nos três casos?
- **No app:** o Início, com `.cabecalho-do-inicio`.

### 5. Um carregamento só

- **Regra:** toda espera mostra o mesmo esqueleto, na forma do que vai chegar, e o conteúdo entra com a mesma transição. O lugar de cada coisa fica guardado: nada pula quando ela chega. As partes de uma mesma tela chegam juntas. Uma espera curta, de até 0,15 s, não mostra nada.
- **Como conferir:** abra a tela com a rede lenta. Todo `<Suspense>` de uma tela nova usa um esqueleto de `src/app/(app)/esqueletos.tsx`; o teste `carregamento.test.ts` reprova um texto solto.
- **No app:** `Esqueleto.tsx`, com a classe `chegou` no conteúdo.

### 6. O ícone do tamanho do texto ao lado

- **Regra:** um ícone que é um botão tem a altura das letras do texto ao lado dele, e o alvo de toque tem pelo menos 44 px. Ao lado de um título, ele é grande; num card, pequeno. Dentro de um rótulo, vale a medida da [Proporção](#7-proporção).
- **Como conferir:** ponha o ícone e o texto lado a lado. Um parece encolhido perto do outro?
- **No app:** o coração, com 38 px na ficha e 22 px no card (`Coracao.tsx`).

### 7. A data diz o que é, e é da pessoa

- **Regra:** o app não chama de data do acontecimento a data do clique. Quando a data é da pessoa (quando ela terminou um livro), a tela já vem com hoje preenchido e deixa trocar. Quando é do sistema, o texto diz isso ("Última atualização em…").
- **Como conferir:** quem registra hoje algo de ontem consegue dizer a verdade?

### 8. Um prazo se escolhe num calendário

- **Regra:** quem escolhe um período vê as datas de verdade, com o intervalo destacado e a conta dos dias ao lado. O número de dias fica como atalho.
- **Como conferir:** dá para escolher "até o fim das férias" sem fazer conta?

### 9. O estado se escolhe na hora da ação

- **Regra:** quando uma ação cria algo com um estado (adicionar um título), o toque simples usa o estado mais comum, e as outras opções ficam a um toque dali, sem passar por outra tela.
- **Como conferir:** o segundo caso mais comum pede quantas telas?

### 10. A conta é da pessoa

- **Regra:** todo dado pessoal que o app guarda pode ser visto, corrigido e apagado por ela, dentro do app. Uma ação sem volta diz antes o que se perde, com as palavras da tela (backlog, quests, XP), e pede uma confirmação que não se dá sem querer.
- **Como conferir:** um campo novo com dado pessoal já nasce com o lugar de editar, entra na cópia dos dados e some na exclusão da conta?
- **No app:** Minha conta (`src/app/(app)/perfil/conta/`).

## Checklist de cada tela e de cada PR com mudança visual

- [ ] Tudo encosta na margem invisível ou numa coluna do grid; texto alinhado à esquerda
- [ ] Um ponto focal e uma ação principal
- [ ] No máximo três níveis de texto por bloco, com a hierarquia clara mesmo em tons de cinza
- [ ] Espaçamentos da escala (4, 8, 12, 16, 24, 32, 40, 48, 64) e tamanhos de texto da escala
- [ ] O espaço dentro dos grupos é menor que o espaço entre eles
- [ ] Contraste de pelo menos 4,5:1 no texto e 3:1 nos ícones (axe sem violações)
- [ ] A cor nunca é a única pista: sempre com símbolo ou texto
- [ ] Alvos de toque com pelo menos 44 por 44 px
- [ ] Animações curtas, com motivo, e respeitando o reduzir movimento
- [ ] Nenhum estilo novo que já existe com outro nome
- [ ] Ícone-botão com a altura do texto ao lado

E, pelas [regras de UX](#regras-de-ux):

- [ ] Nenhum clique só para mostrar poucas opções; a de agora aparece destacada
- [ ] A ação responde na hora em todos os lugares que mostram o dado, e volta com um aviso se o servidor recusar
- [ ] Um lugar só marcado na navegação, por qualquer caminho
- [ ] Blocos vizinhos começam na mesma linha, com título em toda seção, também vazia
- [ ] O esqueleto padrão enquanto carrega, e nada pula quando o conteúdo chega
- [ ] Datas e prazos dizem o que são e podem ser corrigidos
- [ ] Ação sem volta com confirmação que diz o que se perde

## Onde o app ainda não segue as regras de UX (17/12/2026)

Quatro itens do documento de ajustes mexem em regra do jogo, em dados ou no banco. Os cenários foram aprovados em 17/12/2026, e cada item sai desta lista no PR dele:

- **O nome e o avatar da conta** (regra 10). Em `ql-12-minha-conta.feature`, segunda fatia. O e-mail, a senha, a cópia dos dados e a exclusão estão em `src/app/(app)/perfil/conta/`.
- **A data do status** (regra 7): hoje ela é a do clique. Em `ql-04-backlog.feature`.
- **O prazo da nova quest** (regra 8): hoje se escolhe só o número de dias. Em `ql-07-quests-e-metas.feature`.
- **Escolher o status ao adicionar** (regra 9): hoje tudo entra como Quero. Em `ql-03-adicionar.feature`.

## Onde o app ainda não segue (04/12/2026)

Um levantamento rápido do `globals.css` e dos componentes mostrou dois pontos fora dos princípios de Proporção, Repetição e Espaço em branco. Os dois foram corrigidos no mesmo dia, no PR das escalas, que criou os tokens e trocou os valores soltos:

- **Espaçamentos:** o CSS usa 16 valores diferentes de `gap`, `padding` e `margin` (2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 14, 16, 18, 22, 30 e 40 px). Vários estão fora da escala de 4 em 4.
- **Tamanhos de texto:** entre o CSS e as classes do Tailwind há 13 tamanhos diferentes só na interface (10, 10,5, 11, 12, 13, 14, 15, 16, 17, 18, 20, 26 e 32 px). Vários não estão na escala acima (10, 10,5, 14, 17, 18, 26 e 32).
