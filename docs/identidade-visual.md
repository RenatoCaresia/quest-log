# Identidade visual

Esta é a referência visual do Quest Log. Os wireframes e a interface seguem o que está aqui. A identidade foi definida pelo Renato em 2026-11-30, fechando a issue S0-09. Como organizar esses elementos numa tela (alinhamento, hierarquia, espaçamento e os outros princípios do design gráfico) fica em [`principios-de-design.md`](principios-de-design.md).

Os protótipos (logo, paleta, tipografia, elementos de jogo, tela Início e card de story) estão no [canvas de design](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk), que só abre para quem tiver acesso compartilhado.

## Conceito

O Quest Log parece uma tela de TV de tubo dos anos 80: fundo preto, cores de neon com brilho e linhas de varredura. O logo junta as quatro mídias em camadas, uma cor para cada, com o creme por cima: é você reunindo tudo num lugar só.

## Logo

O logo é a palavra "quest log" em **Star Avenue**, uma fonte que só tem minúsculas.

| Camada (de cima para baixo) | Cor | Deslocamento |
| --- | --- | --- |
| Você | Creme `#F4EBD0`, com brilho | 0 |
| Filme | `#FF4D3D` | 0,35 em para baixo |
| Série | `#FF5CC0` | 0,70 em |
| Jogo | `#2FE3EE` | 1,05 em |
| Livro | `#46EE7E` | 1,40 em |

- Cada camada tem um contorno escuro (`#0B0812`, cerca de 0,08 em) que a separa da camada de baixo.
- Uma estrela amarela de quatro pontas (`#FFCB2E`) fica acima do fim da palavra.
- O Quest Log não tem slogan: o logo aparece sozinho.

### Versões

| Versão | Como é | Onde usar |
| --- | --- | --- |
| Completa | As cinco camadas e a estrela | Tela de entrada, README, divulgação |
| Barra do app | "quest log" creme com eco vermelho e ciano | Cabeçalho do app e card de story |
| Ícone do app | "ql" em três camadas: creme, rosa e ciano | Ícone de PWA, avatar de redes sociais |
| Favicon | "ql" creme com eco vermelho | Aba do navegador |

### Licença da Star Avenue

A Star Avenue (Dirt2.com, de Andrew Hart) é gratuita **só para uso pessoal**. O uso comercial exige a licença vendida na SickCapital.com. Por isso:

- O arquivo da fonte (`.ttf`) nunca entra no repositório. O `.gitignore` bloqueia ele.
- O logo entra no projeto como **SVG com o texto convertido em contorno**, gerado pelo [`scripts/gerar-logo.py`](../scripts/gerar-logo.py) a partir de uma cópia local da fonte.
- Se o Quest Log passar a gerar dinheiro, compre a licença comercial antes.

### Arquivos do logo

| Arquivo | Versão |
| --- | --- |
| `public/logo.svg` | Completa, com brilho |
| `public/logo-barra.svg` | Barra do app |
| `public/icone.svg` | Ícone do app |
| `src/app/icon.svg`, `src/app/favicon.ico` | Favicon |
| `src/app/apple-icon.png` | Ícone da tela inicial do iPhone (180 px, a partir do `icone.svg`) |

Para mudar o logo, mude as regras no script e rode `python scripts/gerar-logo.py caminho/para/staravenue.ttf` (precisa do pacote `fonttools`).

## Cores

A identidade foi desenhada para fundo escuro. Os contrastes abaixo foram medidos sobre o fundo `#08060D`. O mínimo para texto é 4,5:1.

### Base

| Nome | Hex | Uso | Contraste |
| --- | --- | --- | --- |
| Fundo | `#08060D` | Fundo das telas | — |
| Superfície | `#14111C` | Cards | — |
| Superfície 2 | `#1E1A29` | Cards dentro de cards, trilhas | — |
| Borda | `#2A2438` | Divisórias e bordas decorativas | 1,35:1 |
| Borda forte | `#3A3150` | Caixas e o trilho das barras | 1,66:1 |
| Borda clara | `#75698F` | Botão secundário (15/12/2026) | 4:1 (3,7:1 sobre a superfície) |
| Creme | `#F4EBD0` | Texto principal, logo, botão principal | 16,9:1 |
| Texto 2 | `#A69FB8` | Texto secundário e rótulos | 7,9:1 (7,3:1 sobre a superfície) |

