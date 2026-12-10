# language: pt
# Critérios da QL-06, escritos com o Renato em 10/12/2026. As regras estão em
# docs/regras-do-jogo.md (Conquistas); o XP é da QL-05, e as side quests, da QL-07.

Funcionalidade: Desbloquear conquistas por marcos
  Como pessoa que acompanha o que vê, joga e lê
  Quero desbloquear conquistas quando chego a um marco
  Para ter objetivos além da lista

  Contexto:
    Dado que entrei no Quest Log

  Regra: cada conquista é desbloqueada uma vez, com a data e +500 XP

    Esquema do Cenário: As conquistas e o que as desbloqueia
      Dado que <antes>
      Quando <acao>
      Então desbloqueio "<conquista>", com a data de hoje
      E ganho 500 XP pela conquista, além do XP da ação

      Exemplos:
        | conquista      | antes                                              | acao                             |
        | Primeiro Passo | não tenho nenhum item concluído                    | concluo Matrix                   |
        | Maratonista    | concluí Duna há 6 dias e Hades há 3 dias           | concluo Matrix hoje              |
        | Cinéfilo I     | tenho 9 filmes concluídos                          | concluo o 10º filme              |
        | Seriador I     | tenho 4 séries concluídas                          | concluo a 5ª série               |
        | Leitor I       | tenho 4 livros concluídos                          | concluo o 5º livro               |
        | Zerador I      | tenho 4 jogos concluídos                           | concluo o 5º jogo                |
        | Multiverso     | tenho um filme, uma série e um livro concluídos    | concluo o meu primeiro jogo      |
        | Crítico        | tenho 9 itens com nota                             | dou nota ao 10º item             |
        | Desapego       | nunca abandonei um item                            | abandono Duna                    |

    Esquema do Cenário: O valor exato de uma contagem
      Dado que tenho <antes> filmes concluídos e ainda não tenho o Cinéfilo I
      Quando concluo mais um filme
      Então o Cinéfilo I <resultado>

      Exemplos:
        | antes | resultado                     |
        | 8     | continua trancado, com 9 / 10 |
        | 9     | é desbloqueado                |

    Cenário: Uma conquista não se desbloqueia duas vezes
      Dado que desbloqueei o Cinéfilo I com o 10º filme
      Quando concluo o 11º filme
      Então não ganho o Cinéfilo I de novo, nem os 500 XP

    Cenário: Uma ação, duas conquistas
      Dado que tenho 9 filmes concluídos, 2 deles nos últimos 6 dias
      Quando concluo o 10º filme hoje
      Então desbloqueio o Cinéfilo I e o Maratonista
      E ganho 500 XP do filme e 1.000 XP das duas conquistas

  Regra: o Maratonista olha quaisquer 7 dias corridos, no meu fuso

    Esquema do Cenário: A janela de 7 dias
      Dado que concluí itens diferentes nos dias <dias> do mês
      Então o Maratonista <resultado>

      Exemplos:
        | dias    | resultado                                   |
        | 1, 4, 7 | é desbloqueado no dia 7                     |
        | 1, 4, 8 | continua trancado                           |
        | 1, 4, 4 | é desbloqueado no dia 4, com dois no mesmo dia |

    Cenário: O mesmo item não conta duas vezes
      Dado que concluí Matrix e Duna nos últimos 6 dias
      Quando desmarco a conclusão de Matrix e concluo Matrix de novo
      Então o Maratonista continua trancado, porque são só 2 itens

  Regra: as contagens seguem o que está concluído e avaliado agora

    Cenário: Desmarcar tira da contagem de quem ainda está trancado
      Dado que tenho 9 filmes concluídos
      Quando desmarco a conclusão de um deles e concluo outro filme
      Então tenho 9 filmes concluídos e o Cinéfilo I continua trancado, com 9 / 10

    Cenário: O Crítico conta os itens com nota agora
      Dado que tenho 9 itens com nota
      Quando desmarco a conclusão de um deles, que perde a nota, e dou nota a outro
      Então tenho 9 itens com nota e o Crítico continua trancado

  Regra: a conquista desbloqueada fica para sempre

    Cenário: Desmarcar não tranca de novo
      Dado que desbloqueei o Primeiro Passo ao concluir Matrix, meu único item concluído
      Quando desmarco a conclusão de Matrix
      Então o Primeiro Passo continua desbloqueado, com a data e os 500 XP
      E concluir Matrix de novo não desbloqueia o Primeiro Passo outra vez

    Cenário: Tirar do backlog também não tranca
      Dado que desbloqueei o Desapego ao abandonar Duna
      Quando tiro Duna do backlog
      Então o Desapego continua desbloqueado

  Regra: a Missão Cumprida espera as side quests

    Cenário: Trancada até as side quests existirem
      Quando abro as minhas conquistas
      Então a Missão Cumprida aparece trancada, com "Completar a primeira side quest"

  Regra: o aviso vem junto do XP da ação

    Cenário: Desbloquear ao concluir
      Dado que não tenho nenhum item concluído
      Quando concluo Matrix pela ficha
      Então o aviso mostra "+500 XP" da conclusão e "Conquista desbloqueada: Primeiro Passo · +500 XP", com a placa
      E o aviso tem o link "Ver no Perfil"
      E o leitor de tela ouve o mesmo que aparece

    Cenário: Duas conquistas no mesmo aviso
      Quando uma ação desbloqueia o Cinéfilo I e o Maratonista
      Então o aviso mostra as duas, cada uma com o seu "+500 XP"

  Regra: o Perfil mostra as dez conquistas

    Cenário: Desbloqueadas e trancadas
      Dado que desbloqueei o Primeiro Passo em 3 de dezembro e tenho 4 filmes concluídos
      Quando abro o Perfil
      Então vejo as 10 conquistas na ordem das regras do jogo
      E o Primeiro Passo aparece como placa desbloqueada, com "3 de dezembro"
      E o Cinéfilo I aparece trancado, com "Concluir 10 filmes" e o placar "4 / 10"
      E o leitor de tela ouve, para cada uma, o nome, se está desbloqueada ou trancada, e a data ou o placar

    Esquema do Cenário: O placar do Maratonista conta os últimos 7 dias
      Dado que hoje é 10 de dezembro e concluí itens em <dias> de dezembro
      Quando abro o Perfil
      Então o Maratonista aparece trancado, com o placar "<placar>"

      Exemplos:
        | dias  | placar |
        | 3, 10 | 1 / 3  |
        | 4, 10 | 2 / 3  |

  Regra: quem já cumpria as regras ganha as conquistas, com a data de quando cumpriu

    Cenário: As conquistas retroativas
      Dado que, antes das conquistas existirem, eu já tinha 10 filmes concluídos, o 1º em 2 de novembro e o 10º em 3 de dezembro
      Quando entro no Quest Log
      Então tenho o Primeiro Passo, de 2 de novembro, e o Cinéfilo I, de 3 de dezembro
      E ganho 500 XP por conquista
      E o Início mostra "Você já tinha 2 conquistas" e "+1.000 XP", com as duas placas e "Ver no Perfil"
      E o leitor de tela ouve "Você já tinha 2 conquistas, +1.000 XP: Primeiro Passo e Cinéfilo I"

    Esquema do Cenário: O texto do aviso das retroativas
      Dado que o acerto das conquistas me deu <quantas> retroativas
      Quando abro o Início
      Então o aviso diz "<titulo>" e "<xp>"

      Exemplos:
        | quantas | titulo                       | xp         |
        | 1       | Você já tinha 1 conquista    | +500 XP    |
        | 2       | Você já tinha 2 conquistas   | +1.000 XP  |
        | 10      | Você já tinha 10 conquistas  | +5.000 XP  |

    Cenário: Sem retroativas, sem aviso
      Dado que desbloqueei o Primeiro Passo ao concluir Matrix, depois de as conquistas existirem
      Quando abro o Início
      Então o aviso das retroativas não aparece

    Cenário: O aviso das retroativas aparece uma vez só
      Dado que o Início me mostrou o aviso "Você já tinha 2 conquistas"
      Quando volto ao Início ou entro de novo
      Então o aviso não aparece mais
      E as duas conquistas continuam no Perfil
