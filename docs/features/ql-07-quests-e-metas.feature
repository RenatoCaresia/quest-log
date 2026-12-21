# language: pt
# Critérios da QL-07, escritos com o Renato em 10/12/2026. As regras estão em
# docs/regras-do-jogo.md (Side quests e Metas anuais); o XP é da QL-05.
# Os dias e os prazos seguem o fuso guardado na conta. Nos exemplos, hoje é 10 de dezembro de 2026.

Funcionalidade: Side quests e metas anuais
  Como pessoa que acompanha o que vê, joga e lê
  Quero criar desafios com prazo e metas para o ano
  Para me desafiar a terminar o que começo

  Contexto:
    Dado que entrei no Quest Log

  Regra: uma side quest tem mídia, quantidade e prazo, e a recompensa é metade do XP dos itens pedidos

    Cenário: Criar uma side quest
      Dado que tenho menos de 3 quests ativas
      Quando crio uma quest de 3 jogos em 30 dias
      Então vejo a quest "Concluir 3 jogos em 30 dias", ativa
      E vejo a barra em 0 / 3, com "+3.000 XP" de recompensa
      E vejo que ela vai até 8 de janeiro de 2027

    Esquema do Cenário: A recompensa de cada quest
      Quando monto uma quest de <quantidade> <midia>
      Então a recompensa mostrada é "<recompensa>"

      Exemplos:
        | quantidade | midia                   | recompensa |
        | 3          | jogos                   | +3.000 XP  |
        | 2          | filmes                  | +500 XP    |
        | 1          | série                   | +750 XP    |
        | 10         | livros                  | +7.500 XP  |
        | 3          | itens de qualquer mídia | a calcular |

    Esquema do Cenário: A quantidade vai de 1 a 10
      Quando tento criar uma quest de <quantidade> filmes em 30 dias
      Então <resultado>

      Exemplos:
        | quantidade | resultado                                       |
        | 0          | a quest não é criada: "A quantidade vai de 1 a 10." |
        | 1          | a quest é criada                                |
        | 2          | a quest é criada                                |
        | 9          | a quest é criada                                |
        | 10         | a quest é criada                                |
        | 11         | a quest não é criada: "A quantidade vai de 1 a 10." |

    Esquema do Cenário: O prazo vai de 1 a 90 dias, e hoje conta como o 1º dia
      Quando tento criar uma quest de 2 filmes em <dias> dias
      Então <resultado>

      Exemplos:
        | dias | resultado                                          |
        | 0    | a quest não é criada: "O prazo vai de 1 a 90 dias." |
        | 1    | a quest vai até hoje, 10 de dezembro, às 23:59     |
        | 2    | a quest vai até 11 de dezembro, às 23:59           |
        | 89   | a quest vai até 8 de março de 2027, às 23:59       |
        | 90   | a quest vai até 9 de março de 2027, às 23:59       |
        | 91   | a quest não é criada: "O prazo vai de 1 a 90 dias." |

    Esquema do Cenário: No máximo 3 quests ativas
      Dado que tenho <ativas> quests ativas
      Quando tento criar uma quest
      Então <resultado>

      Exemplos:
        | ativas | resultado                                                                          |
        | 2      | a quest é criada, e fico com 3 ativas                                              |
        | 3      | a quest não é criada: "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra." |

    # Decidido em 15/12/2026: antes, o formulário ficava numa coluna ao lado da lista.
    Cenário: Criar abre uma janela
      Dado que tenho menos de 3 quests ativas
      Quando toco em "+ Nova quest"
      Então a janela "Nova quest" abre, com o foco na mídia marcada
      E "Cancelar", o Esc e um toque fora dela fecham sem criar, com o foco de volta no botão
      E, ao criar, ela fecha, e o foco vai para "Side quests · 1 de 3 ativas"

    # Aprovado pelo Renato em 17/12/2026: item 5 do documento de ajustes de UX. A
    # regra do prazo não muda: hoje é o 1º dia, e ele vai de 1 a 90 dias.
    Cenário: O prazo se escolhe num calendário
      Quando abro "Nova quest"
      Então vejo um calendário com hoje marcado como o começo e o fim em 8 de janeiro de 2027
      E os dias entre os dois ficam destacados, com "30 dias, até 8 de janeiro de 2027"

    Cenário: Tocar num dia muda o fim
      Dado que abri "Nova quest"
      Quando toco em 24 de dezembro
      Então o destaque vai de hoje a 24 de dezembro, e vejo "15 dias, até 24 de dezembro"
      E o número de dias passa para 15

    Esquema do Cenário: O número de dias é o atalho, e o calendário acompanha
      Dado que abri "Nova quest"
      Quando escrevo <dias> no número de dias
      Então o fim marcado no calendário é <fim>

      Exemplos:
        | dias | fim                                                         |
        | 0    | nenhum, e vejo "O prazo vai de 1 a 90 dias."                |
        | 1    | hoje, 10 de dezembro                                        |
        | 2    | 11 de dezembro                                              |
        | 89   | 8 de março de 2027                                          |
        | 90   | 9 de março de 2027                                          |
        | 91   | nenhum, e vejo "O prazo vai de 1 a 90 dias."                |

    Esquema do Cenário: Os dias que o calendário deixa escolher
      Dado que abri "Nova quest"
      Quando toco em <dia>
      Então <resultado>

      Exemplos:
        | dia                 | resultado              |
        | 9 de dezembro       | nada muda              |
        | 10 de dezembro      | a quest termina hoje   |
        | 9 de março de 2027  | a quest tem 90 dias    |
        | 10 de março de 2027 | nada muda              |

    Cenário: O calendário pelo teclado e pelo leitor de tela
      Dado que o foco está no calendário
      Quando ando com as setas e aperto Enter
      Então o dia em foco vira o fim do prazo
      E o leitor de tela ouve "24 de dezembro, fim do prazo, 15 dias"

    Cenário: Sem vaga, o porquê fica no lugar do botão
      Dado que tenho 3 quests ativas
      Quando abro a tela de Quests
      Então vejo "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.", sem "+ Nova quest"

    Cenário: As completadas e as que falharam não ocupam vaga
      Dado que tenho 2 quests ativas, 4 completadas e 1 que falhou
      Quando crio uma quest
      Então fico com 3 quests ativas

  Regra: só contam os itens da mídia pedida concluídos pela primeira vez depois de a quest ser criada

    Cenário: Um item concluído depois de criar a quest avança a barra
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 0 / 3
      Quando concluo Hades
      Então a quest fica com 1 / 3

    Esquema do Cenário: O que não conta para a quest
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 0 / 3
      E que <antes>
      Quando <acao>
      Então a quest continua com 0 / 3

      Exemplos:
        | antes                                                    | acao                              |
        | concluí Hades antes de criar a quest                     | abro a tela de Quests             |
        | concluí Hades antes de criar a quest e desmarquei depois | concluo Hades de novo             |
        | Matrix está em Assistindo                                | concluo Matrix, que é um filme    |
        | Hades está em Jogando                                    | abandono Hades                    |

    Cenário: Uma conclusão conta para todas as quests em que ela cabe
      Dado que tenho as quests "Concluir 2 filmes em 7 dias" e "Concluir 3 itens em 30 dias"
      E que tenho a meta "Assistir 30 filmes" de 2026
      Quando concluo Matrix
      Então as duas quests e a meta avançam com Matrix

    Esquema do Cenário: O prazo termina às 23:59 do último dia, no meu fuso
      Dado que tenho a quest "Concluir 1 filme em 1 dia", criada hoje, 10 de dezembro
      Quando concluo Matrix em <quando>, no meu fuso
      Então a quest <resultado>

      Exemplos:
        | quando              | resultado                        |
        | 10 de dezembro, 23:59 | é completada                   |
        | 11 de dezembro, 00:00 | falhou, e Matrix não conta     |

  Regra: ao completar, a quest dá a recompensa na hora

    Cenário: Completar uma quest
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 2 / 3
      Quando concluo o 3º jogo
      Então a quest é completada, com a data de hoje
      E ganho 3.000 XP pela quest, além do XP do jogo
      E o aviso de XP mostra "Quest completada: Concluir 3 jogos em 30 dias · +3.000 XP"
      E a quest vai para baixo, com "Completada em 10 de dezembro" e "+3.000 XP recebidos"

    Cenário: A recompensa de uma quest de qualquer mídia é calculada ao completar
      Dado que tenho a quest "Concluir 3 itens em 30 dias", com 2 filmes concluídos
      Quando concluo um jogo
      Então a quest é completada
      E ganho 1.500 XP pela quest, a metade de 500 + 500 + 2.000

    # As dez conquistas antigas saíram em 16/12/2026, e a Missão Cumprida era uma delas.
    Cenário: Completar a primeira quest dá só a recompensa dela
      Dado que nunca completei uma side quest
      Quando completo a quest "Concluir 2 filmes em 7 dias"
      Então ganho o XP do filme e os 500 XP da quest, sem nenhuma conquista

  Regra: o prazo vencido sem completar faz a quest falhar, sem perder XP

    Cenário: Uma quest falha quando o prazo passa
      Dado que tenho a quest "Concluir 2 livros em 14 dias", que terminou ontem com 1 / 2
      Quando abro a tela de Quests
      Então a quest aparece embaixo, como "Falhou", com 1 / 2
      E vejo "Terminou em 9 de dezembro · você não perdeu XP"
      E a vaga dela fica livre para outra quest

  Regra: perder um item que contou desfaz a quest completada, e concluir de novo a completa outra vez

    Esquema do Cenário: Desfazer uma quest completada
      Dado que completei a quest "Concluir 2 filmes em 7 dias" com Matrix e Duna
      E que <prazo>
      Quando <perco> Matrix
      Então perco os 500 XP da quest
      E a quest <fica>, com 1 / 2

      Exemplos:
        | prazo                     | perco                        | fica                      |
        | a quest ainda está no prazo | desmarco a conclusão de     | volta a ficar ativa       |
        | a quest ainda está no prazo | tiro do backlog             | volta a ficar ativa       |
        | o prazo da quest já passou  | desmarco a conclusão de     | aparece como "Falhou"     |

    Cenário: Completar de novo devolve a recompensa uma vez só
      Dado que completei a quest "Concluir 2 filmes em 7 dias" e desmarquei a conclusão de Matrix
      Quando concluo Matrix de novo, ainda no prazo
      Então a quest é completada de novo
      E, no total, ganhei os 500 XP da quest uma vez

    Esquema do Cenário: A pergunta de desmarcar conta o XP das quests e da meta que seriam desfeitas
      Dado que <antes>
      Quando escolho "Desmarcar conclusão" na página de Matrix, que não tem nota
      Então a pergunta diz "<pergunta>"

      Exemplos:
        | antes                                                                                   | pergunta                                                                                            |
        | Matrix não contou para nenhuma quest completada                                         | Desmarcar a conclusão tira 500 XP.                                                                  |
        | Matrix completou a quest "Concluir 2 filmes em 7 dias"                                  | Desmarcar a conclusão tira 1.000 XP: 500 do filme e 500 da quest "Concluir 2 filmes em 7 dias". |
        | Matrix completou as quests "Concluir 1 filme em 7 dias" e "Concluir 1 item em 7 dias"   | Desmarcar a conclusão tira 1.000 XP: 500 do filme e 500 de 2 quests.                               |
        | Matrix contou para "Concluir 2 filmes em 7 dias", e um 3º filme do prazo toma o lugar dela | Desmarcar a conclusão tira 500 XP.                                                                  |
        | Matrix completou a meta "Assistir 30 filmes" de 2026                                    | Desmarcar a conclusão tira 8.000 XP: 500 do filme e 7.500 da meta "Assistir 30 filmes".          |
        | Matrix completou a quest "Concluir 1 filme em 7 dias" e a meta "Assistir 30 filmes"     | Desmarcar a conclusão tira 8.250 XP: 500 do filme, 250 da quest "Concluir 1 filme em 7 dias" e 7.500 da meta "Assistir 30 filmes". |
        | Matrix contou para a meta "Assistir 30 filmes", que está em 31 / 30                     | Desmarcar a conclusão tira 500 XP.                                                                  |

    Cenário: Uma quest que volta a ficar ativa não respeita o limite de 3
      Dado que tenho 3 quests ativas e 1 completada ainda no prazo
      Quando desmarco a conclusão de um item que contou para a completada
      Então fico com 4 quests ativas
      E não posso criar outra até ter menos de 3

  Regra: dá para desistir de uma quest ativa

    Cenário: Desistir de uma quest
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 1 / 3
      Quando desisto da quest e confirmo
      Então a quest sai da tela de Quests, sem XP
      E a vaga dela fica livre para outra quest

    Cenário: Só as ativas têm "Desistir"
      Dado que tenho uma quest completada e uma que falhou
      Então nenhuma das duas tem "Desistir"

  Regra: a tela de Quests mostra as ativas em cima, e as que terminaram recolhidas no histórico

    Cenário: A ordem das quests
      Dado que tenho 3 quests ativas, 2 completadas e 1 que falhou
      Quando abro a tela de Quests
      Então vejo "Side quests · 3 de 3 ativas"
      E vejo as ativas em cima, do prazo mais perto para o mais longe
      E vejo embaixo "Histórico · 3 encerradas", recolhido
      E ao abrir, vejo as completadas e a que falhou, da que terminou mais recente para a mais antiga

    Cenário: Depois de completar uma quest, o histórico já chega aberto
      Dado que acabei de completar a quest "Concluir 1 filme em 7 dias" na ficha de Matrix
      Quando toco em "Ver em Quests"
      Então o histórico está aberto, com a quest completada

    Esquema do Cenário: O próximo passo de uma quest ativa
      Dado que tenho uma quest ativa de <midia>
      Quando toco em "<botao>"
      Então vejo o Backlog com os itens em "Quero" <filtro>

      Exemplos:
        | midia          | botao               | filtro            |
        | filmes         | Escolher um filme   | só de filmes      |
        | séries         | Escolher uma série  | só de séries      |
        | livros         | Escolher um livro   | só de livros      |
        | jogos          | Escolher um jogo    | só de jogos       |
        | qualquer mídia | Escolher no Backlog | de todas as mídias |

    # Decidido em 15/12/2026: a contagem não inclui hoje. Vale para as quests e para as metas.
    Esquema do Cenário: Quantos dias faltam
      Dado que hoje é 10 de dezembro de 2026
      E que tenho uma quest ativa que vai até <ultimo dia>
      Quando abro a tela de Quests
      Então vejo "<contagem>" e, embaixo, "<data>"

      Exemplos:
        | ultimo dia              | contagem       | data                      |
        | 10 de dezembro          | Termina hoje   | às 23:59                  |
        | 11 de dezembro          | Falta 1 dia    | até 11 de dezembro        |
        | 12 de dezembro          | Faltam 2 dias  | até 12 de dezembro        |
        | 8 de janeiro de 2027    | Faltam 29 dias | até 8 de janeiro de 2027  |

    Cenário: A contagem de uma meta
      Dado que hoje é 10 de dezembro de 2026
      E que tenho uma meta ativa de 2026
      Quando abro a tela de Quests
      Então vejo "Faltam 21 dias" e, embaixo, "até 31 de dezembro"

    Cenário: O leitor de tela ouve o andamento de cada quest
      Dado que tenho a quest "Concluir 3 jogos em 30 dias", com 1 / 3
      Quando o leitor de tela passa pela quest
      Então ele ouve "Concluir 3 jogos em 30 dias, ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP"

  Regra: uma meta anual por mídia, que conta tudo o que foi concluído no ano

    Cenário: Criar uma meta conta o que já concluí no ano
      Dado que concluí 5 livros em 2026 e li 1.830 páginas no ano
      E que não tenho meta de livros em 2026
      Quando crio a meta "Ler 24 livros"
      Então vejo a meta de livros de 2026 com a barra em 5 / 24
      E vejo "1.830 páginas lidas" e "+18.000 XP"
      E ela vai até 31 de dezembro, às 23:59

    Esquema do Cenário: O que conta para a meta é o ano da primeira conclusão
      Dado que tenho a meta "Assistir 30 filmes" de 2026
      E que <antes>
      Então Matrix <conta> para a meta de 2026

      Exemplos:
        | antes                                                    | conta     |
        | concluí Matrix em 2026                                   | conta     |
        | concluí Matrix em 2025                                   | não conta |
        | concluí Matrix em 2025, desmarquei e concluí em 2026     | não conta |
        | concluí Matrix em 2026, desmarquei e concluí de novo     | conta     |
        | concluí Matrix em 2026 e ela está em Assistindo de novo  | não conta |

    Esquema do Cenário: A meta precisa pedir mais do que já concluí no ano
      Dado que concluí <concluidos> filmes em 2026
      Quando tento criar a meta de assistir <quantidade> filmes em 2026
      Então <resultado>

      Exemplos:
        | concluidos | quantidade | resultado                                                                       |
        | 0          | 0          | a meta não é criada: "A meta vai de 1 a 100."                                   |
        | 0          | 1          | a meta é criada                                                                 |
        | 0          | 2          | a meta é criada                                                                 |
        | 0          | 99         | a meta é criada                                                                 |
        | 0          | 100        | a meta é criada                                                                 |
        | 0          | 101        | a meta não é criada: "A meta vai de 1 a 100."                                   |
        | 5          | 4          | a meta não é criada: "Você já assistiu 5 filmes em 2026: a meta precisa pedir mais." |
        | 5          | 5          | a meta não é criada: "Você já assistiu 5 filmes em 2026: a meta precisa pedir mais." |
        | 5          | 6          | a meta é criada, com 5 / 6                                                      |

    Esquema do Cenário: O título de cada meta
      Quando crio a meta de <quantidade> <midia>
      Então vejo a meta "<titulo>", com a recompensa "<recompensa>"

      Exemplos:
        | quantidade | midia  | titulo            | recompensa |
        | 30         | filmes | Assistir 30 filmes | +7.500 XP  |
        | 5          | séries | Assistir 5 séries  | +3.750 XP  |
        | 24         | livros | Ler 24 livros      | +18.000 XP |
        | 10         | jogos  | Jogar 10 jogos     | +10.000 XP |

    Cenário: Uma meta por mídia em cada ano
      Dado que tenho a meta "Ler 24 livros" de 2026
      Quando abro a tela de Quests
      Então o lugar dos livros de 2026 mostra a meta, sem "+ Criar"
      E os lugares de filmes, séries e jogos de 2026 mostram "+ Criar", numa linha só
      E "+ Criar" abre a janela da meta, com o foco na quantidade

    Cenário: As metas ficam fora do limite de quests
      Dado que tenho 3 quests ativas
      Quando crio a meta "Ler 24 livros"
      Então a meta é criada

    Esquema do Cenário: Em dezembro, dá para criar a meta do ano seguinte
      Dado que hoje é <hoje>
      Quando abro a tela de Quests
      Então <resultado>

      Exemplos:
        | hoje                | resultado                                                     |
        | 30 de novembro de 2026 | vejo só as metas de 2026                                   |
        | 1º de dezembro de 2026 | vejo as metas de 2026 e, embaixo, as de 2027, com "+ Criar" |

    Cenário: A meta do ano seguinte começa do zero
      Dado que hoje é 10 de dezembro de 2026 e concluí 20 livros em 2026
      Quando crio a meta "Ler 24 livros" de 2027
      Então vejo a meta de 2027 com a barra em 0 / 24
      E os livros que eu concluir em 2027 contam para ela

  Regra: a meta completada dá a recompensa na hora, e a que não completa falha em 31 de dezembro

    Cenário: Completar uma meta
      Dado que tenho a meta "Assistir 30 filmes" de 2026, com 29 / 30
      Quando concluo Matrix
      Então a meta é completada, com a data de hoje
      E ganho 7.500 XP pela meta, além do XP do filme
      E o aviso de XP mostra "Meta completada: Assistir 30 filmes · +7.500 XP"

    Cenário: A meta completada segue contando
      Dado que completei a meta "Assistir 30 filmes" de 2026
      Quando concluo mais um filme em 2026
      Então a meta mostra 31 / 30, com a barra cheia
      E não ganho XP de meta de novo

    Cenário: Uma meta falha quando o ano acaba
      Dado que a meta "Ler 24 livros" de 2026 terminou com 20 / 24
      Quando abro a tela de Quests em 1º de janeiro de 2027
      Então a meta de 2026 aparece como "Falhou", com 20 / 24, sem perder XP
      E os lugares das metas de 2027 mostram "+ Criar"

    Cenário: As metas dos anos passados ficam embaixo
      Dado que hoje é 10 de janeiro de 2027
      E que tive em 2026 a meta "Ler 24 livros", que falhou com 20 / 24, e a "Assistir 30 filmes", completada com 31 / 30
      E que tive em 2025 a meta "Jogar 5 jogos", completada
      Quando abro a tela de Quests
      Então vejo primeiro as metas de 2027, com "+ Criar" nos quatro lugares
      E, embaixo, as de 2026 e depois as de 2025, só com as metas que tive, sem "+ Criar" nem "Apagar"

    Cenário: Desfazer uma meta completada
      Dado que completei a meta "Assistir 30 filmes" de 2026, com 30 / 30
      Quando desmarco a conclusão de Matrix, ou tiro Matrix do backlog
      Então perco os 7.500 XP da meta
      E a meta volta a ficar ativa, com 29 / 30
      E concluir outro filme em 2026 a completa de novo, com os 7.500 XP

  # Decidido em 21/12/2026, com um protótipo (docs/backlog/QL-07.md). O que conta e quanto dá não mudam.
  Regra: completar uma quest ou uma meta tem uma comemoração só dela

    Cenário: A quest junta as capas do que contou
      Dado que tenho a quest "Concluir 3 filmes em 30 dias", com 2 / 3
      Quando concluo Matrix, o 3º filme, 9 dias antes do fim do prazo
      Então, depois do XP do filme, a quest abre por cima da ficha
      E as capas dos 2 primeiros caem nos lugares delas, cada uma numa nota
      E a música espera, e a capa de Matrix fecha o último lugar
      E vejo "Quest completada", "3 / 3", "9 dias antes do prazo" e "+750 XP"
      E o XP da quest enche a barra do nível, que também aparece ali

    Cenário: A meta enche a estante do ano
      Dado que tenho a meta "Ler 24 livros" de 2026, com 23 / 24
      Quando concluo Duna
      Então a tela inteira escurece, com um "2026" apagado e uma prateleira vazia
      E os livros que li no ano entram na prateleira, na ordem em que contaram, com o mês de cada um
      E a música para, a fita volta, e Duna cai no último lugar
      E o "2026" acende, com as listras das quatro mídias, numa música maior que a da quest
      E vejo "Meta anual completada", "24 / 24", "7.412 páginas lidas no ano" e "+18.000 XP"

    Esquema do Cenário: Os títulos da estante são os meus
      Quando completo uma meta de <quantos> títulos
      Então eles aparecem <como>

      Exemplos:
        | quantos | como                                                     |
        | 1       | com a capa de frente                                     |
        | 8       | com a capa de frente                                     |
        | 9       | pela lombada, com a cor que cada um tem na Minha estante |
        | 100     | pela lombada, em mais de uma prateleira                  |

    Esquema do Cenário: O que a comemoração conta sobre o prazo
      Quando completo <o quê> <quando>
      Então vejo "<fato>"

      Exemplos:
        | o quê             | quando                              | fato                          |
        | uma quest         | 9 dias antes do último dia          | 9 dias antes do prazo         |
        | uma quest         | na véspera do último dia            | 1 dia antes do prazo          |
        | uma quest         | no último dia                       | no último dia do prazo        |
        | a meta de filmes  | em 21 de dezembro                   | 10 dias antes de o ano acabar |
        | a meta de filmes  | em 31 de dezembro                   | no último dia do ano          |
        | a meta de livros  | com 7.412 páginas lidas no ano      | 7.412 páginas lidas no ano    |
        | a meta de livros  | sem nenhuma página marcada, em 21/12 | 10 dias antes de o ano acabar |

    Esquema do Cenário: O próximo passo
      Quando completo <o quê>
      Então, embaixo de "Continuar", vejo <convite>

      Exemplos:
        | o quê                                                        | convite                                         |
        | uma quest                                                    | "Criar outra quest", que abre a janela de criar |
        | a meta de livros, em dezembro, sem a de 2027                 | "Criar a meta de 2027", que abre a janela dela  |
        | a meta de livros, em dezembro, já com a de 2027              | nada                                            |
        | a meta de livros, em julho                                   | nada                                            |

    Cenário: Várias de uma vez
      Dado que concluir Duna completa uma quest e a meta do ano, e descobre uma conquista
      Quando confirmo a conclusão
      Então a quest vem mais curta, depois a meta inteira e, por último, a conquista, numa música só
      E a barra soma cada uma na sua vez

    Cenário: Fechar no meio
      Dado que a comemoração da quest ainda está acontecendo
      Quando toco no X, fora do painel ou no Esc
      Então o som para, e a ficha mostra tudo pronto, com a quest e o XP dela na caixa

    Cenário: Concluir de novo o que já tinha contado
      Dado que completei a quest "Concluir 2 filmes em 7 dias" com Matrix e Duna, nesta ordem
      E que desmarquei a conclusão de Matrix
      Quando concluo Matrix de novo, ainda no prazo
      Então a quest comemora outra vez, e a capa de Matrix é a última a cair

    Cenário: As capas não chegam
      Dado que o banco dá a recompensa, mas não responde quando a tela pede os títulos
      Então a comemoração acontece igual, com os lugares marcados pelo ícone da mídia

    Cenário: Com o movimento reduzido ou com o leitor de tela
      Dado que o meu aparelho pede menos movimento
      Então a quest ou a meta já aparece pronta, e só a música acompanha
      E o leitor de tela ouve de uma vez tudo o que a conclusão deu

    Cenário: Num celular baixo ou deitado
      Então o X e o "Continuar" ficam sempre à vista, e só o meio rola
      E nada sai para os lados

  Regra: dá para apagar uma meta ativa e criar outra

    Cenário: Apagar uma meta
      Dado que tenho a meta "Ler 24 livros" de 2026, com 5 / 24
      Quando apago a meta e confirmo
      Então o lugar dos livros de 2026 volta a mostrar "+ Criar", sem XP
      E a meta nova precisa pedir mais de 5 livros

    Cenário: A meta completada não sai
      Dado que completei a meta "Ler 24 livros" de 2026
      Então ela não tem "Apagar"