A Borda e a Borda forte não passam de 3:1, então servem só para decoração. A borda de um campo de formulário, que o usuário precisa enxergar para usar, fica em Texto 2 (`#A69FB8`).

### Marca

| Nome | Hex | Uso | Contraste |
| --- | --- | --- | --- |
| Creme | `#F4EBD0` | A cor principal: logo, botões e números | 16,9:1 |
| Estrela | `#FFCB2E` | Notas | 13,3:1 |
| Favorito | `#A06BFF` | Coração dos favoritos (roxo ametista) | 5,8:1 (5,4:1 sobre a superfície) |

**O coração dos favoritos é roxo, não amarelo** (Renato, 2026-12-02). O amarelo fica só para as estrelas, como a estrela do logo, e o roxo é uma cor que nenhuma mídia usa. O Renato escolheu o ametista (`#A06BFF`) entre três tons testados no wireframe de celular do Backlog; os outros eram o ultravioleta (`#8B5CFF`) e a lavanda neon (`#C38BFF`). O coração de um item que não é favorito fica só com o contorno em Texto 2. O favorito brilha como neon: o recheio é ametista, o contorno é um lilás quase branco (`#E4D6FF`), como o tubo de um letreiro, e um brilho roxo em volta o destaca no fundo escuro. Ao favoritar, ele acende piscando, como um letreiro ligando; quem pede para reduzir movimento vê o coração já aceso, sem piscar.

### Mídias

As quatro cores das camadas do logo são o código das mídias. Elas também formam o degradê da barra de XP, porque o XP vem das quatro.

| Mídia | Hex | Contraste |
| --- | --- | --- |
| Filme | `#FF4D3D` | 6,1:1 |
| Série | `#FF5CC0` | 7,2:1 |
| Jogo | `#2FE3EE` | 12,8:1 |
| Livro | `#46EE7E` | 13,2:1 |

- A cor da mídia **nunca aparece sozinha**: sempre vem com o ícone e o nome. Filme e série têm claridade parecida e se confundem sem isso.
- Texto escuro (`#08060D`) sobre essas cores tem o mesmo contraste da tabela. Os selos de mídia usam essa combinação.

### Raridades

As quatro raridades das conquistas (QL-06), aprovadas no protótipo em 16/12/2026. A cor nunca vai sozinha: o nome da raridade está sempre escrito.

| Raridade | Hex | Contraste |
| --- | --- | --- |
| Incomum | `#67E3A2` | 12,6:1 (11,6:1 sobre a superfície) |
| Rara | `#54C9FF` | 10,7:1 (9,9:1) |
| Épica | `#C197FF` | 8,8:1 (8,1:1) |
| Lendária | `#FFCA40` | 13,2:1 (12,2:1) |

## O eco

O eco é o elemento da marca fora do logo: um bloco creme com as camadas coloridas aparecendo embaixo, como no logo. Ele marca os momentos de vitória.

| Onde | CSS |
| --- | --- |
| Selo de nível e medalhas desbloqueadas | `box-shadow: 0 4px 0 #FF4D3D, 0 8px 0 #FF5CC0, 0 12px 0 #2FE3EE, 0 16px 0 #46EE7E` |
| Botão principal | `box-shadow: 0 3px 0 #FF4D3D, 0 6px 0 #2FE3EE` |
| Números grandes de XP (56 px) | `text-shadow: 0 3px 0 #FF4D3D, 0 6px 0 #FF5CC0, 0 9px 0 #2FE3EE, 0 12px 0 #46EE7E` |

Nos números menores, os passos diminuem na mesma proporção (por exemplo, 2 px num número de 34 px). O eco não aparece em texto corrido.

## Fitas VHS

Desde 03/12/2026, a fita VHS é o objeto que guia a navegação e a busca. O desenho parte de uma fita de verdade, mas no estilo animado do app, não realista: traço escuro grosso (`#06050A`), etiqueta de papel creme (`#F4EBD0`) e as cores da marca.

