# language: pt
# Critérios da S2-02, escritos com o Renato em 03/12/2026. As teclas do computador, em 04/12/2026.

Funcionalidade: Barra do app no celular e no computador
  Como pessoa que usa o Quest Log no celular e no computador
  Quero trocar de tela por uma barra que eu alcance e entenda na hora
  Para ir aonde quero com um toque e sentir o app responder

  Contexto:
    Dado que entrei no Quest Log

  Regra: a barra fica embaixo até 767 px de largura e em cima a partir de 768 px

    Esquema do Cenário: Onde fica a barra conforme a largura da tela
      Quando abro o app numa tela de <largura> px de largura
      Então a barra aparece <onde>

      Exemplos:
        | largura | onde                                 |
        | 767     | embaixo, com as fitas VHS            |
        | 768     | em cima, com a estante de locadora   |
        | 769     | em cima, com a estante de locadora   |

    Cenário: Nenhuma página rola para o lado no celular
      Dado uma tela de 360 px de largura
      Quando abro cada página do app
      Então nada rola para o lado

  Regra: no celular, a fita da tela atual fica inserida no aparelho

    Esquema do Cenário: Fita inserida em cada tela
      Dado que estou no celular
      Quando abro <página>
      Então a fita "<fita>" fica inserida e marcada como a página atual
      E as outras quatro fitas ficam fora do aparelho

      Exemplos:
        | página                         | fita    |
        | o Início                       | Início  |
        | o Backlog                      | Backlog |
        | a Busca                        | Busca   |
        | Quests                         | Quests  |
        | o Perfil                       | Perfil  |
        | uma página dentro do Backlog   | Backlog |

    Cenário: Trocar de tela escolhendo uma fita
      Dado que estou no Início, no celular
      Quando escolho a fita do Backlog
      Então a fita do Início sai do aparelho e a do Backlog entra
      E a tela do Backlog abre

    Cenário: Escolher a fita da tela atual
      Dado que estou no Backlog, no celular
      Quando escolho a fita do Backlog
      Então continuo no Backlog, sem o efeito de troca de tela

    Cenário: Arrastar o dedo pela barra
      Dado que estou no Início, no celular
      Quando arrasto o dedo pela barra até a fita de Quests e solto
      Então cada fita que o dedo atravessa sobe um pouco
      E a fita de Quests entra no aparelho
      E a tela de Quests abre

    Cenário: Desistir do arrasto
      Dado que estou no Início, no celular
      Quando arrasto o dedo pela barra e solto em cima da fita do Início
      Então continuo no Início

    @manual
    Cenário: Vibração no Android
      Dado que estou num celular Android
      Quando arrasto o dedo pela barra
      Então o celular vibra de leve a cada fita que o dedo atravessa

  # Desde 04/12/2026: as lombadas viraram as teclas de um deck de fita (opção B, escolhida pelo Renato).
  Regra: no computador, Início, Backlog e Quests são teclas de um deck de fita

    Esquema do Cenário: O que fica apertado em cada tela
      Dado que estou no computador
      Quando abro <página>
      Então <destaque>

      Exemplos:
        | página    | destaque                                                              |
        | o Início  | a tecla do Início fica travada embaixo e marcada como a página atual  |
        | o Backlog | a tecla do Backlog fica travada embaixo e marcada como a página atual |
        | Quests    | a tecla de Quests fica travada embaixo e marcada como a página atual  |
        | a Busca   | nenhuma tecla fica travada, e o campo de busca fica destacado         |
        | o Perfil  | nenhuma tecla fica travada, e o perfil fica destacado                 |

    Cenário: Apertar outra tecla
      Dado que estou no Início, no computador
      Quando aperto a tecla do Backlog
      Então ela desce até o fundo enquanto seguro o clique
      E ao soltar ela trava embaixo e o Backlog abre
      E a tecla do Início sobe de volta, com um pulinho

    Cenário: Passar o mouse ou o foco numa tecla
      Dado que estou no Início, no computador
      Quando passo o mouse ou o foco do teclado pela tecla do Backlog
      Então ela cede um pouco e a faixa de cor dela fica mais forte
      E volta como estava quando o mouse ou o foco sai

    Esquema do Cenário: As teclas em cada largura do computador
      Dado que a tela tem <largura>
      Então as teclas mostram <conteúdo>

      Exemplos:
        | largura         | conteúdo                                                        |
        | 1280 px ou mais | o símbolo e o nome dentro da tecla                              |
        | 1024 a 1279 px  | o símbolo e o nome dentro de uma tecla mais estreita            |
        | 768 a 1023 px   | só o símbolo na tecla, e o nome escrito no painel embaixo dela  |

    Cenário: O nome continua para o leitor de tela nas telas menores
      Dado que a tela tem entre 768 e 1023 px
      Quando ando pelas teclas com o leitor de tela
      Então cada tecla é anunciada com o nome da sua tela

  Regra: o Sair fica junto do perfil

    Cenário: Sair no celular
      Dado que estou no celular
      Então a barra tem só Início, Backlog, Busca, Quests e Perfil
      E o botão de sair fica na tela do Perfil

    Cenário: Sair no computador
      Dado que estou no computador
      Então vejo um botão pequeno de sair no canto direito da barra, ao lado do perfil
      E o perfil leva para a tela do Perfil

  Regra: toda troca de tela tem o efeito curto de fita VHS

    Cenário: Efeito ao trocar de tela
      Quando vou para outra tela pela barra
      Então uma faixa de tracking passa pela tela
      E todas as letras da tela ficam por um instante com o eco separado, como um VHS fora de sintonia
      E "▶ PLAY" aparece no canto, na cor da tela nova
      E em cerca de 0,6 s tudo volta ao normal, aos poucos

    Cenário: O efeito não atrapalha
      Quando vou para outra tela pela barra
      Então já posso usar a tela nova enquanto o efeito termina
      E o leitor de tela não lê o "▶ PLAY"

    Cenário: Reduzir movimento
      Dado que pedi ao sistema para reduzir movimento
      Quando vou para outra tela pela barra
      Então a tela troca sem faixa, sem tremor e sem "▶ PLAY"
      E as fitas trocam de lugar sem animação
      E as teclas trocam sem o pulinho

  Regra: a barra funciona com o teclado e com o leitor de tela

    Cenário: Andar pela barra com o teclado
      Quando ando pela barra com o Tab
      Então cada fita ou tecla tem o nome da sua tela
      E a da tela atual é anunciada como a página atual
      E consigo abrir cada tela com o Enter

    Cenário: Alvos de toque
      Dado que estou no celular
      Então cada fita ocupa pelo menos 44 por 44 px
