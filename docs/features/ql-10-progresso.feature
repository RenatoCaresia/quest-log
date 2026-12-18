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
  # Decidido em 08/12/2026, com a versão B do protótipo: a ficha destaca onde parei
  # ("Último visto" e "Próximo"), o botão principal marca o próximo episódio, cada registro
  # pode ser desfeito, e chegar ao fim ou concluir pela ficha pede confirmação.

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

    # Decidido com o Renato em 07/12/2026, no PR #104. Na série, o card mostra o próximo
    # episódio, como o Início (decidido em 09/12/2026, depois da revisão integrada).

    Esquema do Cenário: O progresso no card
      Dado um <midia> em "<status>", <progresso>
      Quando abro o Backlog
      Então o card <resultado>

      Exemplos:
        | midia | status     | progresso                                         | resultado                                   |
        | livro | Lendo      | na página 120 de 352                              | mostra "Página 120 de 352" e a barra em 34% |
        | livro | Lendo      | na página 40, sem o total                         | mostra "Página 40", sem a barra             |
        | série | Assistindo | em T2 E5, com 2 temporadas, de 10 e 8 episódios | mostra "Próximo · T2 E6" e a barra em 83% |
        | série | Assistindo | em T2 E8, com 2 temporadas, de 10 e 8 episódios | mostra "Você viu o último episódio" e a barra em 100% |
        | série | Assistindo | em T2 E5, sem os episódios da fonte               | mostra "Último visto · T2 E5", sem a barra  |
        | livro | Pausado    | na página 120 de 352                              | mostra "Página 120 de 352" e a barra em 34% |
        | livro | Abandonado | na página 120 de 352                              | mostra "Página 120 de 352" e a barra em 34% |
        | livro | Quero      | na página 120 de 352                              | não mostra o progresso                      |
        | livro | Concluído  | na página 352 de 352                              | não mostra o progresso                      |
        | livro | Lendo      | sem nenhuma página registrada                     | não mostra o progresso                      |

    Cenário: O leitor de tela ouve o progresso no card
      Dado um livro em "Lendo", na página 120 de 352
      Quando o leitor de tela chega ao card
      Então ele ouve "Página 120 de 352" junto com o status

    Cenário: O leitor de tela ouve o próximo episódio no card
      Dado uma série em "Assistindo", em T2 E5, com 2 temporadas, de 10 e 8 episódios
      Quando o leitor de tela chega ao card
      Então ele ouve "Próximo: T2 E6" junto com o status

  Regra: o progresso se registra com o item em andamento

    Esquema do Cenário: Onde o progresso aparece e onde ele muda
      Dado um livro em "<status>", que parou na página 120 de 352
      Quando abro a página do livro
      Então <resultado>

      Exemplos:
        | status     | resultado                                         |
        | Lendo      | vejo "Página 120 de 352" e posso mudar a página   |
        | Pausado    | vejo "Página 120 de 352", sem poder mudar         |
        | Abandonado | vejo "Página 120 de 352", sem poder mudar         |
        | Quero      | não vejo o progresso                              |
        | Concluído  | não vejo o progresso                              |

    Cenário: Concluir e desmarcar não mexem no progresso
      Dado um livro concluído, que parou na página 352 de 352
      Quando desmarco a conclusão e confirmo
      Então ele volta para "Lendo", na página 352 de 352

  Regra: a página do livro vai de 1 ao total

    Cenário: Onde parei, perto do título
      Dado um livro em "Lendo", na página 120 de 605
      Quando abro a página do livro
      Então vejo "Página 120 de 605" logo abaixo do título
      E o campo "Em que página você está?" já vem com 120

    Cenário: Registrar a página
      Dado um livro em "Lendo", com 352 páginas e sem progresso
      Quando informo a página 120
      Então vejo "Página 120 de 352" e a barra de progresso em 34%

    Cenário: Ver a confirmação no botão da página
      Dado um livro em "Lendo", na página 120 de 605
      Quando salvo a página 130
      Então o botão creme mostra a estrela verde girando e "Salvando…" enquanto grava
      E só com a confirmação a estrela para e aparece "Salvo" por dois segundos
      E depois o botão volta a "Salvar página" e ainda posso desfazer

    Cenário: Continuar editando enquanto salva
      Dado que a página 130 ainda está sendo salva
      Quando avanço mais 5 páginas e chega a confirmação da 130
      Então o botão oferece "Salvar página 135"

    Cenário: Avançar com os atalhos
      Dado um livro em "Lendo", na página 120 de 605
      Quando toco em "+10", em "+5" e duas vezes no "+"
      Então o campo mostra 137, com "+17 páginas desde a última vez"
      E nada é gravado até eu tocar em "Salvar página 137"

    Cenário: Os atalhos param no começo e no fim
      Dado um livro em "Lendo", na página 590 de 605
      Quando toco em "+20"
      Então o campo mostra 605, e só posso voltar

    Cenário: Digitar por cima
      Dado um livro em "Lendo", na página 120 de 605
      Quando toco no número e digito 137
      Então o campo mostra 137, sem eu apagar o 120

    Esquema do Cenário: Valores-limite da página
      Dado um livro em "Lendo", com 352 páginas
      Quando informo a página <pagina>
      Então <resultado>

      Exemplos:
        | pagina | resultado                                                              |
        | 0      | a página é recusada                                                    |
        | 1      | vejo "Página 1 de 352"                                                 |
        | 351    | vejo "Página 351 de 352"                                               |
        | 352    | a ficha pergunta se terminei                                           |
        | 353    | a página é recusada                                                    |

  Regra: o total de páginas vem da Open Library, e a pessoa pode corrigir

    Cenário: O total vem da fonte
      Dado um livro que, na Open Library, tem 352 páginas
      Quando começo a ler o livro
      Então o total é de 352 páginas

    Cenário: Livro sem o número de páginas na fonte
      Dado um livro em "Lendo", sem o número de páginas na Open Library
      Quando informo a página 40 e o total de 300
      Então vejo "Página 40 de 300"

    Cenário: Livro sem o total
      Dado um livro em "Lendo", sem o número de páginas na Open Library
      Quando informo só a página 40
      Então vejo "Página 40", sem a barra e sem a pergunta se terminei

    Cenário: Corrigir o total, porque a minha edição é outra
      Dado um livro em "Lendo", na página 120 de 352
      Quando corrijo o total para 410
      Então vejo "Página 120 de 410"
      E as páginas lidas no ano não mudam

    Esquema do Cenário: Valores-limite do total
      Dado um livro em "Lendo", na página 120
      Quando corrijo o total para <total>
      Então <resultado>

      Exemplos:
        | total | resultado                                                              |
        | 119   | o total é recusado, porque é menor que a página em que estou           |
        | 120   | a ficha pergunta se terminei                                           |
        | 121   | vejo "Página 120 de 121"                                               |
        | 10000 | vejo "Página 120 de 10.000"                                            |
        | 10001 | o total é recusado                                                     |

  Regra: a ficha da série mostra o último episódio visto e marca o próximo

    # As temporadas e os episódios vêm do TMDB. Os especiais (a temporada 0) ficam de fora.
    # O episódio salvo é o último visto (decidido no PR #104).

    Cenário: Onde parei, em destaque
      Dado uma série em "Assistindo", em T1 E3, com 9 episódios na temporada 1
      Quando abro a página da série
      Então vejo "Último visto" com "T1 E3" e "Próximo: T1 E4"
      E o botão principal é "Marcar T1 E4 como visto"

    Cenário: O primeiro episódio
      Dado uma série em "Assistindo", sem progresso
      Quando abro a página da série
      Então vejo "Nenhum episódio marcado" e o botão "Marcar T1 E1 como visto"

    Cenário: Marcar o próximo episódio
      Dado uma série em "Assistindo", em T2 E5, com 10 episódios na temporada 2
      Quando toco em "Marcar T2 E6 como visto"
      Então o último visto é "T2 E6"
      E vejo o aviso "T2 E6 marcado como visto." com "Desfazer"

    Cenário: Confirmar o episódio no botão
      Dado uma série em "Assistindo", em T1 E3, com 9 episódios na temporada 1
      Quando marco o T1 E4 como visto
      Então o botão creme mostra a estrela rosa girando e "Salvando…" enquanto grava
      E só depois da confirmação mostra "Salvo" por dois segundos
      E volta a oferecer "Marcar T1 E5 como visto" com o Desfazer disponível

    Cenário: Falha ao marcar o episódio
      Dado uma série em "Assistindo", em T1 E3, com 9 episódios na temporada 1
      Quando o servidor recusa a marcação de T1 E4
      Então vejo o erro e o botão volta a oferecer o T1 E4 sem mostrar "Salvo"

    Cenário: O último episódio da temporada leva à próxima
      Dado uma série em "Assistindo", em T2 E10, com 10 episódios na temporada 2 e 3 temporadas
      Quando abro a página da série
      Então o botão principal é "Marcar T3 E1 como visto"

    Cenário: Corrigir o episódio
      Dado uma série em "Assistindo", em T1 E3
      Quando toco em "Corrigir episódio"
      Então vejo as temporadas e os episódios da temporada 1, com o 1, o 2 e o 3 marcados como vistos
      Quando toco no episódio 2
      Então a grade fecha e o último visto é "T1 E2", sem outro botão para salvar
      E vejo "Salvo" quando a gravação termina e posso desfazer

    Cenário: Ver outra temporada não troca a escolha
      Dado uma série em "Assistindo", em T1 E3
      Quando toco em "Corrigir episódio" e na temporada 2
      Então vejo os episódios da temporada 2 e o último visto continua "T1 E3"
      E posso navegar com as setas e cancelar sem gravar

    Cenário: Corrigir para o último episódio da série
      Dado uma série em "Assistindo", com 8 episódios na última temporada
      Quando toco no episódio 8 dessa temporada na grade de correção
      Então o episódio fica salvo e a série continua em "Assistindo"
      E posso confirmar a conclusão sem gravar o episódio outra vez

    Cenário: Corrigir sem os episódios na fonte
      Dado uma série em "Assistindo", sem os episódios no TMDB
      Quando toco em "Corrigir episódio"
      Então digito a temporada e o episódio

    Esquema do Cenário: Valores-limite do episódio
      Dado uma série em "Assistindo", com 2 temporadas, de 10 e 8 episódios
      Quando corrijo para a temporada <temporada>, episódio <episodio>
      Então <resultado>

      Exemplos:
        | temporada | episodio | resultado                    |
        | 0         | 1        | o episódio é recusado        |
        | 1         | 0        | o episódio é recusado        |
        | 1         | 1        | o último visto é "T1 E1"     |
        | 1         | 10       | o último visto é "T1 E10"    |
        | 1         | 11       | o episódio é recusado        |
        | 2         | 7        | o último visto é "T2 E7"     |
        | 2         | 8        | a ficha pergunta se terminei |
        | 3         | 1        | o episódio é recusado        |

    Cenário: A barra da série conta os episódios
      Dado uma série com 2 temporadas, de 10 e 8 episódios
      Quando estou em T2 E5
      Então a barra de progresso está em 83%, e vejo "15 de 18 episódios"

  Regra: cada registro pode ser desfeito

    Cenário: Desfazer o episódio marcado
      Dado uma série em "Assistindo", em T1 E3
      Quando toco em "Marcar T1 E4 como visto" e depois em "Desfazer"
      Então o último visto volta a ser "T1 E3"
      E os episódios vistos no ano voltam ao que eram

    Cenário: Desfazer a página salva
      Dado um livro em "Lendo", na página 120 de 605
      Quando salvo a página 150 e depois toco em "Desfazer"
      Então vejo "Página 120 de 605"

  Regra: chegar ao fim pergunta se terminei, e quem decide sou eu

    Cenário: A pergunta no último episódio
      Dado uma série em "Assistindo", em T2 E7, com 2 temporadas, de 10 e 8 episódios
      Quando toco em "Marcar T2 E8 como visto"
      Então a ficha pergunta "T2 E8 é o último episódio. Terminou?"
      E oferece "Confirmar +1.500 XP" e "Só marcar o episódio"

    Cenário: Concluir na pergunta
      Dado que a ficha pergunta se terminei a série
      Quando toco em "Confirmar +1.500 XP"
      Então a série fica concluída, no último episódio
      E ganho 1.500 XP, como em docs/features/ql-05-xp-e-niveis.feature

    Cenário: Só marcar o episódio
      Dado que a ficha pergunta se terminei a série
      Quando toco em "Só marcar o episódio"
      Então o último visto é "T2 E8"
      E a série continua em "Assistindo"

    Cenário: A pergunta na última página
      Dado um livro em "Lendo", na página 340 de 352
      Quando salvo a página 352
      Então a ficha pergunta "Página 352 é a última. Terminou?"
      E oferece "Confirmar +1.500 XP" e "Só salvar a página"

  Regra: concluir pela ficha pede confirmação

    Esquema do Cenário: Concluir antes do fim
      Dado um <midia> em "<status>"
      Quando toco em "<acao>"
      Então a ficha pergunta "Concluir <titulo>?" e mostra o XP que vou ganhar
      E o item só fica concluído se eu confirmar

      Exemplos:
        | midia | status     | acao           | titulo        |
        | série | Assistindo | Concluir série | Ruptura       |
        | livro | Lendo      | Concluir livro | Duna          |
        | jogo  | Jogando    | Concluir jogo  | Hollow Knight |
        | filme | Assistindo | Concluir filme | Duna: Parte 2 |

  Regra: o progresso não dá XP

    Cenário: Registrar páginas e episódios
      Dado que tenho 1.000 XP
      Quando salvo a página 120 de um livro e marco o próximo episódio de uma série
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