| Onde | Como é |
| --- | --- |
| Barra do celular | A fita vista de frente: duas janelas com os carretéis e a etiqueta no meio, com uma faixa na cor da tela e o símbolo dela. Desde 11/12/2026, a fita segue a foto do Renato, medida em 342 × 172 e reduzida para até 70 px de largura (84 px desde 14/12/2026, com quatro fitas), na mesma proporção, sempre com um vão de pelo menos 4 px entre uma fita e a outra (nos celulares estreitos, a fita encolhe junto com a coluna): a carcaça lisa, em degradê do cinza para o quase preto, com a borda clara, um friso fino e uma faixa funda em cima, com a aba, e um friso e uma faixa embaixo, recuados das bordas; os carretéis são os do pacote `quest-log-vhs-360`, com o rolo de fita ao fundo e o disco fosco com cinco recortes. Fora do aparelho, a etiqueta fica acinzentada (`#9A92A8`). A fita da tela atual entra no aparelho e acende, e só os dois carretéis dela giram, no mesmo sentido: o da esquerda dá uma volta em 9 s, e o da direita, em 6 s. Os da fita que sai param onde estavam e voltam a girar dali; com o reduzir movimento, nenhum gira. Embaixo das fitas fica a frente do aparelho, como um videocassete: uma luz quadrada por fita, acesa na cor da tela que está tocando, e uma tecla com o nome da tela, afundada na tela atual. Desde 04/12/2026, o fundo atrás das fitas é mais escuro (`#0B0911`, com sombra por dentro), como o painel das teclas no computador, para as fitas se destacarem; a frente atrás das teclas também escureceu. Quem se aperta é a fita: as teclas de baixo só dão o nome. Desde 14/12/2026, são quatro fitas (Início, Backlog, Quests e Perfil), e a Busca é uma linha curta em cima delas, com a lupa ao lado: cinza com o campo escondido, e ciano e mais curta com ele aberto. A linha parece fina, mas o toque pega uma faixa de 44 px. Tocar nela abre o campo de busca como uma gaveta, e apertar e arrastar faz o campo seguir o dedo. O campo é afundado, como o visor do aparelho, e fica ciano na Busca, onde está sempre aberto e nenhuma fita fica inserida. Com o teclado aberto, só o campo fica em cima dele. |
| Barra do computador | Desde 04/12/2026, as teclas de um deck de fita (antes eram lombadas numa prateleira). Início, Backlog e Quests ficam num bloco escuro (`#06050A`), dentro de um painel afundado (`#0E0B14`); desde 11/12/2026, separadas por um vão de 8 px, cada uma com os cantos arredondados. Cada tecla tem uma faixa na cor da tela em cima, o símbolo e o nome em caixa alta. A da tela atual fica travada embaixo, com a frente e a faixa acesas na cor dela; apertar leva a tecla até o fundo, e a que solta volta com um pulinho. Na largura de 1280 px ou mais, a tecla tem 136 px; de 1024 a 1279 px, 112 px; de 768 a 1023 px, 66 px, só com o símbolo, e o nome fica escrito no painel embaixo dela. |
| Resultados da busca | A capa: lombada colorida com o título na vertical, a faixa preta de cima com o tipo da mídia, a etiqueta creme com o título e o autor ou diretor e ano, a arte com o ícone e um selo redondo com a nota. |

As cores das telas são Início `#FF4D3D`, Backlog `#FF5CC0`, Busca `#2FE3EE`, Quests `#46EE7E` e Perfil `#A06BFF`. São as cores das mídias mais o ametista, então a fita de cada tela combina com o resto do app.

### Assinatura da Astralyze

