# language: pt
Funcionalidade: Acompanhar o progresso dentro do item
  Como quem lê livros e assiste a séries
  Quero registrar em que página e em que episódio estou
  Para retomar de onde parei e ver quanto já li e assisti no ano

  # Decidido com o Renato em 02/12/2026: só livros (página) e séries (temporada e episódio)
  # têm progresso; o progresso não dá XP; chegar ao fim só sugere concluir.
  # Decidido em 07/12/2026: o progresso se corrige livremente, para frente e para trás; o
  # primeiro registro conta inteiro no ano; só se registra com o item em andamento; o total
  # de páginas vem da Open Library, e a pessoa pode corrigir.
  # A QL-10 grava e soma as páginas lidas e os episódios vistos de cada ano. O resumo do
  # Início, que mostra esses totais, chega com a QL-08.

  Contexto:
    Dado que estou logado

  Regra: só livros e séries têm progresso

    Esquema do Cenário: Mídias com e sem progresso
      Dado um <midia> em "Em andamento"
      Quando abro a página do item
      Então <resultado>

      Exemplos:
        | midia | resultado                                       |
        | livro | vejo onde estou, em páginas                     |
        | série | vejo onde estou, em temporada e episódio        |
        | filme | não há progresso, só o status                   |
        | jogo  | não há progresso, só o status                   |

  Regra: o card da lista do Backlog mostra o progresso, como a página do item

    # Decidido com o Renato em 07/12/2026, no PR #104.

    Esquema do Cenário: O progresso no card
      Dado um <midia> em "<status>", <progresso>
      Quando abro o Backlog
      Então o card <resultado>

      Exemplos:
        | midia | status     | progresso                                         | resultado                                   |
        | livro | Lendo      | na página 120 de 352                              | mostra "página 120 de 352" e a barra em 34% |
        | livro | Lendo      | na página 40, sem o total                         | mostra "página 40", sem a barra             |
        | série | Assistindo | em T2 · E5, com 2 temporadas, de 10 e 8 episódios | mostra "T2 · E5" e a barra em 83%           |
        | livro | Pausado    | na página 120 de 352                              | mostra "página 120 de 352" e a barra em 34% |
        | livro | Abandonado | na página 120 de 352                              | mostra "página 120 de 352" e a barra em 34% |
        | livro | Quero      | na página 120 de 352                              | não mostra o progresso                      |
        | livro | Concluído  | na página 352 de 352                              | não mostra o progresso                      |
        | livro | Lendo      | sem nenhuma página registrada                     | não mostra o progresso                      |

    Cenário: O leitor de tela ouve o progresso no card
      Dado um livro em "Lendo", na página 120 de 352
      Quando o leitor de tela chega ao card
      Então ele ouve "página 120 de 352" junto com o status

  Regra: o progresso se registra com o item em andamento

    Esquema do Cenário: Onde o progresso aparece e onde ele muda
      Dado um livro em "<status>", que parou na página 120 de 352
      Quando abro a página do livro
      Então <resultado>

      Exemplos:
        | status     | resultado                                         |
        | Lendo      | vejo "página 120 de 352" e posso mudar a página   |
        | Pausado    | vejo "página 120 de 352", sem poder mudar         |
        | Abandonado | vejo "página 120 de 352", sem poder mudar         |
        | Quero      | não vejo o progresso                              |
        | Concluído  | não vejo o progresso                              |

    Cenário: Concluir e desmarcar não mexem no progresso
      Dado um livro concluído, que parou na página 352 de 352
      Quando desmarco a conclusão e confirmo
      Então ele volta para "Lendo", na página 352 de 352

  Regra: a página do livro vai de 1 ao total

    Cenário: Registrar a página
      Dado um livro em "Lendo", com 352 páginas e sem progresso
      Quando informo a página 120
      Então vejo "página 120 de 352" e a barra de progresso em 34%

    Esquema do Cenário: Valores-limite da página
      Dado um livro em "Lendo", com 352 páginas
      Quando informo a página <pagina>
      Então <resultado>

      Exemplos:
        | pagina | resultado                                                              |
        | 0      | a página é recusada                                                    |
        | 1      | vejo "página 1 de 352"                                                 |
        | 351    | vejo "página 351 de 352"                                               |
        | 352    | vejo "página 352 de 352" e a sugestão "Terminou? Marcar como concluído" |
        | 353    | a página é recusada                                                    |

  Regra: o total de páginas vem da Open Library, e a pessoa pode corrigir

    Cenário: O total vem da fonte
      Dado um livro que, na Open Library, tem 352 páginas
      Quando começo a ler o livro
      Então o total é de 352 páginas

    Cenário: Livro sem o número de páginas na fonte
      Dado um livro em "Lendo", sem o número de páginas na Open Library
      Quando informo a página 40 e o total de 300
      Então vejo "página 40 de 300"

    Cenário: Livro sem o total
      Dado um livro em "Lendo", sem o número de páginas na Open Library
      Quando informo só a página 40
      Então vejo "página 40", sem a barra e sem a sugestão de concluir

    Cenário: Corrigir o total, porque a minha edição é outra
      Dado um livro em "Lendo", na página 120 de 352
      Quando corrijo o total para 410
      Então vejo "página 120 de 410"
      E as páginas lidas no ano não mudam

    Esquema do Cenário: Valores-limite do total
      Dado um livro em "Lendo", na página 120
      Quando corrijo o total para <total>
      Então <resultado>

      Exemplos:
        | total | resultado                                                              |
        | 119   | o total é recusado, porque é menor que a página em que estou           |
        | 120   | vejo "página 120 de 120" e a sugestão "Terminou? Marcar como concluído" |
        | 121   | vejo "página 120 de 121"                                               |
        | 10000 | vejo "página 120 de 10.000"                                            |
        | 10001 | o total é recusado                                                     |

  Regra: a série avança episódio a episódio, temporada a temporada

    # As temporadas e os episódios vêm do TMDB. Os especiais (a temporada 0) ficam de fora.

    Cenário: O primeiro episódio
      Dado uma série em "Assistindo", sem progresso
      Quando marco mais um episódio
      Então vejo "T1 · E1"

    Cenário: Mais um episódio
      Dado uma série em "Assistindo", em T2 · E5, com 10 episódios na temporada 2
      Quando marco mais um episódio
      Então vejo "T2 · E6"

    Cenário: O último episódio da temporada leva à próxima
      Dado uma série em "Assistindo", em T2 · E10, com 10 episódios na temporada 2 e 3 temporadas
      Quando marco mais um episódio
      Então vejo "T3 · E1"

    Cenário: Escolher a temporada e o episódio
      Dado uma série em "Assistindo", sem progresso
      Quando escolho a temporada 3, episódio 4
      Então vejo "T3 · E4"

    Esquema do Cenário: Valores-limite do episódio
      Dado uma série em "Assistindo", com 2 temporadas, de 10 e 8 episódios
      Quando escolho a temporada <temporada>, episódio <episodio>
      Então <resultado>

      Exemplos:
        | temporada | episodio | resultado                                                    |
        | 0         | 1        | o episódio é recusado                                        |
        | 1         | 0        | o episódio é recusado                                        |
        | 1         | 1        | vejo "T1 · E1"                                               |
        | 1         | 10       | vejo "T1 · E10"                                              |
        | 1         | 11       | o episódio é recusado                                        |
        | 2         | 7        | vejo "T2 · E7"                                               |
        | 2         | 8        | vejo "T2 · E8" e a sugestão "Terminou? Marcar como concluído" |
        | 3         | 1        | o episódio é recusado                                        |

    Cenário: A barra da série conta os episódios
      Dado uma série com 2 temporadas, de 10 e 8 episódios
      Quando estou em T2 · E5
      Então a barra de progresso está em 83%, porque vi 15 de 18 episódios

  Regra: chegar ao fim só sugere concluir

    Cenário: A sugestão de concluir
      Dado um livro em "Lendo", na página 340 de 352
      Quando informo a página 352
      Então vejo a sugestão "Terminou? Marcar como concluído"
      E o livro continua em "Lendo"

    Cenário: Aceitar a sugestão
      Dado que vejo a sugestão "Terminou? Marcar como concluído" num livro
      Quando toco em "Marcar como concluído"
      Então o livro fica concluído
      E ganho 1.500 XP, como em docs/features/ql-05-xp-e-niveis.feature

  Regra: o progresso não dá XP

    Cenário: Registrar páginas e episódios
      Dado que tenho 1.000 XP
      Quando informo a página 120 de um livro e marco mais um episódio de uma série
      Então continuo com 1.000 XP

  Regra: as páginas lidas e os episódios vistos no ano somam o que avancei naquele ano

    # Cada registro guarda quanto o progresso avançou (ou voltou) e quando. O ano é o do fuso
    # de quem usa, como no filtro "Concluídos em".

    Cenário: O primeiro registro conta inteiro
      Dado um livro em "Lendo", sem progresso
      Quando informo a página 120
      Então tenho 120 páginas lidas neste ano

    Cenário: Avançar soma a diferença
      Dado um livro na página 120, com 120 páginas lidas neste ano
      Quando informo a página 200
      Então tenho 200 páginas lidas neste ano

    Cenário: Voltar desconta
      Dado um livro na página 200, com 200 páginas lidas neste ano
      Quando corrijo para a página 150
      Então tenho 150 páginas lidas neste ano

    Cenário: O que li no ano passado fica no ano passado
      Dado que li um livro até a página 100 em dezembro de 2026
      Quando, em janeiro de 2027, leio até a página 180
      Então 2026 tem 100 páginas lidas, e 2027 tem 80

    Cenário: Voltar mais do que li no ano não deixa o ano negativo
      Dado que li um livro até a página 100 em 2026 e até a 120 em 2027
      Quando, em 2027, corrijo para a página 90
      Então 2027 tem 0 páginas lidas, e 2026 continua com 100

    # Decidido em 07/12/2026, no PR #103: o zero vale para cada item, dentro de cada ano.
    Cenário: Tirar um livro do ano passado não desconta as páginas de outro
      Dado que li um livro até a página 120 em 2026
      E que, em 2027, li 50 páginas de outro livro
      Quando, em 2027, tiro o primeiro livro do backlog
      Então 2027 tem 50 páginas lidas, e 2026 continua com 120

    Cenário: Episódios vistos
      Dado uma série com 2 temporadas, de 10 e 8 episódios, sem progresso
      Quando escolho a temporada 2, episódio 5
      Então tenho 15 episódios vistos neste ano

    Cenário: Tirar o item do backlog
      Dado um livro na página 120, com 120 páginas lidas neste ano
      Quando o livro sai do meu backlog
      Então as 120 páginas saem das páginas lidas do ano

  Regra: o banco garante o progresso, e não só a tela

    Cenário: Progresso fora das regras é recusado
      Quando tento gravar, por fora da tela, uma página maior que o total, o progresso de um filme ou o de um livro em "Quero"
      Então a gravação é recusada

    Cenário: Cada um vê só o próprio progresso
      Dado que a Ana leu 120 páginas este ano
      Quando o Bruno consulta as páginas lidas
      Então ele não vê as da Ana

    Cenário: O progresso e o registro do ano são gravados juntos
      Dado um livro na página 120
      Quando a página 200 falha ao ser gravada
      Então o livro continua na página 120
      E as páginas lidas no ano não mudam
