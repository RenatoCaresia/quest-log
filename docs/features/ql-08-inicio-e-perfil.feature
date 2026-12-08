# language: pt
Funcionalidade: Início e Perfil
  Como quem guarda filmes, séries, jogos e livros
  Quero abrir o app e ver o que estou vendo, lendo e jogando agora
  Para lembrar onde parei e registrar o próximo avanço

  # Decidido com o Renato em 08/12/2026, depois do protótipo A e B
  # (https://claude.ai/artifact/3LCGosVJfg9p2yDhV3WTWE): vale a versão B. O card abre a
  # ficha, o título e o ponto de retomada vêm em destaque, e o Início não tem mais o atalho
  # para concluir. Esta primeira fatia da QL-08 entra antes da QL-11. As quests, as metas, o
  # resumo do ano e o Perfil ganham cenários quando a QL-08 voltar, na Sprint 5.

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