O Quest Log é um projeto Astralyze, o nome que o Renato dá aos projetos dele. Ela ainda não é uma empresa, então os textos não a apresentam assim (21/12/2026). Desde 04/12/2026, a logo da Astralyze é o selo redondo "ASTRALYZE · SINCE 2026", com a estrela cadente e o rastro em vermelho, laranja, amarelo e verde-água (a fonte de verdade é o brand book "Astralyze — Brand book", no canvas). No app, ela aparece como assinatura, só na página de entrar (desde 05/12/2026): a versão simplificada do selo, sem o anel e com "ASTRALYZE" pequeno embaixo, que fica mais reconhecível em 40 px (`public/astralyze.png`), e "Um projeto **Astralyze**" ao lado. O selo é decorativo para o leitor de tela, porque o nome já está no texto.

### A capa

Desde 15/12/2026, a capa é só a arte, com os cantos arredondados (8 px no computador e 6 px no celular) e o brilho da cor da mídia embaixo. O Renato pediu o visual mais limpo: saíram a lombada, as bordas do estojo e o selo no canto, porque o símbolo da mídia já está no texto do card. Ficou a luz de 04/12/2026, a de uma lâmpada em cima da capa (a opção B, escolhida por ele): quente, vindo do alto, com os cantos mais escuros e nenhum reflexo.

Desde 16/12/2026, as capas pequenas das listas da Busca e do primeiro acesso também são só a arte: saíram as linhas de varredura que passavam por cima delas.

- **Movimento:** com o mouse em cima (computador) ou o dedo encostado (celular), a capa sobe 3 px e inclina um pouco, e a luz fica mais forte, como se ela chegasse perto da lâmpada.
- **O card do Backlog** (a comparação de 15/12/2026): o status, com o símbolo e na cor da mídia, e o coração na mesma linha; o título; onde a pessoa parou, com a barra, ou a nota, com o número; e a data em Texto 2. Nele, o neon do coração e das estrelas e a sombra embaixo da capa são mais suaves.
- **Computador:** uma grade de capas, com o texto embaixo.
- **Celular:** uma lista, com a capa de 76 px à esquerda e o texto à direita, com o nome da mídia junto da data.

### Troca de tela

Toda troca de tela tem o mesmo efeito curto, de cerca de 0,6 s, e tudo nele entra e sai de forma suave, sem corte seco (ajustes do Renato em 03/12/2026):

- **Faixa de tracking:** listras claras com um leve tom da cor da tela, com as bordas esfumadas. Ela desce a tela em 0,52 s, acelerando no começo e freando no fim (`cubic-bezier(.45, 0, .25, 1)`), e vai ficando mais fraca enquanto desce.
- **Letras:** todas as letras da tela, não só os títulos, ganham o eco separado: a cor da tela para um lado e ciano para o outro, 3 px, como uma imagem de VHS fora de sintonia. O eco treme uma vez de lado e volta ao normal aos poucos, em 0,65 s no total. No código, a animação fica no `text-shadow` do conteúdo da página, que as letras herdam. O tremor nunca alarga a página: o que passa da lateral é cortado (23/12/2026).
- **Tremor:** o conteúdo balança de leve (3 px) e para em 0,4 s, amortecendo, sem degraus.
- **"▶ PLAY":** aparece rápido no canto de cima, em fonte monoespaçada, com o eco na cor da tela e em ciano, e some aos poucos em 0,3 s.

O efeito não trava nada: a tela nova já pode ser usada enquanto ele termina. No código, ele usa só `transform`, `opacity` e `text-shadow`, que o navegador anima sem recalcular a página, para ficar fluido também em celulares mais simples. Quem pede para reduzir movimento não vê a faixa nem o PLAY. No código, ele fica no layout das páginas de quem está logado, uma vez só, e não em cada página.

### Lupa com eco

O símbolo do campo de busca é uma lupa de traço creme com o ▶ dentro da lente (o mesmo símbolo da Busca, desde 04/12/2026) e o eco do logo: uma camada vermelha e outra atrás dela, deslocadas para baixo e para a direita.

- A camada de trás é ciano (a cor da Busca) e pega a cor da fita em destaque nos resultados.
- Com o campo ativo, o eco se abre um pouco. A cada letra digitada, ele salta e volta.
- Quem pede para reduzir movimento vê a lupa parada.

## Tipografia

Toda a interface usa **Avant Garde**, na versão livre **TeX Gyre Adventor**, com peso Regular e Bold. A licença dela (GUST Font License) permite colocar os arquivos no repositório. A Star Avenue fica só no logo e no ícone.

