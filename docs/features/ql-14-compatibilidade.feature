# language: pt
# Pedido do Renato em 23/12/2026, a partir da issue #65. Cenários aprovados no mesmo dia.
# As decisões estão em docs/backlog/QL-14.md.

Funcionalidade: Compatibilidade com um amigo
  Como quem dá nota às obras que conclui
  Quero saber quanto o meu gosto combina com o de um amigo, no geral e em cada mídia
  Para descobrir em quem confiar quando a indicação é de filme, série, jogo ou livro

  Contexto:
    Dado que estou logado
    E que Bruno é meu amigo
    E que nós dois mostramos as notas aos amigos

  Regra: a comparação usa só as obras que os dois concluíram e avaliaram

    Esquema do Cenário: O que é um título em comum
      Dado que concluí Matrix e dei 4 estrelas
      Quando Bruno <situação>
      Então Matrix <resultado>

      Exemplos:
        | situação                                      | resultado                       |
        | concluiu Matrix e deu 5 estrelas              | conta como um título em comum   |
        | concluiu Matrix e não deu nota                | não conta                       |
        | está assistindo Matrix                        | não conta                       |
        | desmarca a conclusão de Matrix                | deixa de contar                 |
        | tira Matrix do backlog                        | deixa de contar                 |
        | deu a nota antes de sermos amigos             | conta como um título em comum   |

    Cenário: Vale a nota de agora
      Dado que Bruno e eu temos 10 títulos em comum
      Quando mudo a nota de um deles
      E abro a Compatibilidade de novo
      Então a porcentagem e as notas lado a lado usam a nota nova

    Cenário: Abrir a Compatibilidade não muda nada para ninguém
      Quando abro a Compatibilidade com Bruno
      Então ninguém ganha XP
      E Bruno não recebe aviso, e nada entra na atividade

  Regra: a porcentagem mede se os gostos sobem e descem juntos

    Cenário: Um amigo mais exigente ainda combina comigo
      Dado que temos estas notas em comum:
        | título | 1 | 2 | 3   | 4   | 5 | 6 | 7   | 8   | 9 | 10  |
        | eu     | 5 | 5 | 4,5 | 4,5 | 4 | 4 | 3,5 | 3,5 | 3 | 2,5 |
        | Bruno  | 3 | 3 | 2,5 | 2,5 | 2 | 2 | 1,5 | 1,5 | 1 | 0,5 |
      Quando abro a Compatibilidade
      Então leio "Vocês combinam 100%"
      E leio "Notas parecidas em 0 de 10"

    Cenário: O que um adora, o outro não
      Dado que temos estas notas em comum:
        | título | 1   | 2   | 3 | 4 | 5   | 6   | 7 | 8 | 9   | 10  |
        | eu     | 5   | 5   | 4 | 4 | 3,5 | 3,5 | 3 | 3 | 2   | 2   |
        | Bruno  | 2   | 2   | 3 | 3 | 3,5 | 3,5 | 4 | 4 | 5   | 5   |
      Quando abro a Compatibilidade
      Então leio "Gostos opostos", sem porcentagem

    Esquema do Cenário: O número que aparece
      Dado que a correlação das nossas notas é <correlação>
      Quando abro a Compatibilidade
      Então leio "<texto>"

      Exemplos:
        | correlação | texto               |
        | 1          | Vocês combinam 100% |
        | 0,786      | Vocês combinam 79%  |
        | 0,784      | Vocês combinam 78%  |
        | 0          | Vocês combinam 0%   |
        | -0,20      | Vocês combinam 0%   |
        | -0,21      | Gostos opostos      |
        | -1         | Gostos opostos      |

    Cenário: Um de nós deu a mesma nota a tudo
      Dado que temos 12 títulos em comum
      E que Bruno deu 5 estrelas aos doze
      Quando abro a Compatibilidade
      Então leio "Ainda sem porcentagem" e que um de nós deu a mesma nota a todos
      E continuo vendo em quantos títulos as notas são parecidas

    Esquema do Cenário: Notas parecidas
      Dado que dei 4 estrelas a Matrix
      Quando Bruno dá <nota> a Matrix
      Então as nossas notas <resultado>

      Exemplos:
        | nota | resultado          |
        | 3    | não são parecidas  |
        | 3,5  | são parecidas      |
        | 4    | são parecidas      |
        | 4,5  | são parecidas      |
        | 5    | não são parecidas  |

  Regra: a porcentagem só aparece com 10 títulos em comum

    Esquema do Cenário: O mínimo da geral
      Dado que Bruno e eu temos <quantos> títulos em comum, somando as quatro mídias
      Quando abro a Compatibilidade
      Então leio "<texto>"

      Exemplos:
        | quantos | texto                                          |
        | 0       | Nenhum título em comum ainda                   |
        | 1       | Faltam 9 títulos em comum para calcular        |
        | 9       | Falta 1 título em comum para calcular          |
        | 10      | 10 títulos em comum                            |
        | 11      | 11 títulos em comum                            |

    Cenário: Os títulos aparecem antes da porcentagem
      Dado que Bruno e eu temos 6 títulos em comum
      Quando abro a Compatibilidade
      Então vejo os 6, com a minha nota e a de Bruno
      Mas não vejo porcentagem nem "Gostos opostos"

  Regra: cada mídia tem a sua porcentagem, com o mesmo mínimo

    Esquema do Cenário: O que cada mídia mostra
      Dado que Bruno e eu temos <quantos> jogos em comum
      Quando abro a Compatibilidade
      Então a linha de Jogos mostra <o que aparece>

      Exemplos:
        | quantos | o que aparece                                 |
        | 0       | "Nenhum em comum ainda"                       |
        | 9       | "9 de 10 para calcular"                       |
        | 10      | a porcentagem de Jogos e "10 em comum"        |

    Cenário: As quatro mídias, sempre na mesma ordem
      Quando abro a Compatibilidade
      Então vejo a geral e, abaixo, Filmes, Séries, Jogos e Livros, cada uma com o ícone e o nome

    Cenário: A geral junta as notas de todas as mídias
      Dado que Bruno e eu temos 6 filmes e 4 jogos em comum
      Quando abro a Compatibilidade
      Então vejo a geral calculada com as 10 notas
      E em Filmes e em Jogos leio quantos temos dos 10 necessários

    Cenário: Ver os títulos de uma mídia só
      Dado que Bruno e eu temos filmes e jogos em comum
      Quando escolho Jogos
      Então a lista mostra só os jogos, e Jogos fica marcado
      E, quando volto para a geral, vejo os títulos de todas as mídias

  Regra: vejo as duas notas lado a lado

    Cenário: A lista dos títulos em comum
      Dado que Bruno e eu temos títulos em comum
      Quando abro a Compatibilidade
      Então cada título tem a capa, a mídia, o nome, a minha nota e a de Bruno, por escrito
      E os que nós dois mais gostamos vêm primeiro
      E tocar num título abre a minha ficha dele

    Cenário: Uma lista longa
      Dado que Bruno e eu temos 45 títulos em comum
      Quando abro a Compatibilidade
      Então vejo os 20 primeiros e "Ver mais"

  Regra: só amigos se comparam, e só com as notas dos dois à vista

    Cenário: O caminho até a Compatibilidade
      Quando abro o cartão de Bruno
      Então vejo as abas "Perfil" e "Compatibilidade", com "Perfil" aberta

    Esquema do Cenário: Quem não pode comparar
      Quando <situação>
      Então nenhum dos dois recebe a porcentagem, os títulos nem as notas do outro

      Exemplos:
        | situação                                             |
        | o pedido de amizade ainda espera o aceite            |
        | a amizade é desfeita                                 |
        | um de nós bloqueia o outro                           |
        | um de nós esconde "Notas" em Privacidade             |
        | um de nós esconde "Obras" em Privacidade             |
        | um de nós escolhe "Só eu" em "Quem vê minha atividade?" |

    Cenário: Quem escondeu fui eu
      Dado que desmarquei "Notas" em Privacidade
      Quando abro a Compatibilidade com Bruno
      Então leio que preciso mostrar as obras e as notas aos amigos para comparar
      E tenho o caminho para "Privacidade"

    Cenário: Quem escondeu foi o meu amigo
      Dado que Bruno desmarcou "Notas" em Privacidade
      Quando abro a Compatibilidade com ele
      Então leio "Não dá para comparar com Bruno agora", sem o motivo

    Cenário: As notas dadas em "Só eu"
      Dado que Bruno deu notas enquanto estava em "Só eu"
      Quando ele volta a mostrar as obras e as notas aos amigos
      Então essas notas também entram na nossa comparação

    Cenário: Privacidade explica o que "Notas" mostra
      Quando abro "Privacidade"
      Então leio, junto de "Notas", que elas também entram na Compatibilidade

    Cenário: Quem não usa a tela também não passa
      Dado que Carla não é minha amiga
      Quando alguém pede ao servidor a comparação entre mim e Carla sem usar a tela
      Então ele recusa, sem dizer se temos títulos em comum

  Regra: a espera e o erro não confundem

    Cenário: Enquanto calcula
      Quando abro a Compatibilidade e ela ainda não chegou
      Então vejo o esqueleto padrão, e nada pula de lugar quando ela chega

    Cenário: Não deu para calcular
      Dado que o servidor não responde
      Quando abro a Compatibilidade
      Então leio "Não deu para comparar agora." e posso tentar de novo
      E a aba "Perfil" continua funcionando
