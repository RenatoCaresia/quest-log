# Rodadas de acabamento

Desde 05/12/2026, a estratégia é terminar o MVP funcional primeiro e cuidar do design aos poucos (ver o CLAUDE.md). As telas novas usam os componentes e os tokens que já existem, e as ideias de design entram nesta lista, para as rodadas de acabamento.

Cada item diz de onde veio e o que já está decidido.

## A comemoração de concluir (QL-05)

**Feito em 15/12/2026:** a animação e o som, o piano elétrico, escolhidos pelo Renato num protótipo ([QL-05](backlog/QL-05.md)).

No MVP, concluir e dar a primeira nota mostram um aviso simples na página do item ("+1.500 XP" e, se subir, "Você chegou ao nível 2"). Para o acabamento, o momento completo de [Resposta a cada ação](identidade-visual.md#resposta-a-cada-ação):

- o XP subindo na hora e a barra enchendo;
- a subida de nível com uma comemoração própria, com o eco, as cores das mídias e a textura de CRT;
- o som curto e a vibração leve no celular, onde o aparelho deixar;
- decidir se o som vem ligado ou desligado, e onde fica a opção de ligar e desligar;
- o mesmo para descobrir uma conquista (QL-06), que vem na etapa 4 da [Sprint 7](sprints/sprint-7.md);
- com o reduzir movimento, o número e a barra já no valor novo, e a comemoração vira um aviso parado.

Para desenhar e prototipar no celular antes de codar.

## O progresso na página do item (QL-10)

**Decidido em 15/12/2026, num [protótipo](https://claude.ai/artifact/3887Svatqj5qpBLNvNY2xa):** a barra continua como está, e a página do livro ganhou atalhos (−, +, +5, +10, +20 e +50), com o aviso do número recusado logo embaixo do campo. O episódio da série se escolhe numa grade, com os vistos marcados.

No MVP, o progresso usa os campos e os botões que já existem e uma barra simples, na cor da mídia, com o número ao lado ("34%"). Para o acabamento:

- a barra com a cara das fitas VHS (um contador de fita, por exemplo), sem perder o número ao lado;
- escolher a temporada e o episódio com listas, em vez de dois números, quando a série tem os episódios do TMDB;
- um jeito mais rápido de avançar algumas páginas no celular;
- no celular, o progresso na largura toda, embaixo da capa, em vez de espremido na coluna ao lado dela;
- o aviso de um número recusado logo embaixo do campo, e não embaixo do botão, quando os campos ficam um embaixo do outro;
- o foco depois de aceitar "Terminou? Marcar como concluído": o progresso some da tela, e o foco hoje fica no corpo da página.

Para desenhar e prototipar no celular antes de codar.

## Busca e Backlog: escolher a obra certa e voltar ao mesmo ponto (ideia do Renato, 08/12/2026)

**Feito em 15/12/2026:** os filtros do Backlog, a lista vazia e a volta da ficha ([QL-04](backlog/QL-04.md)). Os cards vieram no mesmo dia, no item abaixo, "O card do Backlog: antes e depois".

Duas tarefas: escolher a obra certa entre resultados parecidos e voltar ao mesmo ponto da estante depois de abrir uma ficha.

Na fileira de filtros do Backlog, sem perder os ícones e os contadores:

- três estados que não se confundam: mídia com itens, filtro escolhido e mídia sem itens. Hoje a mídia com itens já tem o contorno colorido, e isso se confunde com o filtro escolhido, que é preenchido;
- o filtro escolhido com uma pista além da cor, como uma marca de seleção;
- o coração da fileira ("Mostrar favoritos") diferente do coração de cada obra ("Favoritar este item"), na tela e nos rótulos, que hoje são "Só favoritos" e "Favorito: Matrix";
- a lista vazia com um jeito de limpar os filtros: hoje ela só diz "Nada por aqui com esses filtros.". É pequeno e pode sair antes da rodada.

No celular, a lista continua com a capa à esquerda e os filtros compactos. Nos itens em andamento, o episódio ou a página fica perto do título, e o "desde 7 de dezembro" fica em segundo plano.

No computador, a grade e os filtros continuam à vista, com espaço para títulos de duas linhas e os status alinhados entre cards vizinhos. Conferir com The Witcher 3: Wild Hunt, um título curto e uma obra sem capa.

Na volta da ficha (os filtros já ficam no endereço):

- a rolagem de onde a pessoa estava e, no computador, o foco no card de onde ela saiu. Validar com uma lista longa o bastante para rolar;
- quando o status muda e a obra sai do filtro, um aviso explica. Ao concluir, ele já existe (#111); falta para Quero, Pausado e Abandonado.

Na busca:

- a etiqueta que separa o livro da adaptação (o caso do Dom Casmurro) entra na conversa do Gherkin da [QL-11](backlog/QL-11.md), que mexe na busca;
- separar as edições pela editora, pelo idioma ou pelo ano fica na ideia #112, para depois do MVP, porque hoje o app guarda a obra, e não a edição;
- a consulta e os resultados que chegaram já ficam na tela quando uma fonte cai (QL-02). Os títulos guardados no primeiro acesso entram na [revisão integrada](revisao-integrada.md).

## O card do Backlog: antes e depois (ideia do Renato, 08/12/2026)

**Feito em 15/12/2026:** o Renato escolheu o "Depois" e a borda mais clara no botão secundário ([QL-04](backlog/QL-04.md)).

Rever o acabamento do Backlog sem redesenhar a identidade: o fundo escuro, os títulos em creme, as cores das quatro mídias, o coração ametista, as estrelas amarelas, as fitas VHS no celular e as teclas de videocassete no computador.

- Uma comparação lado a lado, no mesmo tamanho, no celular e no computador, com a mesma capa da Duna e os mesmos dados em dois estados:
  - **Lendo:** favoritado, na página 120 de 605, com a barra de progresso e sem nota. Bater o olho e ler o título e onde parou.
  - **Concluído:** favoritado, com a nota 4,5 e o status de conclusão, sem a barra. Reconhecer que terminou o livro e ver a nota dada.
- Nos dois, a mídia e o favorito fáceis de achar, sem competir com a capa. A cor da seção fica na navegação ativa, e a cor da mídia identifica a obra.
- O brilho, o contraste e o peso ajustados sem tirar o caráter retrô.
- O botão secundário em repouso, comparado com uma versão de fundo discreto ou de borda mais clara. O principal continua creme, com a sombra retrô e o verbo exato, que já veio no #110 ("Marcar como lido").
- Conferir a leitura, o foco por teclado, os alvos de toque e o reduzir movimento.
- Dizer o que mudou e por quê. **O Renato escolhe antes de qualquer mudança no código ou nos componentes compartilhados.** As regras de status, nota, progresso e XP não mudam.

## A tela de Quests (QL-07)

**Feito em 15/12/2026:** a janela de criar, as quests lado a lado, o histórico recolhido e as metas à vista ([QL-07](backlog/QL-07.md)). A contagem do que falta ("Faltam 20 dias"), sem contar hoje, veio no mesmo dia.

## Os símbolos da navegação (ideia do Renato, 08/12/2026)

**Feito em 15/12/2026:** o Renato escolheu as três lombadas para o Backlog, numa [comparação](https://claude.ai/artifact/TbM3PV6g9yVQRM8jzwpUnt) com as barras em tamanho real. Ele lembra o ícone da mídia Livro, e o Renato manteve a escolha depois de ver os dois juntos e um marcador como alternativa. Os outros símbolos ficaram. O de Quests é o menos nítido num monitor comum, e pode ser simplificado depois. O foco do teclado não se confunde com a tecla ativa.

A tarefa: "Onde você iria para ver os livros que já guardou?". Avaliar o conjunto do símbolo, do rótulo "Backlog" e da fita ou da tecla ativa, em tamanho real de celular, notebook e computador.

- O ícone de hoje, de três linhas, ao lado de uma alternativa com três capas em pé numa prateleira, as duas dentro da barra inteira, para julgar no tamanho de uso. Se a alternativa perder definição, ou se o de hoje já disser o destino, a recomendação é manter o de hoje.
- A casa do Início, a lupa com play da Busca, o alvo de Quests e a carteirinha do Perfil reconhecíveis no menor tamanho.
- No computador: estando no Início, ir com o Tab até o Backlog, e ver qual tela está aberta e qual controle recebe o próximo Enter. O foco das teclas e das fitas já aparece; falta ver se ele não se confunde com a tecla ativa.
- No celular: a fita tocada, o nome embaixo dela e a tela aberta correspondem.
- **O Renato escolhe antes de trocar qualquer símbolo.**

## Revisão total do app (pedida pelo Renato em 24/12/2026)

As 32 telas e as 26 janelas, menus e partes que abrem, no celular e no computador, conferidos contra as dez [regras de UX](principios-de-design.md#regras-de-ux), com o axe, a largura da página, os alvos de toque e os erros do navegador. Nada rola para o lado, nenhuma imagem quebra e a navegação marca um lugar só.

**O que estava quebrado, corrigido no mesmo PR:** a confirmação em dobro ao concluir; o endereço errado e a página que quebra, que mostravam a tela do Next, branca e em inglês; a página da mídia sem a seta do status, sem "Tentar de novo" e com um vão no computador; os gêneros das séries em inglês; o convite da quest em conjunto, que não dizia o nome à mostra; e três alvos com menos de 44 px.

**Escolhidos pelo Renato e feitos em 25/12/2026:** os itens 1, 2, 3, 9, 10 e 11. No item 2, a estante do computador ficou como estava, porque já se lê. No 10, o Renato viu os nomes novos e preferiu o "Compartilhar" de antes: a ficha concluída tem um só, e a janela dele traz a imagem e o link. Nas outras, o "Compartilhar ficha" continua.

**Ainda para o Renato escolher:** os itens 4 a 8 e o 12. Nada deles muda sem a escolha dele.

Ajustes visuais:

1. **Um botão principal só na ficha.** "Escrever avaliação" é creme como "Marcar como visto", "Adicionar" ou "Salvar página", e os dois disputam o olhar. Passaria a secundário.
2. **A Minha estante com poucos itens.** No celular, as lombadas têm uns 10 px e não dá para ler. Com poucos títulos, ela começaria maior.
3. **O que sobra sozinho na segunda linha, no celular:** "Abandonado" nas opções de status, "Livro" na abertura das telas da conta, "Metas e quests" no Histórico e "Qualquer uma" na nova quest. As quatro opções ficam duas a duas, e "Qualquer uma" ocupa a linha inteira.
4. **As duas abas de Quests falando igual.** "SIDE QUESTS · 0 DE 3 ATIVAS" e "EM ANDAMENTO · 0/3"; os chips com ícone numa janela e sem ícone na outra; o botão de fechar só numa delas.
5. **A barra do nível com as mesmas cores.** Creme no Início e na comemoração, e as quatro cores no Perfil.
6. **"NA LISTA" repetido em todo card** da aba "Na lista", que já diz isso.
7. **O livro e a série na mesma ordem.** A página do livro fica fora da caixa do progresso, e o episódio, dentro.
8. **Detalhes do computador:** "Minha privacidade" no centro e "Gerenciar amizades" à esquerda, e as abas com recuos diferentes entre as telas.

Textos:

9. **"Em construção."** ainda aparece na página de abertura.
10. **Dois "Compartilhar" na mesma ficha:** um faz o card de story, e o outro copia o link. ~~Seriam "Card para o story" e "Copiar link".~~ Virou um botão só na ficha concluída.
11. **"Onde assisti"** no passado, com o filme ainda em andamento ou pausado. Passaria a "Onde assisto".
12. **"Buscar pessoas" e "Adicionar amigos"** abrem a mesma janela, em Amigos.