| Papel | Tamanho | Peso | Detalhes |
| --- | --- | --- | --- |
| Display | 72 px | Bold | Espaçamento −2,5 px |
| Título | 36 px | Bold | Espaçamento −1 px |
| Subtítulo | 22 px | Bold | |
| Número | 56 px | Bold | Com eco nos momentos de vitória |
| Texto | 16 px | Regular | Altura de linha 1,6 |
| Rótulo | 12 px | Bold | Caixa alta, espaçamento 3 px |

No celular a tela Início usa uma escala menor: título da tela com 30 px, valores do card de nível com 17 px, títulos de item com 15 px e rótulos de 11 a 13 px.

Os arquivos ficam em `src/app/fonts/` (TeX Gyre Adventor 2.501, Regular e Bold, com a licença ao lado) e são carregados pelo `next/font/local` no `src/app/layout.tsx`, na variável `--font-adventor`. O Tailwind usa essa variável como `font-sans`. Os arquivos são os OTF originais só reempacotados em WOFF, que comprime sem mudar nenhuma letra.

## Textura de CRT

| Efeito | Onde usar | CSS de base |
| --- | --- | --- |
| Linhas de varredura | Logo e cards de destaque (as capas VHS do Backlog trocaram as linhas pela luz de estojo em 04/12/2026, e as capas pequenas da Busca ficaram sem elas em 16/12/2026, veja "Capa VHS") | `repeating-linear-gradient(0deg, rgba(0,0,0,.32) 0 1px, transparent 1px 3px)` por cima |
| Máscara RGB | Só em ilustrações, bem sutil | Listras verticais vermelha, verde e azul de 1 px, com opacidade de 4% a 5% |
| Brilho de fósforo | Títulos e números grandes | `text-shadow` com a própria cor, sem deslocamento |

Texto corrido fica sempre limpo, sem brilho e sem listras. O efeito é tempero, e a leitura vem antes.

## Elementos de jogo

Os valores de XP, níveis e conquistas vêm de [`regras-do-jogo.md`](regras-do-jogo.md).

- **Barra de XP:** segmentada, com o degradê vermelho → rosa → ciano → verde sobre uma trilha `#2A2438`. Embaixo, o progresso no nível: "5.500 / 12.000 XP até o nível 13".
- **Selo de nível:** quadrado de cantos arredondados, borda creme, número em bold e eco.
- **Título do nível:** Aprendiz, Aventureiro, Veterano ou Lenda, conforme a tabela de níveis.
- **Conquista descoberta:** uma estrela de quatro pontas, de uma cor só, a da raridade, em curvas lisas e finas (`EstrelaDaConquista`). Escolhida pelo Renato em 16/12/2026, no lugar das placas de 01/12/2026. A raridade está sempre escrita ao lado.
- **A que ainda não foi descoberta não aparece:** sem cadeado, silhueta nem placar.
- **Selo de mídia:** fundo na cor da mídia, com ícone e nome em caixa alta em `#08060D`.
- **Nota:** estrelas amarelas, com meia estrela, e com o mesmo brilho neon do coração dos favoritos (Renato, 2026-12-02): recheio amarelo, contorno creme quase branco (`#FFF3C2`) e um brilho amarelo em volta. A meia estrela brilha mais fraco, e a estrela vazia não brilha.
- **Botão principal:** fundo creme, texto `#08060D` em bold e caixa alta, eco embaixo.
- **Botão secundário:** fundo transparente, borda `#75698F` de 2 px e texto creme. Até 15/12/2026, a borda era a `#3A3150`, que quase sumia no fundo.
- Botões e alvos de toque têm no mínimo 44 px. Os do protótipo têm 48 px.
- **Ícones das mídias:** cheios, no estilo de um selo, a Linha D, desenhada pelo Renato (15/12/2026): a claquete, a TV com antena, o controle de Super Nintendo e três livros em pé. Ficam em todo lugar que identifica a mídia, incluindo o card de story e as obras de uma conquista. O controle muda com o tamanho (`src/lib/icones-das-midias.ts`).
- **Os outros ícones:** de traço, com 2,75 px de espessura (num quadro de 24 px) e pontas e cantos arredondados. Era 2 px até 04/12/2026, quando o Renato pediu linhas um pouco mais grossas.
- **Símbolos das páginas:** escolhidos pelo Renato, os mesmos no celular e no computador. O do Backlog é de 15/12/2026 (antes, eram três linhas, que se misturavam com a pauta da etiqueta da fita); os outros, de 04/12/2026.

