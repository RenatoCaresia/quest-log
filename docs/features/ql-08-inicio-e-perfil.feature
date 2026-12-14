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
  # ativas, cada uma com a barra, e a faixa de resumo do wireframe, que leva ao Perfil; no
  # Perfil, os números desde sempre com os do ano ao lado, e a média das notas por mídia. As
  # páginas lidas e os episódios vistos seguem docs/regras-do-jogo.md (QL-10), e o que conta
  # para o ano é o ano da primeira conclusão, como nas metas (QL-07).

  Contexto:
    Dado que estou logado

  Regra: o Início mostra até 4 títulos em andamento, do começado há mais tempo

    Cenário: Os títulos em andamento
      Dado que tenho no backlog:
        | titulo        | status     | desde          |
        | Hollow Knight | Jogando    | 3 de outubro   |
        | Ruptura       | Assistindo | 12 de novembro |
        | Duna          | Lendo      | 20 de novembro |
        | Torto Arado   | Lendo      | 1 de dezembro  |
        | Matrix        | Quero      | 5 de dezembro  |
      Quando abro o Início
      Então vejo, em "Continue de onde parou", Hollow Knight, Ruptura, Duna e Torto Arado, nesta ordem
      E não vejo Matrix

    # "desde" é quando o item entrou no status (status_desde). Pausar e voltar recomeça a data.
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
      Então ele não aparece em "Continue de onde parou"

      Exemplos:
        | status     |
        | Quero      |
        | Pausado    |
        | Abandonado |
        | Concluído  |

  Regra: o card mostra onde parei, em destaque, e a data em letra menor

    Esquema do Cenário: O que o card mostra
      Dado um <midia> em andamento, <progresso>
      Quando abro o Início
      Então o card mostra o título, <onde> e "<status>"

      Exemplos:
        | midia | progresso                                  | onde                                                       | status                            |
        | série | em T1 E3, com 2 temporadas, de 9 e 10      | "Último visto · T1 E3", "Próximo · T1 E4" e a barra em 15% | Assistindo · desde 12 de novembro |
        | série | sem nenhum episódio marcado                | "Nenhum episódio marcado" e "Próximo · T1 E1"              | Assistindo · desde 12 de novembro |
        | série | em T2 E10, o último                        | "Último visto · T2 E10" e "Você viu o último episódio"     | Assistindo · desde 12 de novembro |
        | livro | na página 120 de 605                       | "Página 120 de 605" e a barra em 19%                       | Lendo · desde 20 de novembro      |
        | livro | na página 40, sem o total                  | "Página 40", sem a barra                                   | Lendo · desde 20 de novembro      |
        | livro | sem nenhuma página registrada              | "Nenhuma página registrada"                                | Lendo · desde 20 de novembro      |
        | jogo  | sem progresso, porque jogo não tem         | nada além do título                                        | Jogando · desde 3 de outubro      |
        | filme | sem progresso, porque filme não tem        | nada além do título                                        | Assistindo · desde 5 de dezembro  |

    Cenário: O leitor de tela ouve o mesmo que se vê
      Dado uma série em andamento, em T1 E3
      Quando o leitor de tela chega ao card
      Então ele ouve o título, "Último visto: T1 E3", "Próximo: T1 E4" e o status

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
      Então o card de Ruptura mostra "Último visto · T1 E3"

    Cenário: Concluir pela ficha tira o título do Início
      Dado a série Ruptura em andamento
      Quando abro a ficha pelo Início, toco em "Concluir série" e confirmo
      E volto para o Início
      Então Ruptura não aparece em "Continue de onde parou"
      E a barra de XP mostra os 1.500 XP a mais

    Cenário: O Início não conclui direto
      Quando abro o Início
      Então nenhum card tem o botão de concluir: concluir é só pela ficha, com confirmação

  Regra: o Início mostra o meu nível e a barra até o próximo

    Cenário: O nível no Início
      Dado que tenho 71.500 XP
      Quando abro o Início
      Então vejo o nível 12, "Veterano", 71.500 XP e "5.500 / 12.000 XP até o nível 13"

  Regra: sem nada em andamento, o Início diz o que fazer

    Cenário: Conta vazia
      Dado que não tenho nenhum título no backlog
      E que pulei o primeiro acesso
      Quando abro o Início
      Então vejo "Sua estante está vazia" e o botão "Buscar meu primeiro título"
      E o botão abre a Busca

    Cenário: Estante sem nada em andamento
      Dado que tenho títulos no backlog, mas nenhum em andamento
      Quando abro o Início
      Então vejo "Nada em andamento" e o botão "Escolher algo da minha estante"
      E o botão abre o Backlog filtrado por "Quero"

  Regra: o Início mostra as quests e as metas ativas, cada uma com a barra

    Cenário: As quests e as metas no Início
      Dado que tenho as quests ativas "Concluir 3 jogos em 30 dias", com 1 / 3, e "Assistir 2 filmes em 7 dias", com 0 / 2
      E que tenho a meta "Ler 24 livros" de 2026, com 5 / 24
      Quando abro o Início
      Então vejo, em "Quests", as duas quests e a meta, cada uma com a barra
      E as quests vêm do prazo mais perto para o mais longe, como na tela de Quests, e a meta vem depois delas
      E cada quest mostra o prazo, como "Termina hoje, às 23:59" no último dia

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
      Então vejo, em "Quests", "Nenhuma quest ativa" e o botão "Criar uma quest"
      E o botão abre a tela de Quests

    Cenário: O leitor de tela ouve o mesmo que na tela de Quests
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 1 / 3
      Quando o leitor de tela passa pela quest no Início
      Então ele ouve "Concluir 3 jogos em 30 dias, ativa, 1 de 3, até 8 de janeiro de 2027, recompensa de 3.000 XP"

  Regra: no fim do Início, uma faixa de resumo leva ao Perfil

    Cenário: A faixa de resumo
      Dado que estamos em 2026
      E que tenho 42 títulos no backlog, 12 deles concluídos pela primeira vez em 2026
      E que li 1.830 páginas e vi 64 episódios em 2026
      Quando abro o Início
      Então vejo, no fim, "42 no backlog", "12 concluídos em 2026", "1.830 páginas lidas" e "64 episódios vistos"
      E tocar na faixa abre o Perfil

    Cenário: A faixa com a conta vazia
      Dado que não tenho nenhum título no backlog
      Quando abro o Início
      Então a faixa mostra "0 no backlog", "0 concluídos em 2026", "0 páginas lidas" e "0 episódios vistos"

  Regra: o Perfil mostra o meu nível e a barra até o próximo

    Cenário: O nível no Perfil
      Dado que tenho 71.500 XP
      Quando abro o Perfil
      Então vejo, no alto, o nível 12, "Veterano", 71.500 XP e "5.500 / 12.000 XP até o nível 13"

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
      E vejo as dez conquistas, todas bloqueadas

    Cenário: O leitor de tela ouve o mesmo que se vê
      Dado que tenho 20 filmes no backlog, 15 concluídos, 6 em 2026 e a média das notas 3,8
      Quando o leitor de tela passa pelos filmes no Perfil
      Então ele ouve "Filmes: 20 no backlog, 15 concluídos, 6 em 2026, nota 3,8"

  Regra: o Perfil continua com as conquistas e, no celular, com o Sair

    Cenário: A ordem do Perfil
      Quando abro o Perfil
      Então vejo, de cima para baixo, o nível, os números de cada mídia, os de cada status, as páginas e os episódios, e as conquistas
      E, no celular, o "Sair" fica no fim
