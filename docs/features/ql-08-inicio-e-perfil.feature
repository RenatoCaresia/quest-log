# language: pt
Funcionalidade: Início e Perfil
  Como quem guarda filmes, séries, jogos e livros
  Quero abrir o app e ver o que estou vendo, lendo e jogando agora
  Para lembrar onde parei e registrar o próximo avanço

  # Decidido com o Renato em 08/12/2026, depois do protótipo A e B
  # (https://claude.ai/artifact/3LCGosVJfg9p2yDhV3WTWE): vale a versão B. O card abre a
  # ficha, o título e o ponto de retomada vêm em destaque, e o Início não tem mais o atalho
  # para concluir. Esta primeira fatia da QL-08 entra antes da QL-11.
  #
  # Na Sprint 5, em 14/12/2026, o Renato decidiu o resto: no Início, as quests e as metas
  # ativas, cada uma com a barra, e o resumo, que leva ao Perfil; no Perfil, os números desde
  # sempre com os do ano ao lado, e a média das notas por mídia. As páginas lidas e os
  # episódios vistos seguem docs/regras-do-jogo.md (QL-10), e o que conta para o ano é o ano da
  # primeira conclusão, como nas metas (QL-07).
  #
  # Na Sprint 6, em 14/12/2026, o Renato aprovou o Início em lista (a opção B do modelo
  # Quest-Log-Inicio-Lista.html): "Em andamento" com o mais recente em destaque e os outros em
  # linhas, e "Seu nível", "Quests" e "Seu resumo" ao lado, no computador, ou embaixo, no
  # celular. A ordem passa a ser do que avançou por último. As métricas, os prazos, as
  # recompensas e os caminhos que já existiam continuam.

  Contexto:
    Dado que estou logado

  Regra: o Início mostra até 4 títulos em andamento, do que avançou por último

    # A data de cada título é a mais nova entre a de quando ele entrou em andamento
    # (status_desde) e a do último progresso salvo (a página ou o episódio). Abrir a ficha,
    # favoritar, dar nota ou mudar os dados não muda a ordem. Na mesma data, vale o id.
    Cenário: Os títulos em andamento
      Dado que tenho no backlog:
        | titulo        | status     | desde          | ultimo progresso |
        | Hollow Knight | Jogando    | 3 de outubro   |                  |
        | Ruptura       | Assistindo | 12 de novembro | 2 de dezembro    |
        | Duna          | Lendo      | 20 de novembro |                  |
        | Torto Arado   | Lendo      | 1 de dezembro  |                  |
        | Matrix        | Quero      | 5 de dezembro  |                  |
      Quando abro o Início
      Então vejo, em "Em andamento", Ruptura, Torto Arado, Duna e Hollow Knight, nesta ordem
      E Ruptura vem em destaque, e os outros em linhas menores
      E não vejo Matrix

    Esquema do Cenário: Valores-limite do último progresso
      Dado que Ruptura entrou em andamento em 12 de novembro e Duna em 20 de novembro, às 15:00
      E que salvei o progresso de Ruptura em 20 de novembro, às <hora>
      Quando abro o Início
      Então vejo <primeiro> antes

      Exemplos:
        | hora         | primeiro           |
        | 14:59:59.999 | Duna               |
        | 15:00:00.000 | o de id menor      |
        | 15:00:00.001 | Ruptura            |

    Cenário: Abrir a ficha sem mudar nada não muda a ordem
      Dado que vejo Hollow Knight, Ruptura e Duna, nesta ordem
      Quando abro a ficha de Duna pelo Início e volto sem mudar nada
      Então a ordem continua a mesma
      E o foco volta ao card de Duna

    Cenário: Salvar a página leva o livro para o destaque
      Dado que vejo Hollow Knight, Ruptura e Duna, nesta ordem
      Quando abro a ficha de Duna pelo Início, salvo a página 172 e volto
      Então Duna vem em destaque, com "Página 172 de 605", e o foco volta ao card dele
      E depois de recarregar a página, a ordem e a página continuam

    Cenário: Um quinto título com o progresso novo entra no topo
      Dado que tenho 5 títulos em andamento, e Ruptura é o que avançou há mais tempo
      Quando marco o próximo episódio de Ruptura
      E volto para o Início
      Então Ruptura vem em destaque, e o que tinha avançado há mais tempo entre os outros sai

    Esquema do Cenário: Valores-limite do limite de 4
      Dado que tenho <quantos> títulos em andamento
      Quando abro o Início
      Então vejo <cards> cards e <link>

      Exemplos:
        | quantos | cards | link                                     |
        | 1       | 1     | o link "Ver backlog"                     |
        | 4       | 4     | o link "Ver backlog"                     |
        | 5       | 4     | o link "Ver backlog", que mostra os 5    |

    Cenário: Ver backlog
      Quando toco em "Ver backlog" no Início
      Então abro o Backlog filtrado por "Em andamento"

    Esquema do Cenário: Os status que não entram
      Dado que o meu único título está em "<status>"
      Quando abro o Início
      Então ele não aparece em "Em andamento"

      Exemplos:
        | status     |
        | Quero      |
        | Pausado    |
        | Abandonado |
        | Concluído  |

  Regra: o card mostra a mídia, o título e onde parei; a barra só com o progresso que se mede

    Esquema do Cenário: O que o card mostra
      Dado um <midia> em andamento, <progresso>
      Quando abro o Início
      Então o card mostra o ícone e o nome da mídia, o título e <onde>

      Exemplos:
        | midia | progresso                                  | onde                                                                       |
        | série | em T1 E3, com 2 temporadas, de 9 e 10      | "Próximo · T1 E4", "Último visto · T1 E3" no destaque, e a barra em 15%     |
        | série | sem nenhum episódio marcado                | "Próximo · T1 E1" e "Nenhum episódio marcado" no destaque, sem a barra      |
        | série | em T2 E10, o último                        | "Você viu o último episódio" e "Último visto · T2 E10" no destaque          |
        | série | em T1 E3, sem os episódios da fonte        | "Último visto · T1 E3", sem a barra                                        |
        | livro | na página 120 de 605                       | "Página 120 de 605" e a barra em 19%                                       |
        | livro | na página 40, sem o total                  | "Página 40", sem a barra                                                   |
        | livro | sem nenhuma página registrada              | "Nenhuma página registrada", sem a barra                                   |
        | jogo  | sem progresso, porque jogo não tem         | "Jogando", sem a barra                                                     |
        | filme | sem progresso, porque filme não tem        | "Assistindo", sem a barra                                                  |

    Cenário: A capa
      Dado um título com a capa da fonte
      Quando abro o Início
      Então o card mostra a capa, sem a lombada
      E um título sem capa mostra o símbolo da mídia no lugar

    Cenário: O leitor de tela ouve o mesmo que se vê
      Dado a série Ruptura em andamento, em T1 E3, em destaque
      Quando o leitor de tela chega ao card
      Então ele ouve "Ruptura, Série, Próximo: T1 E4, Último visto: T1 E3"

  Regra: o card abre a ficha, e voltar mostra o progresso novo

    Cenário: Registrar o próximo episódio e voltar
      Dado a série Ruptura em andamento, em T1 E3
      Quando toco no card de Ruptura no Início
      E toco em "Marcar T1 E4 como visto"
      E volto para o Início
      Então o card de Ruptura mostra "Último visto · T1 E4" e "Próximo · T1 E5"

    Cenário: Corrigir um registro errado e voltar
      Dado a série Ruptura em andamento, em T1 E3
      Quando abro a ficha pelo Início, marco T1 E4 por engano e toco em "Desfazer"
      E volto para o Início
      Então o card de Ruptura mostra "Próximo · T1 E4"

    Cenário: Concluir pela ficha tira o título do Início
      Dado a série Ruptura em andamento
      Quando abro a ficha pelo Início, toco em "Concluir série" e confirmo
      E volto para o Início
      Então Ruptura não aparece em "Em andamento"
      E "Seu nível" mostra os 1.500 XP a mais

    Cenário: O Início não conclui direto
      Quando abro o Início
      Então nenhum card tem o botão de concluir: concluir é só pela ficha, com confirmação

  Regra: o Início mostra o meu nível e quanto falta para o próximo

    Cenário: O nível no Início
      Dado que tenho 71.500 XP
      Quando abro o Início
      Então vejo, em "Seu nível", o nível 12, "Veterano", "71.500 XP no total", a barra e "Faltam 6.500 XP para o nível 13"
      E tocar no cartão abre o Perfil

  # Documento de ajustes de UX, 17/12/2026, item 6.
  Regra: os blocos do Início seguem a mesma grade

    Cenário: Os blocos alinhados no computador
      Dado que abro o Início no computador, com ou sem algo em andamento
      Então cada bloco tem o seu título em cima: "Em andamento", "Seu nível", "Quests" e "Seu resumo"
      E os títulos e os cartões que ficam lado a lado começam na mesma altura
      E o "Ver todas" fica dentro da coluna das quests

  Regra: sem nada em andamento, o Início diz o que fazer

    Cenário: Conta vazia
      Dado que não tenho nenhum título no backlog
      E que pulei o primeiro acesso
      Quando abro o Início
      Então vejo "Sua estante está vazia" e o botão "Buscar meu primeiro título"
      E o botão abre a Busca

    Cenário: Estante só com o que ainda não comecei
      Dado que tenho títulos em "Quero", mas nenhum em andamento
      Quando abro o Início
      Então vejo "Nada em andamento" e o botão "Escolher na estante"
      E o botão abre o Backlog filtrado por "Quero"

    Cenário: Tudo em dia
      Dado que tenho títulos no backlog, mas nenhum em "Quero" nem em andamento
      Quando abro o Início
      Então vejo "Nada em andamento", "Tudo em dia!" e o botão "Buscar outro título"
      E o botão abre a Busca

  Regra: o Início mostra as quests e as metas ativas, cada uma com a barra

    Cenário: As quests e as metas no Início
      Dado que tenho as quests ativas "Concluir 3 jogos em 30 dias", com 1 / 3, e "Assistir 2 filmes em 7 dias", com 0 / 2
      E que tenho a meta "Ler 24 livros" de 2026, com 5 / 24
      Quando abro o Início
      Então vejo, em "Quests", as duas quests e a meta, cada uma com a barra, o prazo e a recompensa
      E as quests vêm do prazo mais perto para o mais longe, como na tela de Quests, e a meta vem depois delas
      E cada uma mostra quantos dias faltam e até quando vai, como na tela de Quests
      E o link "Ver todas" abre a tela de Quests

    Cenário: Tocar numa quest abre a tela de Quests
      Dado que tenho uma quest ativa
      Quando toco nela no Início
      Então abro a tela de Quests

    Esquema do Cenário: O que entra em "Quests"
      Dado que tenho uma quest <estado>
      Quando abro o Início
      Então ela <aparece>

      Exemplos:
        | estado                       | aparece                                  |
        | ativa                        | aparece em "Quests"                      |
        | completada                   | não aparece: ela fica na tela de Quests  |
        | que falhou                   | não aparece: ela fica na tela de Quests  |
        | de que desisti               | não aparece: ela fica na tela de Quests  |

    Cenário: As metas do ano passado não entram
      Dado que estamos em 2026 e que tenho a meta de filmes de 2025
      Quando abro o Início
      Então ela não aparece em "Quests"

    Cenário: Nenhuma quest nem meta ativa
      Dado que não tenho nenhuma quest ativa nem meta do ano
      Quando abro o Início
      Então vejo, em "Quests", "Nenhuma quest ativa" e o botão "Criar uma quest", sem o "Ver todas"
      E o botão abre a tela de Quests

    Cenário: O leitor de tela ouve o mesmo que na tela de Quests
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 1 / 3
      Quando o leitor de tela passa pela quest no Início
      Então ele ouve "Concluir 3 jogos em 30 dias, ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP"

  Regra: "Seu resumo" leva ao Perfil

    Cenário: O resumo
      Dado que estamos em 2026
      E que tenho 42 títulos no backlog, 12 deles concluídos pela primeira vez em 2026
      E que li 1.830 páginas e vi 64 episódios em 2026
      Quando abro o Início
      Então vejo, em "Seu resumo", "42 no backlog", "12 concluídos em 2026", "1.830 páginas lidas" e "64 episódios vistos"
      E tocar no cartão abre o Perfil

    Cenário: O resumo com a conta vazia
      Dado que não tenho nenhum título no backlog
      Quando abro o Início
      Então o resumo mostra "0 no backlog", "0 concluídos em 2026", "0 páginas lidas" e "0 episódios vistos"

  Regra: o Início se arruma conforme o que há para mostrar

    # No celular, uma coluna: "Em andamento", "Quests", "Seu nível" e "Seu resumo". No
    # computador, a partir de 768 px, duas colunas (arranjoDoInicio, em src/lib/inicio/tela.ts).
    Esquema do Cenário: O arranjo no computador
      Dado que tenho <titulos> títulos em andamento e <quests> quests ou metas ativas
      Quando abro o Início num computador
      Então <arranjo>

      Exemplos:
        | titulos | quests | arranjo                                                                                    |
        | 4       | 1      | o nível, as quests e o resumo ficam ao lado da lista, e o resumo termina junto dela        |
        | 2       | 1      | os números do resumo entram no cartão do nível, com as quests embaixo, ao lado da lista    |
        | 3       | 1      | os números do resumo entram no cartão do nível, com as quests embaixo, ao lado da lista    |
        | 1       | 1      | as quests ficam embaixo do que está em andamento, e o resumo, embaixo do nível              |
        | 0       | 1      | as quests ficam embaixo do convite, e o resumo, embaixo do nível                            |
        | 4       | 0      | o "Nenhuma quest ativa" fica embaixo da lista, e o resumo, embaixo do nível                 |

  Regra: o Perfil mostra o meu nível e a barra até o próximo

    # Desde 21/12/2026, o nível fica no cartão de identidade, no alto do Perfil, e diz quanto falta,
    # como no Início (docs/features/ql-13-perfil.feature).
    Cenário: O nível no Perfil
      Dado que tenho 71.500 XP
      Quando abro o Perfil
      Então vejo, no cartão, o nível 12, "Veterano", "71.500 XP no total" e "Faltam 6.500 XP para o nível 13", com a barra

  Regra: o Perfil mostra os números de cada mídia, desde sempre e no ano

    Cenário: Os números de cada mídia
      Dado que estamos em 2026
      E que tenho no backlog:
        | midia | no backlog | concluídos | concluídos em 2026 | notas que dei     |
        | filme | 20         | 15         | 6                  | 4, 4,5 e 3        |
        | série | 8          | 3          | 1                  | nenhuma           |
        | jogo  | 6          | 2          | 2                  | 5                 |
        | livro | 8          | 4          | 3                  | 3,5 e 4           |
      Quando abro o Perfil
      Então vejo, em cada mídia, o total no backlog, os concluídos e os concluídos em 2026
      E vejo a média das notas de filme em "nota 3,8", de jogo em "nota 5,0" e de livro em "nota 3,8"
      E vejo "sem nota" em série

    # A média é das notas que eu dei, com uma casa, como as outras notas do app (4,5 + 4 + 3 = 11,5,
    # e 11,5 / 3 = 3,83, que fica 3,8; 3,5 + 4 = 7,5, e 7,5 / 2 = 3,75, que sobe para 3,8). O que conta para o ano é o ano da primeira conclusão:
    # concluir de novo em 2026 um filme concluído em 2025 não o conta em 2026.

    Cenário: Os números de cada status
      Dado que tenho 8 títulos em Quero, 7 em andamento, 1 pausado, 2 abandonados e 24 concluídos
      Quando abro o Perfil
      Então vejo 8 em "Quero", 7 em "Em andamento", 1 em "Pausado", 2 em "Abandonado" e 24 em "Concluído"

    # Desde sempre é a soma dos anos, desde o ano em que a conta foi criada (decidido em 14/12/2026).
    Cenário: As páginas lidas e os episódios vistos
      Dado que estamos em 2026
      E que li 2.400 páginas desde que comecei a usar o app, 1.830 delas em 2026
      E que vi 120 episódios, 64 deles em 2026
      Quando abro o Perfil
      Então vejo "2.400 páginas lidas", com "1.830 em 2026", e "120 episódios vistos", com "64 em 2026"

    Cenário: O Perfil de uma conta vazia
      Dado que não tenho nenhum título no backlog
      Quando abro o Perfil
      Então vejo 0 em cada mídia e em cada status, "sem nota" em cada mídia e 0 páginas e episódios
      E nada fala em conquistas, que só aparecem depois da primeira descoberta (ql-06-conquistas.feature)

    Cenário: O leitor de tela ouve o mesmo que se vê
      Dado que tenho 20 filmes no backlog, 15 concluídos, 6 em 2026 e a média das notas 3,8
      Quando o leitor de tela passa pelos filmes no Perfil
      Então ele ouve "Filmes: 20 no backlog, 15 concluídos, 6 em 2026, nota 3,8"

  Regra: o Perfil mostra as conquistas descobertas e, no celular, o Sair

    # Mudou em 16/12/2026, com as conquistas secretas: antes, elas ficavam no fim. Em 21/12/2026, o
    # nível passou para o cartão (docs/features/ql-13-perfil.feature).
    Cenário: A ordem do Perfil
      Dado que já descobri uma conquista
      Quando abro o Perfil
      Então vejo, de cima para baixo, o cartão, com o nível, as conquistas, os números de cada mídia, os de cada status e as páginas e os episódios
      E, no celular, o "Sair" fica no fim