| Página | Símbolo |
| --- | --- |
| Início | A casa com a porta em arco |
| Backlog | Três lombadas numa prateleira, a última inclinada |
| Busca | A lupa com o ▶ dentro da lente |
| Quests | O alvo com a flecha cravada |
| Perfil | O cartão do jogador, uma pessoa dentro de um cartão, como o da locadora |

## Estados de interação

Os elementos clicáveis respondem ao mouse, ao teclado e ao toque como objetos físicos: sobem um pouco quando o cursor passa e afundam no clique. Nada pula nem gira: o movimento é curto e rápido. Definido pelo Renato em 2026-12-01.

| Estado | Botão principal | Botão secundário | Card clicável |
| --- | --- | --- | --- |
| Repouso | Eco de 3 px (vermelho) e 6 px (ciano) | Borda `#75698F` | Borda `#2A2438` |
| Mouse em cima ou foco pelo teclado | Sobe 2 px, e o eco cresce para 5 px e 10 px | Sobe 2 px, e a borda fica creme | Sobe 2 px, e a borda fica creme |
| Clique | Afunda 3 px e leva o eco junto: o eco volta ao tamanho de repouso, mas nunca some | Afunda 2 px | Sem efeito de clique |

- **Transição:** 0,15 s, `ease-out`, só em `transform`, `box-shadow`, `border-color` e `background`.
- **Foco pelo teclado:** além do efeito do mouse, um contorno ciano (`#2FE3EE`) de 2 px, afastado 4 px. Quem navega com Tab precisa ver onde está.
- **Celular e tablet:** não existe cursor passando por cima, então o efeito de subir só vale em telas com mouse (`@media (hover: hover)`). No toque, fica só o clique.
- **Reduzir movimento:** quem liga essa opção no sistema (`prefers-reduced-motion: reduce`) não vê nada subir nem afundar. O botão principal só clareia o fundo, e o secundário e o card só mudam a borda para creme.
- **Um lugar só:** o comportamento fica dentro do componente de botão e de um utilitário para cards, nunca repetido tela a tela. Assim, mudar a subida de 2 para 3 px é uma linha.

### Campos de formulário

- **Rótulo** sempre visível em cima do campo, em Texto 2, caixa alta e espaçado. Placeholder nunca substitui o rótulo.
- **Campo** com 48 px de altura e borda de 2 px em Texto 2. Com o foco, a borda fica creme e ganha o mesmo contorno ciano dos botões.
- **Dica** embaixo, em Texto 2. **Erro** embaixo, na cor de filme (`#FF4D3D`), e a borda do campo também fica dessa cor. O texto do erro diz o que fazer, então a cor nunca é a única pista.
- No código, tudo isso está no componente `<Campo>`, ligado ao rótulo, à dica e ao erro para os leitores de tela.

## Resposta a cada ação

O Quest Log é uma experiência, não só um catálogo. Cada coisa que a pessoa faz tem uma resposta na tela, e terminar um livro, um filme, uma série ou um jogo tem que dar o prazer de ter terminado, não só um número a mais. Definido pelo Renato em 2026-12-02, junto com a decisão de pensar o app primeiro para o celular.

