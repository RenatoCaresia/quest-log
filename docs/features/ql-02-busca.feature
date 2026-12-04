# language: pt
# Critérios da QL-02, escritos com o Renato em 03/12/2026.
# Adicionar ao backlog a partir da busca é da QL-03; o que está em alta com a busca vazia é da QL-11.

Funcionalidade: Buscar filmes, séries, jogos e livros num campo só
  Como pessoa montando o meu backlog
  Quero buscar qualquer mídia num campo só
  Para não precisar saber de onde vem cada coisa

  Contexto:
    Dado que entrei no Quest Log

  Regra: a busca começa a partir de 2 letras, quando eu paro de digitar

    Esquema do Cenário: Quantas letras a busca precisa
      Quando digito <termo> no campo de busca
      Então <resultado>

      Exemplos:
        | termo                     | resultado                                                  |
        | "d"                       | vejo o aviso "Digite pelo menos 2 letras" e nada é buscado |
        | "du"                      | vejo os resultados para "du"                               |
        | "dun"                     | vejo os resultados para "dun"                              |
        | " d ", com espaços em volta | vejo o aviso "Digite pelo menos 2 letras" e nada é buscado |

    Cenário: A busca espera eu parar de digitar
      Quando digito "duna" uma letra depois da outra, sem pausa
      Então a busca acontece uma vez só, 300 ms depois da última letra

    Cenário: Digitar enquanto a página ainda está abrindo
      # O teste do celular que às vezes falhava: o texto digitado sumia do campo (04/12/2026).
      Quando digito "duna" logo que o campo de busca aparece, antes de a página terminar de abrir
      Então a busca acontece com "duna"

    Cenário: Pontuação no que eu digito não atrapalha
      Quando busco "Grande Sertão: Veredas"
      Então a busca de livros ignora os dois-pontos e encontra o livro

  Regra: cada resultado é uma capa de fita VHS com o que separa uma versão da outra

    Cenário: O que aparece em cada resultado
      Quando busco "duna"
      Então cada resultado mostra a capa, o título, o tipo (filme, série, jogo ou livro) e a nota do público
      E também o ano e o autor ou o estúdio, quando a fonte informa

    Esquema do Cenário: A nota de todas as fontes na mesma escala de 5 estrelas
      Dado que <fonte> dá a nota <original> a um resultado
      Então vejo a nota <estrelas>

      Exemplos:
        | fonte                         | original | estrelas |
        | o TMDB, que vai de 0 a 10     | 8,6      | 4,3      |
        | o TMDB, que vai de 0 a 10     | 10       | 5,0      |
        | o IGDB, que vai de 0 a 100    | 86       | 4,3      |
        | a Open Library, de 1 a 5      | 4,3      | 4,3      |

    Cenário: Resultado sem capa
      Dado que a fonte não tem a capa de um resultado
      Então a capa mostra o ícone do tipo na cor da mídia, como a capa padrão

    Esquema do Cenário: Nota com poucas avaliações
      Dado que um resultado tem <avaliações> avaliações do público
      Então <nota>

      Exemplos:
        | avaliações | nota                                       |
        | 0          | no lugar das estrelas aparece "sem nota"   |
        | 4          | no lugar das estrelas aparece "sem nota"   |
        | 5          | vejo a nota em estrelas                    |
        | 6          | vejo a nota em estrelas                    |

    Cenário: Autor repetido ou com o nome completo
      Dado que a Open Library informa "Itamar Vieira Junior" e "Itamar Vieira Júnior"
      Então o resultado mostra o autor uma vez só

  Regra: os resultados das três fontes aparecem juntos

    Cenário: Ordem dos resultados
      Quando busco "duna"
      Então os resultados das fontes aparecem intercalados: o mais relevante de cada uma primeiro
      E nenhuma mídia fica escondida no fim da lista

    Cenário: Jogos pelo título original
      Dado que o IGDB guarda os jogos pelo nome em inglês
      Quando busco "duna"
      Então também vejo os jogos de "Dune", o título original do filme encontrado

    Cenário: Filtrar por mídia
      Dado que busquei "duna"
      Quando escolho o filtro de livros
      Então vejo só os livros, e o filtro mostra quantos são
      E, quando escolho o mesmo filtro de novo, volto a ver tudo

    Cenário: Nenhum resultado
      Quando busco "xyzxyz"
      Então vejo "Nenhuma fita nessa prateleira" e a dica de conferir a grafia

  Regra: se uma fonte falhar, as outras continuam

    Esquema do Cenário: Uma fonte fora do ar ou demorando
      Dado que <fonte> <problema>
      Quando busco "duna"
      Então vejo os resultados das outras fontes
      E um aviso discreto de que não deu para buscar <mídia> agora, com "Tentar de novo"
      E o filtro de <mídia> aparece como fora do ar

      Exemplos:
        | fonte            | problema                      | mídia            |
        | o TMDB           | responde com erro             | filmes e séries  |
        | o IGDB           | responde com erro             | jogos            |
        | a Open Library   | demora mais de 5 segundos     | livros           |

    Cenário: Todas as fontes fora do ar
      Dado que as três fontes estão fora do ar
      Quando busco "duna"
      Então vejo o aviso de que não deu para buscar agora, com "Tentar de novo"

  Regra: no celular, os resultados são uma grade de capas em 2 colunas

    Cenário: Tocar numa capa
      Dado que estou no celular e busquei "duna"
      Quando toco numa capa
      Então a fita se destaca, com a borda neon e o "▶ PLAY"

    Cenário: Segurar e passar o dedo pelas capas
      Dado que estou no celular e busquei "duna"
      Quando seguro uma capa e passo o dedo pelas outras
      Então a fita embaixo do dedo se destaca e as outras escurecem
      Mas arrastar sem segurar continua rolando a tela

  Regra: no computador, os resultados descem da barra numa prateleira

    Cenário: Até 8 capas na prateleira
      Dado que estou no computador
      Quando busco algo com mais de 8 resultados
      Então vejo as 8 primeiras capas e o botão "Ver todas"

    Cenário: Passar o mouse ou o foco numa capa
      Dado que estou no computador e busquei "duna"
      Quando passo o mouse ou o foco do teclado por uma capa
      Então ela sai da prateleira e as vizinhas se afastam e escurecem

    Cenário: Buscar só com o teclado
      Dado que estou no computador e busquei "duna"
      Quando aperto a seta para baixo no campo
      Então o foco vai para a primeira capa
      E as setas para os lados andam entre as capas
      E o Esc fecha a busca

  Regra: a busca funciona com o leitor de tela

    Cenário: Quantos resultados
      Quando busco "duna"
      Então o leitor de tela anuncia quantas fitas foram encontradas
