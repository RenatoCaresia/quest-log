# language: pt
Funcionalidade: Concluir e avaliar pela ficha
  Como quem guarda filmes, séries, jogos e livros
  Quero marcar que terminei, dar a minha nota e achar o título de novo na estante
  Para registrar o fim sem dúvida sobre o que foi salvo

  # Ajuste da QL-04, decidido com o Renato em 08/12/2026. Tarefa principal: "Terminei um
  # filme, quero dar nota 4,5 e encontrá-lo novamente na estante". O XP segue
  # docs/regras-do-jogo.md: concluir dá o XP da mídia, só a primeira nota dá 200, e desmarcar
  # a conclusão estorna os dois. Nenhuma regra de XP muda aqui.

  Contexto:
    Dado que estou logado

  Regra: a ficha destaca o "Marcar como …" de cada mídia, que pergunta antes

    Esquema do Cenário: O botão de cada mídia
      Dado um <midia> em andamento
      Quando abro a ficha
      Então vejo o botão "<botao>" como <destaque>

      Exemplos:
        | midia | botao                  | destaque                                                   |
        | filme | Marcar como assistido  | a ação principal                                           |
        | jogo  | Marcar como jogado     | a ação principal                                           |
        | série | Marcar como assistida  | ação secundária, abaixo do "Marcar T1 E4 como visto"      |
        | livro | Marcar como lido       | ação secundária, abaixo da página                          |

    Cenário: Confirmar antes de concluir
      Dado o filme Matrix em andamento
      Quando toco em "Marcar como assistido"
      Então vejo a pergunta "Marcar Matrix como assistido?"
      E os botões "Confirmar +500 XP" e "Cancelar"

    Cenário: Cancelar não muda nada
      Dado a pergunta "Marcar Matrix como assistido?" aberta
      Quando toco em "Cancelar"
      Então Matrix continua em andamento
      E o foco volta para o botão "Marcar como assistido"

    Cenário: Na última página ou no último episódio, a pergunta usa o mesmo verbo
      Dado uma série em andamento no penúltimo episódio
      Quando marco o último episódio como visto
      Então a pergunta do fim oferece "Confirmar +1.500 XP" e "Só marcar o episódio"

    # Bug achado pelo Renato no iPhone em 24/12/2026: apareciam dois "Confirmar +1.500 XP".
    Cenário: Uma pergunta de cada vez
      Dado a pergunta "Marcar Ruptura como assistida?" aberta
      Quando marco o último episódio como visto
      Então vejo só a pergunta "T2 E10 é o último episódio. Terminou?"
      E "Marcar como assistida" só volta quando respondo a ela

  Regra: depois de confirmar, o resultado aparece onde estava a ação

    Esquema do Cenário: O que a ficha mostra ao concluir
      Dado um <midia> em andamento, numa conta com <xp_antes> XP
      Quando confirmo a conclusão
      Então, no lugar do botão, vejo "<concluido>" e "+<xp> XP"<nivel>
      E o leitor de tela ouve o mesmo

      Exemplos:
        | midia | xp_antes | concluido       | xp    | nivel                              |
        | filme | 0        | Filme concluído | 500   |                                    |
        | filme | 800      | Filme concluído | 500   | e "Você chegou ao nível 2"         |
        | jogo  | 0        | Jogo concluído  | 2.000 | e "Você chegou ao nível 2"         |
        | série | 0        | Série concluída | 1.500 | e "Você chegou ao nível 2"         |
        | livro | 0        | Livro concluído | 1.500 | e "Você chegou ao nível 2"         |

    Cenário: Se a conclusão falha, nada muda
      Dado o filme Matrix em andamento
      E que o servidor não consegue gravar
      Quando confirmo "Confirmar +500 XP"
      Então vejo "Não deu para concluir agora. Tente de novo."
      E Matrix continua em andamento, sem XP a mais

  # Decidido em 15/12/2026, com um protótipo (docs/backlog/QL-05.md), e estendido em 16/12/2026 para
  # todo ganho de XP na ficha, por qualquer caminho. As regras de XP e de nível não mudam.
  Regra: concluir comemora, sem travar a ficha

    Cenário: O XP enche a barra do nível
      Dado o filme Matrix em andamento, numa conta com 3.700 XP
      Quando confirmo a conclusão
      Então o símbolo do filme bate na caixa, e a luz passa pela capa
      E o número sobe até "+500 XP", junto com a barra do nível 3
      E a barra mostra em creme o que eu já tinha e, na cor do filme, o que entrou agora
      E vejo "Faltam 1.800 XP para o nível 4"

    Cenário: Subir de nível
      Dado o filme Matrix em andamento, numa conta com 9.700 XP
      Quando confirmo a conclusão
      Então a barra do nível 4 enche, o número 5 passa por cima da tela e pousa na caixa
      E vejo "Você chegou ao nível 5", "Aventureiro" e "Faltam 4.800 XP para o nível 6"

    # Desde 21/12/2026, cada uma tem a sua cena: ql-07-quests-e-metas.feature. Quando a ação também
    # descobre uma conquista, ela vem por último: ql-06-conquistas.feature.
    Cenário: Quests e metas chegam uma a uma
      Dado que concluir Matrix completa uma quest e a meta do ano
      Quando confirmo a conclusão
      Então cada uma abre por cima da ficha na sua vez, e o XP dela entra na mesma barra
      E, ao fechar, a caixa mostra as duas, com o XP de cada uma e "Ver em Quests"

    Cenário: A primeira nota soma na mesma barra
      Dado que acabei de concluir Matrix
      Quando dou 4 estrelas e meia, mesmo no meio da comemoração
      Então as estrelas acendem uma a uma
      E os 200 XP entram na barra, depois do que ainda faltava comemorar

    Esquema do Cenário: Ganhar XP comemora sempre
      Dado um filme numa conta com 800 XP
      Quando <ação>
      Então vejo "<título>" com a barra do nível enchendo, e o piano toca
      E, quando o XP passa de 1.000, o número 2 passa por cima da tela e pousa na caixa

      Exemplos:
        | ação                                                       | título           |
        | concluo pelo botão "Marcar como assistido"                 | Filme concluído  |
        | escolho "Concluído" nas opções de status                   | Filme concluído  |
        | dou a primeira nota a um filme concluído outro dia         | Primeira nota    |

    Cenário: As estrelas tocam em todo toque
      Dado um filme já concluído, com 4 estrelas e meia
      Quando troco a nota ou toco de novo na mesma
      Então as estrelas acendem uma a uma, e cada uma toca uma nota
      E tocar de novo na mesma nota não grava nada

    Cenário: Perder XP não se comemora
      Quando desmarco a conclusão de Matrix
      Então vejo "−500 XP" num aviso parado, sem som

    # Pedido do Renato em 24/12/2026. Até aqui, um botão desligava o som neste aparelho.
    Cenário: Quem cala o som é o aparelho
      Dado um filme concluído
      Então não há botão de som na ficha nem na comemoração
      E o volume e o modo silencioso do aparelho decidem se ele se ouve
      E quem tinha desligado o som no botão antigo volta a ouvir

    Cenário: Com o movimento reduzido
      Dado que o meu aparelho pede menos movimento
      Quando confirmo a conclusão
      Então o XP, a barra, o nível, as quests e as metas já aparecem prontos
      E nada passa por cima da tela, e só o som acompanha

    Cenário: O leitor de tela não espera a animação
      Quando confirmo a conclusão
      Então o foco vai para "Filme concluído"
      E o leitor de tela ouve de uma vez o XP, o nível, as quests e as metas

    Cenário: Sair no meio e voltar
      Dado que a comemoração de Matrix ainda está acontecendo
      Quando toco em "← Backlog" e depois volto à ficha
      Então nada passa por cima do Backlog
      E a ficha mostra o resultado pronto, sem tocar de novo

    Cenário: Concluir de novo sem ganhar XP
      Dado um filme que já deu o XP dele
      Quando confirmo a conclusão
      Então vejo só "Filme concluído", sem número nem barra

  Regra: a nota é opcional, e "Sua nota" fica separada da "Nota do público"

    Cenário: A nota aparece logo depois de concluir, sem obrigar
      Dado que acabei de concluir Matrix
      Então vejo "Sua nota", com "Opcional · a primeira nota dá +200 XP"
      E posso voltar à estante sem dar nota, e Matrix continua concluído

    Cenário: A nota do público vem da fonte, à parte
      Dado o filme Matrix concluído, com nota 4,1 no TMDB
      Quando abro a ficha
      Então vejo "Nota do público" com 4,1, separada de "Sua nota"
      E a nota do público não muda quando dou a minha

    Cenário: Fonte fora do ar
      Dado que o TMDB não responde
      Quando abro a ficha de Matrix
      Então vejo "Nota do público: indisponível agora"
      E "Sua nota" funciona normalmente

  Regra: a nota mostra o número e o "Salvando…" até o servidor confirmar

    Cenário: Dar 4,5 a um filme concluído
      Dado o filme Matrix concluído, sem nota
      Quando escolho 4 estrelas e meia
      Então vejo as estrelas em 4,5 e o número "4,5" ao lado
      E vejo "Salvando…" até o servidor confirmar
      E depois vejo "Nota salva" e "+200 XP"
      E, ao recarregar a página, a nota continua 4,5

    Cenário: Trocar a nota não dá XP de novo
      Dado o filme Matrix concluído com nota 4,5
      Quando troco para 4 estrelas
      Então vejo "4" ao lado das estrelas, "Salvando…" e depois "Nota salva", sem XP

    Cenário: Se a nota falha, a conclusão fica
      Dado o filme Matrix concluído, sem nota
      E que o servidor não consegue gravar a nota
      Quando escolho 4 estrelas e meia
      Então vejo "Não deu para salvar a sua nota." e o botão "Tentar novamente", junto das estrelas
      E Matrix continua concluído, com os 500 XP da conclusão
      E, ao recarregar a página, Matrix está concluído e sem nota

    Cenário: Tentar novamente grava a mesma nota
      Dado que a nota 4,5 de Matrix não foi salva
      Quando toco em "Tentar novamente" e o servidor responde
      Então vejo "Nota salva" e "+200 XP"

    Cenário: Desmarcar a conclusão segue as regras de sempre
      Dado o filme Matrix concluído com nota 4,5
      Quando escolho "Desmarcar conclusão" e confirmo
      Então Matrix volta para Assistindo, sem nota
      E perco os 500 XP da conclusão e os 200 da nota

  Regra: no celular, a nota se dá tocando ou deslizando o dedo pelas estrelas

    Cenário: Meia estrela com o dedo
      Dado o filme Matrix concluído, no celular
      Quando deslizo o dedo pelas estrelas e paro na metade da quinta
      Então o número ao lado acompanha o dedo até "4,5"
      E, ao soltar, a nota 4,5 é salva

    Cenário: Um toque também vale
      Dado o filme Matrix concluído, no celular
      Quando toco na metade esquerda da quinta estrela
      Então a nota 4,5 é salva

    Cenário: A faixa das estrelas é fácil de acertar
      Quando abro a ficha de um item concluído no celular
      Então a faixa das estrelas tem pelo menos 44 px de altura e ocupa a largura das cinco estrelas

    # Da revisão integrada de 08/12/2026 (P6): ao lado da capa, a meia estrela tinha 17 px.
    # Decidido em 09/12/2026: só a "Sua nota" ocupa a largura toda, abaixo da capa.
    Cenário: A meia estrela cabe o dedo
      Quando abro a ficha de Matrix, concluído, num celular de 360 px
      Então a "Sua nota" fica abaixo da capa, com a largura toda da ficha
      E cada meia estrela tem pelo menos 24 px de largura
      E o rótulo e o título continuam ao lado da capa

    # Decidido em 15/12/2026: antes, só o item concluído descia para baixo da capa.
    Cenário: No celular, tudo o que se faz na ficha usa a largura toda
      Dado a série Ruptura em "Assistindo", em T2 E9, num celular de 360 px
      Quando abro a ficha
      Então o título, o ano e a nota do público ficam ao lado da capa
      E o status, o progresso e os botões ficam embaixo dela, com a largura toda
      E "Marcar T2 E10 como visto" cabe numa linha só
      E a barra mostra o quanto já vi

    Cenário: No celular, a pergunta aparece inteira
      Dado o filme Matrix em andamento, no celular
      Quando toco em "Marcar como assistido"
      Então a pergunta, "Confirmar +500 XP" e "Cancelar" ficam acima da barra de fitas

    Cenário: No computador, a nota continua ao lado da capa
      Quando abro a ficha de Matrix, concluído, no computador
      Então a "Sua nota" fica na coluna ao lado da capa, como antes

  Regra: no computador, tudo funciona pelo teclado

    Cenário: Concluir e dar nota só com o teclado
      Dado o filme Matrix em andamento, no computador
      Quando chego com Tab em "Marcar como assistido" e aperto Enter
      Então o foco vai para a pergunta "Marcar Matrix como assistido?"
      Quando aperto Tab até "Confirmar +500 XP" e aperto Enter
      Então o foco vai para "Filme concluído"
      Quando aperto Tab até as estrelas e uso as setas até 4 estrelas e meia
      Então o número mostra "4,5" e a nota é salva, mesmo com o mouse parado em outra estrela
      E o foco é visível em cada passo

  Regra: na volta, fica claro para onde o título foi

    Cenário: Voltar ao Backlog depois de concluir
      Dado que concluí Matrix pela ficha, aberta pelo Backlog filtrado por "Em andamento"
      Quando toco em "← Backlog"
      Então vejo o aviso "Matrix foi para Minha estante" e o link "Ver na estante"
      E o link abre "Minha estante", com Matrix lá

    Cenário: Era o último em andamento
      Dado que Matrix era o único título em andamento
      Quando concluo Matrix e volto ao Início
      Então vejo "Nada em andamento" e, junto, "Matrix foi para Minha estante", com "Ver na estante"

    Cenário: O aviso acompanha a rolagem até eu fechar
      Dado que vi o aviso "Matrix foi para Minha estante"
      Quando rolo a lista
      Então o aviso continua à vista, e o "×" o fecha

    Cenário: O aviso aparece uma vez só
      Dado que vi o aviso "Matrix foi para Minha estante"
      Quando recarrego a página ou abro o Backlog de novo
      Então o aviso não aparece mais

  # Da revisão integrada de 08/12/2026 (P3): o "← Backlog" esperava a gravação sem dar sinal.
  # Decidido em 09/12/2026: vale para todas as gravações da ficha (o status, o progresso, o
  # concluir e a nota), no "← Backlog" e no "← Início".
  Regra: com uma gravação a caminho, a volta avisa que está salvando e só sai depois

    Cenário: Voltar enquanto a nota salva
      Dado que dei 4,5 estrelas a Matrix e a ficha mostra "Salvando…"
      Quando toco em "← Backlog"
      Então o link vira "Salvando antes de voltar…" e o leitor de tela ouve o mesmo
      E quando a nota é salva, vou para o Backlog sem tocar de novo

    Cenário: Um segundo toque não faz nada
      Dado que o link mostra "Salvando antes de voltar…"
      Quando toco nele de novo
      Então continuo esperando a mesma gravação, e vou para o Backlog uma vez só

    Esquema do Cenário: Toda gravação da ficha segura a volta
      Dado que <gravei> e a gravação ainda não voltou
      Quando toco em "<volta>"
      Então o link vira "Salvando antes de voltar…"
      E vou para <destino> quando a gravação termina

      Exemplos:
        | gravei                           | volta     | destino    |
        | mudei o status para "Pausado"    | ← Backlog | o Backlog  |
        | registrei o episódio T1 E4       | ← Backlog | o Backlog  |
        | marquei Matrix como assistido    | ← Início  | o Início   |
        | dei 4,5 estrelas a Matrix        | ← Início  | o Início   |

    Cenário: A gravação falha enquanto espero para voltar
      Dado que o link mostra "Salvando antes de voltar…"
      Quando a nota não é salva
      Então continuo na ficha, com "Não deu para salvar a sua nota." e o "Tentar novamente"
      E o link volta a ser "← Backlog"

    Cenário: Sem nada gravando, a volta é na hora
      Dado que a nota de Matrix já foi salva
      Quando toco em "← Backlog"
      Então vou para o Backlog, sem o "Salvando antes de voltar…"
