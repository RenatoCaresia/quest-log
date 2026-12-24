# language: pt
# Critérios da QL-11, escritos com o Renato em 09/12/2026.
# A busca com 2 letras ou mais é da QL-02; adicionar ao backlog é da QL-03.

Funcionalidade: Ver o que está em alta quando abro a busca
  Como pessoa montando o meu backlog
  Quero ver o que está em alta em filmes, séries, jogos e livros
  Para descobrir o que adicionar mesmo sem saber o que procurar

  Contexto:
    Dado que entrei no Quest Log

  Regra: com o campo vazio, a busca mostra uma fileira por mídia

    Cenário: As quatro fileiras
      Quando abro a busca no celular, sem digitar nada
      Então vejo "Em alta" e uma fileira para cada mídia, nesta ordem: Filmes, Séries, Jogos e Livros
      E cada fileira tem os 5 títulos mais populares da semana daquela mídia
      E cada título mostra a capa, o título, a autoria e o ano, e o botão de adicionar
      # 24/12/2026. No primeiro acesso, só o botão responde, para a pessoa não sair do passo a passo.
      E tocar na capa ou no título abre a página dele

    Cenário: A fileira rola para o lado
      Dado que estou no celular, com o "Em alta" na tela
      Quando arrasto uma fileira para o lado
      Então vejo os outros títulos daquela mídia, e a página não rola

    Cenário: Adicionar um título em alta
      Quando adiciono um título da fileira de Jogos
      Então ele entra no backlog como "Quero", com o mesmo aviso da busca, com "Desfazer" e "Ver o backlog"
      E o título passa a mostrar "No backlog · Quero"

    Cenário: Um título que já está no meu backlog
      Dado que um título em alta já está no meu backlog como "Lendo"
      Então ele aparece na fileira com "No backlog · Lendo", no lugar do botão de adicionar

  Regra: os resultados tomam o lugar do "Em alta" a partir de 2 letras

    Esquema do Cenário: O que aparece conforme o que digito
      Quando digito <termo> no campo de busca
      Então <resultado>

      Exemplos:
        | termo                      | resultado                                                  |
        | nada                       | vejo o "Em alta"                                           |
        | "d"                        | vejo o aviso "Digite pelo menos 2 letras" e o "Em alta"    |
        | "du"                       | vejo os resultados para "du", e o "Em alta" some           |
        | "dun"                      | vejo os resultados para "dun", e o "Em alta" some          |

    Cenário: Apagar o que digitei traz o "Em alta" de volta
      Dado que busquei "duna" e vejo os resultados
      Quando apago o campo
      Então vejo o "Em alta" de novo

  Regra: só aparece o que dá para pôr no backlog
    # Os mesmos cortes da busca (QL-02): sem título, sem id da fonte ou conteúdo adulto ficam de fora.

    Cenário: Um título que a busca também deixaria de fora
      Dado que a lista de tendências de filmes traz um título sem id
      Então ele não aparece na fileira de Filmes
      E a fileira mostra os outros, até 5

  Regra: se uma fonte falhar, as outras fileiras continuam

    Esquema do Cenário: Uma fonte fora do ar ou demorando
      Dado que <fonte> <problema>
      Quando abro a busca, sem digitar nada
      Então vejo as fileiras das outras mídias
      E no lugar de <fileiras>, um aviso discreto: "Não deu para ver o que está em alta em <mídia> agora."

      Exemplos:
        | fonte          | problema                  | fileiras                   | mídia           |
        | o TMDB         | responde com erro         | as fileiras de Filmes e Séries | filmes e séries |
        | o IGDB         | responde com erro         | a fileira de Jogos         | jogos           |
        | a Open Library | demora mais de 5 segundos | a fileira de Livros        | livros          |

    Cenário: Uma fonte sem nenhum título em alta
      Dado que a Open Library devolve a lista de tendências vazia
      Então a fileira de Livros não aparece, sem aviso

    Cenário: Todas as fontes fora do ar
      Dado que as três fontes estão fora do ar
      Quando abro a busca, sem digitar nada
      Então vejo o aviso "Não deu para ver o que está em alta agora."
      E o campo de busca continua funcionando

  Regra: no computador, o campo vazio da barra leva ao "Em alta"
    # Até 15/12/2026, o campo vazio abria um painel com o atalho "Ver o que está em alta".

    Esquema do Cenário: Abrir a Busca sem digitar nada
      Dado que estou no computador, no Início
      Quando <ação>
      Então vou para a página da Busca, com as quatro fileiras

      Exemplos:
        | ação                                              |
        | clico no campo de busca da barra, sem digitar nada |
        | aperto Enter no campo de busca da barra, vazio     |

  Regra: o primeiro acesso também mostra o "Em alta"

    Cenário: Começar o backlog pelo que está em alta
      Dado que estou no primeiro acesso, sem digitar nada
      Então vejo as quatro fileiras abaixo do campo de busca
      Quando adiciono um título em alta
      Então ele ocupa a próxima vaga e o contador avança

  Regra: o "Em alta" funciona com o teclado e o leitor de tela

    Cenário: O que o leitor de tela ouve
      Quando o leitor de tela chega ao "Em alta"
      Então cada fileira é uma lista com o nome da mídia, como "Filmes em alta"
      E cada título diz o título, a mídia, a autoria e o ano
      E o botão diz "Adicionar <título> (<mídia>) ao backlog", como na busca

    Cenário: Andar pelas fileiras com o Tab
      Dado que estou no computador, na página Busca com o "Em alta"
      Quando ando com o Tab pelos títulos de uma fileira
      Então a fileira rola sozinha para mostrar o título com o foco

    Cenário: Adicionar com a capa cortada no alto da tela
      Dado que a capa de um título aparece só em parte, no alto da tela
      Quando clico em "Adicionar" com o mouse
      Então o título entra no backlog, e a página não sai do lugar
