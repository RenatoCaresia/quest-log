# language: pt
# Critérios da S2-02, escritos com o Renato em 03/12/2026. As teclas do computador, em 04/12/2026.
# No celular, as quatro fitas e a linha da busca, em 14/12/2026.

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

  Regra: no celular, a barra se recolhe junto com a rolagem

    # Desde 28/12/2026, a barra acompanha a rolagem. Antes, um gatilho a trocava de tamanho de uma vez.
    Cenário: Ler com mais espaço e voltar a navegar
      Quando desço a página com a busca fechada
      Então a moldura encolhe aos poucos, junto com a página, até 4% na largura e 6% na altura
      E os nomes, a lupa e as áreas de toque mantêm o tamanho
      Quando subo a página
      Então a barra cresce na mesma medida, até o tamanho original
      Quando toco na barra
      Então ela volta ao tamanho original e o primeiro toque já funciona
      E a barra fica inteira com a busca aberta

    Esquema do Cenário: Parar de rolar no meio do caminho
      Dado que a barra está inteira
      Quando desço <distância> px e solto o dedo
      Então a barra termina <tamanho>

      Exemplos:
        | distância | tamanho   |
        | 35        | inteira   |
        | 36        | recolhida |
        | 72        | recolhida |

    Cenário: Rolar de uma vez
      Quando dou um arranco na página
      Então a barra muda de tamanho sem tranco, em uns 300 ms

    Cenário: O efeito elástico no fim da página
      Dado que a barra está recolhida
      Quando a página passa do fim e volta sozinha
      Então a barra continua recolhida

    Cenário: Menos movimento
      Dado que pedi para reduzir o movimento
      Quando desço ou subo a página
      Então a barra muda de tamanho sem animação

  Regra: no celular, a fita da tela atual fica inserida no aparelho

    # Desde 14/12/2026, são quatro fitas: a Busca saiu da fileira e virou a linha em cima dela.
    Cenário: As fitas do celular
      Dado que estou no celular
      Então a barra tem quatro fitas: Início, Backlog, Quests e Perfil
      E em cima delas fica a linha da busca

    Esquema do Cenário: Fita inserida em cada tela
      Dado que estou no celular
      Quando abro <página>
      Então a fita "<fita>" fica inserida e marcada como a página atual
      E as outras três fitas ficam fora do aparelho

      Exemplos:
        | página                         | fita    |
        | o Início                       | Início  |
        | o Backlog                      | Backlog |
        | Quests                         | Quests  |
        | o Perfil                       | Perfil  |
        | uma página dentro do Backlog   | Backlog |

    Cenário: Nenhuma fita inserida na Busca
      Dado que estou no celular
      Quando abro a Busca
      Então as quatro fitas ficam fora do aparelho
      E o campo de busca fica aberto e destacado, marcado como a página atual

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

    Cenário: As fitas nunca encostam uma na outra
      Dado que estou no celular, numa tela de 360 a 412 px de largura
      Então sobra um vão de pelo menos 4 px entre uma fita e a outra

    @manual
    Cenário: Vibração no Android
      Dado que estou num celular Android
      Quando arrasto o dedo pela barra
      Então o celular vibra de leve a cada fita que o dedo atravessa

  # Decidida com o Renato em 14/12/2026, a partir dos protótipos da página Explorações.
  Regra: no celular, a busca fica escondida numa linha em cima das fitas

    Cenário: A linha fechada
      Dado que estou no Início, no celular
      Então vejo uma lupa de 21 px ao lado de uma linha azul-clara em cima das fitas
      E o campo de busca fica escondido

    Cenário: Tocar na linha mostra o campo
      Dado que estou no Início, no celular
      Quando toco na linha
      Então o campo "Buscar filme, série, jogo ou livro" aparece inteiro, em cima das fitas
      E só há uma lupa, fora do campo
      E o teclado continua fechado até eu tocar no campo
      E continuo no Início

    Cenário: Tocar na linha de novo esconde o campo
      Dado que estou no Início, no celular, com o campo de busca aberto
      Quando toco na linha
      Então o campo se esconde

    Cenário: Arrastar a linha para cima
      Dado que estou no Início, no celular
      Quando aperto a linha e arrasto o dedo para cima
      Então o campo vai aparecendo junto com o dedo

    Cenário: Arrastar a linha para baixo
      Dado que estou no Início, no celular, com o campo de busca aberto
      Quando aperto a linha e arrasto o dedo para baixo
      Então o campo vai se escondendo junto com o dedo

    Esquema do Cenário: Soltar a linha no meio do caminho
      Dado que estou no Início, no celular
      Quando arrasto a linha e solto com <quanto> do campo à vista
      Então o campo <resultado>

      Exemplos:
        | quanto                 | resultado              |
        | menos da metade        | volta a se esconder    |
        | exatamente a metade    | termina de aparecer    |
        | mais da metade         | termina de aparecer    |

    Esquema do Cenário: Toque ou arrasto na linha
      Dado que estou no Início, no celular
      Quando aperto a linha, movo o dedo <distância> e solto
      Então <resultado>

      Exemplos:
        | distância | resultado                                     |
        | 7 px      | conta como um toque, e o campo aparece        |
        | 8 px      | conta como arrasto, e o campo segue o dedo    |
        | 9 px      | conta como arrasto, e o campo segue o dedo    |

    Cenário: Tocar no campo abre a Busca
      Dado que estou no Backlog, no celular, com o campo de busca aberto
      Quando toco no campo
      Então a Busca abre e o mesmo campo vai para o topo antes da primeira letra
      E o teclado sobe, com o cursor no campo
      E os resultados aparecem entre o campo e o teclado
      E as fitas ficam escondidas enquanto o teclado está aberto

    Cenário: O campo fica no topo até sair da Busca
      Dado que estou na Busca, no celular
      Quando confirmo a busca pelo teclado
      Então o teclado fecha e as fitas voltam
      E o campo continua no topo com o que digitei
      E posso limpar o texto sem fechar a Busca
      E a seta de voltar fecha a Busca e me devolve à tela de onde vim

    Cenário: Escolher uma fita esconde o campo
      Dado que estou no Backlog, no celular, com o campo de busca aberto
      Quando escolho a fita de Quests
      Então o campo se esconde
      E a tela de Quests abre

    Cenário: Sair da Busca limpa o campo
      Dado que busquei "duna" no celular
      Quando escolho a fita do Início
      E depois toco no campo de busca de novo
      Então o campo começa vazio
      E a Busca mostra o que está em alta

    Cenário: A linha é fácil de acertar com o dedo
      Dado que estou no celular
      Então a linha responde ao toque numa faixa de pelo menos 44 px de altura, mesmo parecendo fina

    Cenário: A linha com o leitor de tela
      Dado que estou no celular, com o leitor de tela
      Quando chego à linha
      Então ela é anunciada como o botão "Mostrar a busca", fechado
      E com o campo aberto, como "Esconder a busca", aberto

    Cenário: A linha com o reduzir movimento
      Dado que pedi ao sistema para reduzir movimento
      Quando toco na linha
      Então o campo aparece sem deslizar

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

    # Documento de ajustes de UX, 17/12/2026, item 9.
    Cenário: Voltar a uma tela por um cartão ou pelo Voltar do navegador
      Dado que fui do Perfil para o Início pela tecla, no computador
      Quando abro o Perfil pelo cartão "Seu resumo"
      Então só o Perfil fica destacado, e nenhuma tecla fica travada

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
      Então a barra tem só as fitas de Início, Backlog, Quests e Perfil e a linha da busca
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
      E o campo de busca tem pelo menos 44 px de altura