- **Proporcional ao feito.** Uma ação pequena (favoritar, mudar um status) tem uma resposta pequena e rápida. Concluir e avaliar é o grande momento: o XP sobe na hora, a barra enche e, se for o caso, a subida de nível ou a conquista ganha uma comemoração própria.
- **Sem exagero.** A resposta é curta e não trava o app: a pessoa pode seguir mexendo enquanto a animação termina.
- **Som e vibração.** Concluir pode ter um som curto e, no celular, uma vibração leve, onde o aparelho deixar (hoje, o iPhone não libera vibração para sites). O som toca a partir do toque em concluir, que é o que os navegadores exigem para liberar áudio.
- **Trocar de tela** tem sempre o mesmo efeito curto de fita VHS, descrito em [Troca de tela](#troca-de-tela).
- **A mesma estética no celular.** As comemorações usam o eco, as cores das mídias e a textura de CRT, tanto no celular quanto no computador.
- **Reduzir movimento:** quem liga essa opção vê o número e a barra já no valor novo, sem animação, e a comemoração vira um aviso parado.

A comemoração de concluir entrou em 15/12/2026, escolhida pelo Renato num protótipo ([QL-05](backlog/QL-05.md)):

- **O som é um piano elétrico**, com a batida de uma fita encaixando e o balanço leve de um videocassete: acordes abertos em mi bemol, uma nota para cada cor do eco e uma para cada estrela. Ele vem ligado, e o botão do alto-falante, no canto da caixa ou na linha de "Sua nota", desliga. Um som novo no app parte deste mesmo piano (`src/lib/som/`).
- **O eco se abre:** o número para, e as quatro cores saem de baixo dele, uma de cada vez.
- **O carimbo:** o símbolo da mídia, cada quest e cada meta batem na caixa, um pouco maiores, e assentam.
- **A subida de nível** é o único momento que passa por cima da tela, com as listras das quatro mídias, e não recebe toque.
- **A quest e a meta completadas** têm uma cena cada (aprovadas num protótipo em 21/12/2026, [QL-07](backlog/QL-07.md)). Na quest, as capas que contaram caem numa telinha, e a última fecha o lugar que faltava. Na meta, a maior de todas, a tela inteira escurece, as lombadas da Minha estante enchem a prateleira do ano, e o ano acende com o eco e as listras. O verde de Quests só aparece quando a quest fecha.
- **A conquista descoberta** tem uma telinha no centro, a mesma para as quatro raridades, com o fundo escuro e desfocado (aprovada no protótipo em 16/12/2026, [QL-06](backlog/QL-06.md)). O que cresce com a raridade é a estrela, o brilho, as fagulhas, o tempo e a música; só a Lendária tem o anel dourado. Antes da estrela, os textos esperam: a luz fica no meio do painel e sobe para o lugar dela no auge.
- **A cena da descoberta segue a música**, e não o contrário: uma frase só, no mesmo tom, do carimbo ao último acorde (`src/lib/conquistas/partitura.ts`).
- **Todo ganho de XP comemora**, por qualquer caminho, e **as estrelas tocam em todo toque** (decidido em 16/12/2026). Só perder XP, ao desmarcar a conclusão, mostra um aviso parado e sem som.

## Tokens para o Tailwind

Os tokens estão no `src/app/globals.css`. Cada cor vira classe do Tailwind, como `bg-fundo`, `text-creme` e `border-borda-forte`:

```css
@theme {
  --color-fundo: #08060D;
  --color-superficie: #14111C;
  --color-superficie-2: #1E1A29;
  --color-borda: #2A2438;
  --color-borda-forte: #3A3150;
  --color-borda-clara: #75698F;
  --color-creme: #F4EBD0;
  --color-texto-2: #A69FB8;
  --color-estrela: #FFCB2E;
  --color-filme: #FF4D3D;
  --color-serie: #FF5CC0;
  --color-jogo: #2FE3EE;
  --color-livro: #46EE7E;
  --color-incomum: #67E3A2;
  --color-rara: #54C9FF;
  --color-epica: #C197FF;
  --color-lendaria: #FFCA40;
}
```

O mesmo arquivo define utilitários para os efeitos da marca:

| Classe | Efeito |
| --- | --- |
| `eco` | Eco do selo de nível |
| `eco-botao` | Eco do botão principal |
| `eco-numero` | Eco dos números grandes de XP |
| `brilho` | Brilho de fósforo em títulos e números grandes |
| `linhas-de-varredura` | Linhas de varredura por cima de logo e cards de destaque |

## Pendências

- Tema claro: não existe por enquanto.
