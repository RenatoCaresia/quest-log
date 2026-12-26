# language: pt
Funcionalidade: Gerenciar o backlog
  Como usuário do Quest Log
  Quero mudar o status dos meus itens, dar nota, marcar favoritos e filtrar a lista
  Para acompanhar o que estou vendo, lendo e jogando

  # Decidido com o Renato em 06/12/2026: desmarcar a conclusão apaga a nota; depois da
  # primeira nota dá para trocar, mas não tirar; o card tem o coração e abre a página do
  # item, onde ficam o status e a nota; o filtro de ano usa a conclusão atual.
  # O XP de concluir e de dar nota chega com a QL-05.

  Regra: cada item tem a sua página, e só o dono vê

    Cenário: Abrir a página do item pelo Backlog
      Dado que tenho "Duna" (livro) no backlog
      Quando toco no card dele
      Então vejo a página do item, com a capa, o título, a mídia, o status e o coração

    Cenário: A página do item de outra pessoa não abre
      Dado o endereço de um item do backlog de outra pessoa
      Quando abro esse endereço
      Então vejo "Item não encontrado"

  Regra: o status só muda pelas transições da tabela das regras do jogo

    Esquema do Cenário: Mudar o status na página do item
      Dado um item com o status <de>
      Quando abro a página do item
      Então <para> <aparece> entre as opções de status, sem eu abrir nenhuma lista
      E o status de agora aparece destacado na mesma fileira, com a marca de escolhido

      Exemplos: Permitidas (15)
        | de           | para         | aparece                            |
        | Quero        | Em andamento | aparece                            |
        | Quero        | Concluído    | aparece                            |
        | Quero        | Abandonado   | aparece                            |
        | Em andamento | Quero        | aparece                            |
        | Em andamento | Pausado      | aparece                            |
        | Em andamento | Concluído    | aparece                            |
        | Em andamento | Abandonado   | aparece                            |
        | Pausado      | Quero        | aparece                            |
        | Pausado      | Em andamento | aparece                            |
        | Pausado      | Concluído    | aparece                            |
        | Pausado      | Abandonado   | aparece                            |
        | Concluído    | Em andamento | aparece como "Desmarcar conclusão" |
        | Abandonado   | Quero        | aparece                            |
        | Abandonado   | Em andamento | aparece                            |
        | Abandonado   | Concluído    | aparece                            |

      Exemplos: Proibidas (5)
        | de         | para       | aparece     |
        | Quero      | Pausado    | não aparece |
        | Concluído  | Quero      | não aparece |
        | Concluído  | Pausado    | não aparece |
        | Concluído  | Abandonado | não aparece |
        | Abandonado | Pausado    | não aparece |

    # Documento de ajustes de UX, 17/12/2026, itens 2 e 3.
    Cenário: A escolha responde na hora
      Dado um livro em "Quero"
      Quando toco em "Lendo"
      Então "Lendo" fica destacado na hora, e a linha do status mostra "Lendo · salvando…"
      E quando o banco grava, a linha mostra "Lendo · desde" e a data

    Cenário: O banco não grava a escolha
      Dado um livro em "Quero"
      Quando toco em "Lendo" e o banco não responde
      Então vejo "Não deu para mudar o status agora. Tente de novo."
      E a linha e a fileira voltam para "Quero"

    Cenário: O banco recusa uma transição proibida, mesmo fora da tela
      Dado um item "Quero"
      Quando alguém tenta gravar "Pausado" direto no banco
      Então a mudança é recusada e o item continua "Quero"

    Esquema do Cenário: Em andamento aparece com o nome da mídia
      Dado um <midia> em andamento desde 12 de novembro
      Quando vejo o card
      Então o status aparece como "<nome> · desde 12 de novembro"

      Exemplos:
        | midia | nome       |
        | livro | Lendo      |
        | filme | Assistindo |
        | série | Assistindo |
        | jogo  | Jogando    |

    Cenário: Pausar um jogo longo
      Dado um jogo em andamento
      Quando marco como Pausado
      Então ele sai de "Em andamento" e aparece em "Pausado", e não em "Abandonado"

    # Desde a QL-05, desmarcar pede confirmação, com o XP que sai
    # (docs/features/ql-05-xp-e-niveis.feature).
    Cenário: Desmarcar a conclusão
      Dado um item concluído com nota 4 estrelas e meia
      Quando escolho "Desmarcar conclusão" e confirmo
      Então ele volta para Em andamento
      E fica sem nota

  # Aprovado pelo Renato em 17/12/2026: item 4 do documento de ajustes de UX. A
  # recomendação (a data é da pessoa, e os prêmios contam pelo dia do registro) foi aceita no mesmo dia.
  # Nos exemplos, hoje é 17 de dezembro de 2026, no fuso da conta.
  Regra: a data do status é da pessoa, e já vem com a de hoje

    Cenário: Mudar o status continua com um toque só
      Dado um livro em "Lendo"
      Quando marco como lido e confirmo
      Então a linha mostra "Concluído · em 17 de dezembro", com "Mudar data" ao lado

    Cenário: Corrigir a data
      Dado que concluí "Duna" hoje, mas terminei de ler em 3 de março de 2024
      Quando escolho "Mudar data" e marco 3 de março de 2024
      Então a linha mostra na hora "Concluído · em 3 de março de 2024"
      E o card do Backlog mostra a mesma data

    Esquema do Cenário: Quais datas valem
      Dado um livro concluído hoje
      Quando marco <data>
      Então <resultado>

      Exemplos:
        | data                      | resultado                             |
        | 31 de dezembro de 1899    | o calendário não deixa escolher       |
        | 1º de janeiro de 1900     | a data muda                           |
        | 16 de dezembro de 2026    | a data muda                           |
        | 17 de dezembro de 2026    | a data muda                           |
        | 18 de dezembro de 2026    | o calendário não deixa escolher       |

    Esquema do Cenário: Em quais status a data é da pessoa
      Dado um item em <status>
      Quando abro a página dele
      Então "Mudar data" <aparece>

      Exemplos:
        | status       | aparece     |
        | Quero        | não aparece |
        | Em andamento | aparece     |
        | Pausado      | aparece     |
        | Concluído    | aparece     |
        | Abandonado   | aparece     |

    Esquema do Cenário: O que segue a data da pessoa e o que segue o dia do registro
      Dado um livro que registrei como concluído hoje, com a data de 28 de dezembro de 2025
      Quando vejo <o que>
      Então vale <qual dia>

      Exemplos:
        | o que                                          | qual dia                  |
        | a página do item e o card                      | 28 de dezembro de 2025    |
        | o filtro "Concluídos em"                       | 2025                      |
        | a trajetória do Perfil                         | dezembro de 2025          |
        | o XP                                           | o do registro             |
        | as side quests                                 | o do registro             |
        | a meta do ano                                  | 2026, o ano do registro   |
        | as conquistas                                  | o do registro             |
        | a ordem do Início                              | o do registro             |

    Cenário: Trocar a data não dá nem tira nada
      Dado uma quest completada com um livro concluído hoje
      Quando mudo a data dele para o ano passado
      Então o XP, a quest, a meta e as conquistas ficam como estavam

    Cenário: Mudar de status começa uma data nova
      Dado um jogo em "Jogando" desde 1º de novembro, data que eu corrigi
      Quando escolho "Pausado"
      Então a linha mostra "Pausado · desde 17 de dezembro"

    Cenário: O banco não grava a data
      Quando escolho uma data e o banco não responde
      Então vejo "Não deu para mudar a data agora. Tente de novo."
      E a linha volta para a data de antes

    Cenário: O banco recusa uma data no futuro, mesmo fora da tela
      Quando alguém tenta gravar a data de amanhã direto no banco
      Então a mudança é recusada

  # Decidido em 15/12/2026, na comparação do card, antes e depois (docs/backlog/QL-04.md).
  Regra: o card diz primeiro o que importa agora, na mesma ordem em todas as telas

    Esquema do Cenário: A ordem do card
      Dado <item>
      Quando vejo o card
      Então leio, de cima para baixo, "<status>" com o coração, o título, <o que importa> e "<data>"

      Exemplos:
        | item                                          | status    | o que importa                 | data                        |
        | um livro em andamento na página 120 de 605    | Lendo     | "Página 120 de 605" e a barra | Livro · desde 7 de dezembro |
        | um livro concluído com nota 4 estrelas e meia | Concluído | as estrelas e "4,5"           | Livro · em 15 de dezembro   |
        | um jogo que quero jogar                       | Quero     | mais nada                     | Jogo · desde 3 de dezembro  |

    Cenário: No computador
      Dado que um card tem o título de uma linha e o vizinho, de duas
      Quando vejo a grade
      Então os status ficam alinhados, o coração fica fora da capa, e a data vem sem o nome da mídia

  Regra: a nota vai de meia a 5 estrelas, de meia em meia, só em itens concluídos

    # Guardada de 1 a 10: cada ponto é meia estrela.
    Esquema do Cenário: Valores-limite da nota
      Dado um item concluído
      Quando a nota <nota> é gravada
      Então <resultado>

      Exemplos:
        | nota | resultado                       |
        | 0    | é recusada                      |
        | 1    | o card mostra meia estrela      |
        | 2    | o card mostra 1 estrela         |
        | 9    | o card mostra 4 estrelas e meia |
        | 10   | o card mostra 5 estrelas        |
        | 11   | é recusada                      |

    Cenário: Item que não está concluído não tem nota
      Dado um item em andamento
      Quando abro a página dele
      Então não aparecem as estrelas para dar nota

    Cenário: Trocar a nota, sem voltar a "sem nota"
      Dado um item concluído com nota 3 estrelas
      Quando escolho 4 estrelas
      Então a nota fica 4 estrelas
      E não existe opção para tirar a nota

  Regra: o coração marca e desmarca favoritos, em qualquer status

    Cenário: Favoritar e desfavoritar pelo card
      Dado um item que não é favorito
      Quando toco no coração do card
      Então ele entra nos meus favoritos
      E quando toco de novo, ele sai

  Regra: o Backlog abre em "Na lista" e os concluídos ficam em "Minha estante"

    Cenário: Abrir o Backlog pela barra no computador e no celular
      Dado que deixei Duna para depois, estou lendo O Hobbit e concluí Matrix
      Quando abro o Backlog
      Então vejo só Duna em "Na lista"
      E posso ir para "Em andamento", "Pausado", "Abandonado" e "Minha estante"

    Cenário: A lista vazia não mistura os outros status
      Dado que só tenho itens concluídos
      Quando abro o Backlog
      Então vejo que "Na lista" está vazia e posso abrir "Minha estante"

    Cenário: Uma prateleira contínua por mídia com conclusões
      Dado que concluí 120 filmes e dois jogos
      Quando abro "Minha estante"
      Então vejo uma prateleira de filmes e outra de jogos
      E posso arrastar os filmes até o último sem mover os jogos
      E posso afastar para ver a coleção inteira ou ampliar uma lombada e abrir a ficha

    # Escolhido pelo Renato na revisão total, em 25/12/2026.
    Cenário: Poucos títulos, no celular
      Dado que todas as prateleiras cabem na tela com o dobro do tamanho
      Quando abro "Minha estante" no celular
      Então ela já abre em 2×, com os títulos das lombadas legíveis e nenhuma obra aberta
      E com mais títulos do que cabem, ela abre em 1×
      E o "−" e o "+" passam por Mapa, 1× e 2×

    Cenário: O ano fica na estante
      Dado que filtrei "Minha estante" por ano
      Quando volto a "Na lista"
      Então o ano sai e vejo os itens que ainda quero começar

  Regra: os filtros de mídia, status, favoritos e ano se combinam

    Cenário: Filtrar por mídia e status
      Dado um backlog com livros e jogos em vários status
      Quando escolho "Livros" e "Minha estante"
      Então vejo só os livros concluídos

    Cenário: Só favoritos
      Quando ligo o filtro de favoritos
      Então vejo só os itens com o coração marcado

    Esquema do Cenário: Ano de conclusão, no fuso de quem usa
      Dado um item concluído em <quando>
      Quando escolho "Concluídos em <ano>"
      Então o item <aparece>

      Exemplos:
        | quando              | ano  | aparece     |
        | 31/12/2026 às 23:59 | 2026 | aparece     |
        | 01/01/2027 às 00:00 | 2026 | não aparece |
        | 01/01/2027 às 00:00 | 2027 | aparece     |

    Cenário: O ano é o da conclusão atual
      Dado um item concluído em 2026, desmarcado e concluído de novo em 2027
      Quando escolho "Concluídos em 2026"
      Então ele não aparece

    Cenário: Nenhum item com esses filtros
      Quando a combinação de filtros não tem nenhum item
      Então vejo "Nada por aqui com esses filtros." e o botão "Limpar filtros"
      E ao tocar nele, vejo todos os itens da seção, com o foco em "Tudo"

    Cenário: O filtro ligado não se confunde com a mídia que tem itens
      Quando escolho "Livros"
      Então "Livros" ganha a borda, o fundo e o traço de baixo na cor dos livros
      E as outras mídias com itens ficam com a borda neutra
      E as mídias sem nenhum item ficam apagadas e não respondem ao toque

    Cenário: "Tudo" tira só o filtro de mídia
      Dado os filtros "Livros" e "Minha estante" ligados
      Quando escolho "Tudo"
      Então vejo os concluídos de todas as mídias

    Cenário: O ano pelo teclado, no computador
      Quando abro "Concluídos em" e ando com as setas
      Então o Enter escolhe o ano, o Esc fecha sem escolher, e o foco volta ao botão

  # Decidido em 15/12/2026, na rodada de acabamento do Backlog.
  Regra: a volta da ficha devolve o ponto da lista

    Esquema do Cenário: A mesma altura e o foco no card
      Dado que rolei a lista e abri a ficha do Matrix
      Quando volto pelo <caminho>
      Então o card do Matrix está na mesma altura da tela, com o foco

      Exemplos:
        | caminho             |
        | "← Backlog"         |
        | voltar do navegador |

    Cenário: A obra saiu do filtro
      Dado que abri o Matrix pelo filtro "Em andamento" e mudei o status para "Pausado"
      Quando volto ao Backlog
      Então vejo o aviso "Matrix foi para Pausados", com "Ver nos pausados", à vista mesmo com a lista rolada
      E o card que ficou no lugar dele está com o foco

    Cenário: Começar uma obra que estava na lista
      Dado que abri o Matrix por "Na lista" e comecei a assistir
      Quando volto ao Backlog
      Então vejo "Matrix foi para Em andamento" com "Ver em andamento"
      E Matrix sai de "Na lista"

    Cenário: Chegar por outro caminho
      Quando abro o Backlog pela barra do app
      Então a lista começa do alto
