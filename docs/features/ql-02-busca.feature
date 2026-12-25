# language: pt
# Critérios da QL-02, escritos com o Renato em 03/12/2026. A página do computador é de 15/12/2026.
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

  Regra: cada resultado é uma linha com o que separa uma versão da outra
    # Até 04/12/2026, cada resultado era uma capa de fita VHS grande. O Renato achou que tinha
    # informação demais e poucas opções antes do "Ver todas"; a capa VHS vai virar o destaque da
    # futura página do item.

    Cenário: O que aparece em cada resultado
      Quando busco "duna"
      Então cada resultado mostra a capa pequena, o título, o ícone da mídia, a autoria, o ano e a nota do público
      E o contorno da linha tem a cor da mídia
      # Em 04/12/2026, o autor e o estúdio tinham saído da linha. Voltaram em 09/12/2026 (QL-11),
      # para separar o livro da adaptação, como no caso do Dom Casmurro.

    Esquema do Cenário: A autoria antes do ano separa o livro da adaptação
      Dado que a busca encontra <resultado>
      Então a linha mostra <etiqueta>

      Exemplos:
        | resultado                                         | etiqueta                   |
        | o livro Dom Casmurro, de Machado de Assis, de 1899 | "Machado de Assis · 1899"  |
        | o filme Dom Casmurro, de 2003                     | "2003"                     |
        | o jogo The Witcher 3, da CD Projekt Red, de 2015  | "CD Projekt Red · 2015"    |
        | um livro sem autor na Open Library, de 1950       | "1950"                     |
      # O TMDB não traz o diretor nem a emissora na busca: filme e série ficam só com o ano.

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
      Então o resultado guarda o autor uma vez só

  Regra: os resultados das quatro mídias aparecem juntos

    Cenário: Ordem dos resultados
      Quando busco "duna"
      Então os resultados aparecem intercalados, com o mais relevante de cada mídia primeiro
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

  Regra: o livro aparece com o título em português, quando há uma edição
    # A Open Library guarda a obra pelo título original: "O problema dos três corpos" aparecia como
    # "三体". Ela já manda a edição em português junto (decidido em 16/12/2026).

    Esquema do Cenário: Que título o livro mostra
      Dado que a Open Library tem a obra <obra>, com <edição>
      Quando a busca acha o livro
      Então ele aparece como <título>, e o título original é <original>

      Exemplos:
        | obra                   | edição                                                       | título                       | original               |
        | "三体"                 | a edição em português "O Problema dos Três Corpos"           | "O Problema dos Três Corpos" | "三体"                 |
        | "The Name of the Wind" | a edição em português "O nome do vento"                      | "O nome do vento"            | "The Name of the Wind" |
        | "Piranesi"             | só a edição em inglês "Piranesi"                             | "Piranesi"                   | nenhum                 |
        | "Dune Messiah"         | só a edição em espanhol "El mesías de Dune"                  | "Dune Messiah"               | nenhum                 |
        | "Dom Casmurro"         | a edição em português "Dom casmurro"                         | "Dom Casmurro"               | nenhum                 |
        | "O Senhor dos Anéis"   | a edição em português "O Senhor dos Anéis: As Duas Torres"   | "O Senhor dos Anéis"         | nenhum                 |
      # Nos dois últimos, um título só completa o outro: fica o da obra.

    Cenário: Buscar pelo título em inglês
      Quando busco "dune"
      Então o livro do Frank Herbert aparece como "Dune", porque a Open Library manda a edição que combina com a busca

    Cenário: Onde o título original aparece
      Dado que a busca achou "O nome do vento", de título original "The Name of the Wind"
      Então, no computador, a prévia mostra "Título original: The Name of the Wind"
      E, depois de adicionar, a ficha mostra o mesmo, no computador e no celular
      E as linhas da lista mostram só o título em português

    Cenário: O que já estava no backlog
      Dado que adicionei "The Name of the Wind" antes desta mudança
      Então ele continua no meu backlog com esse título, e a busca ainda o reconhece como meu

  Regra: o Google Books complementa a Open Library na busca de livros
    # Issue #121, aprovada pelo Renato em 18/12/2026. Os testes usam MSW, sem pedidos reais.
    # A chave GOOGLE_BOOKS_API_KEY fica só no servidor. No .env.example entra apenas o nome, sem valor.

    Cenário: Encontrar pelo título brasileiro o livro que a Open Library só conhece em inglês
      Dado que a Open Library não encontra "A Memory Called Empire" pelo título em português
      E o Google Books encontra "Uma memória chamada império", de Arkady Martine
      Quando busco "uma memória chamada império"
      Então vejo "Uma memória chamada império", de Arkady Martine, entre os livros
      E vejo o crédito do Google Books junto do resultado, sem a dica de buscar pelo título original

    Cenário: A tradução aparece mesmo quando a Open Library encontra outros livros
      Dado que a Open Library encontra outros livros com a palavra "império"
      E o Google Books encontra o livro de Arkady Martine pelo título completo
      Quando busco "uma memória chamada império"
      Então encontro o livro de Arkady Martine no mesmo filtro "Livros"

    Cenário: O ISBN confirma o título original mesmo quando a busca pelo título não o encontra
      Dado que o Google Books encontra "Uma memória chamada império", de Arkady Martine
      E o ISBN dessa edição identifica só a obra "A Memory Called Empire" na Open Library
      Quando busco "uma memória chamada império" e adiciono o livro
      Então o livro entra com o id da obra da Open Library, que começa com "ol-"
      E a prévia e a ficha mostram "Título original: A Memory Called Empire"
      E a nota do público e o total de páginas seguem as regras da Open Library

    Esquema do Cenário: Um livro sem ligação confirmada também entra no backlog
      Dado que só o Google Books encontra o livro pelo título buscado
      E <situação>
      Quando adiciono o livro como "Lendo" e abro a ficha
      Então o livro tem um id próprio formado por "gb-" e o id do volume do Google Books
      E na busca e na ficha vejo "sem nota", mesmo se o Google Books informar uma avaliação
      E se o título original for desconhecido, a ficha não mostra um título original presumido
      E o total de páginas fica em branco para eu preencher, mesmo se o Google Books informar um total
      E ao buscar o mesmo volume de novo vejo que já está no meu backlog

      Exemplos:
        | situação                                              |
        | a edição não informa ISBN                             |
        | o ISBN não corresponde a nenhuma obra na Open Library |
        | o ISBN aponta para mais de uma obra na Open Library   |

    Cenário: Salvar o progresso sem um total de páginas fornecido pela fonte
      Dado que estou lendo um livro com id próprio do Google Books
      Quando registro a página 40 sem informar o total
      Então a ficha mostra "Página 40"
      E se eu informar o total de 300 páginas, ao reabrir a ficha vejo "Página 40 de 300"

    Cenário: Compartilhar um livro que só o Google Books encontrou
      Dado que concluí um livro com id próprio do Google Books e dei minha nota
      Quando gero o card de story
      Então o card mostra o título e a minha nota
      E se a capa não estiver disponível, o card usa o bloco de livro

  Regra: o mesmo livro encontrado nas duas fontes aparece uma vez
    # A comparação pelo texto vale só para a lista. Ela não cria um vínculo permanente entre ids.
    # Entre resultados equivalentes, fica o que já está no backlog ou, se nenhum está, o da Open Library.

    Cenário: O mesmo ISBN em dois formatos
      Dado que a Open Library informa o ISBN de 10 dígitos e o Google Books o equivalente de 13 dígitos
      Quando as duas encontram a mesma edição com títulos diferentes
      Então vejo um resultado só, com o título em português e o id da obra da Open Library
      E o filtro "Livros" e o leitor de tela contam o livro uma vez

    Esquema do Cenário: Comparar os resultados quando o ISBN não resolve
      Dado que o ISBN não permite ligar o livro a uma obra da Open Library
      E as duas fontes têm <comparação>
      Quando busco o livro
      Então vejo <quantidade>

      Exemplos:
        | comparação                                                            | quantidade              |
        | um único par com o mesmo título completo e a mesma autoria            | um livro                |
        | um único par que só difere nas maiúsculas, nos acentos ou nos espaços | um livro                |
        | o mesmo título, mas autores diferentes                                | dois livros             |
        | o mesmo título, mas sem autoria em uma das fontes                     | dois livros             |
        | o mesmo autor, mas volumes diferentes no título                       | dois livros             |
        | mais de uma obra possível para o mesmo título e autoria               | os resultados separados |

    Cenário: Encontrar uma tradução de um livro que já está no backlog
      Dado que tenho "Dune" da Open Library no backlog, na página 40
      E o ISBN de "Duna" do Google Books identifica essa mesma obra
      Quando busco "duna"
      Então vejo um único livro, marcado como "No backlog · Lendo"
      E ele abre a ficha que eu já tinha, com o mesmo id, o título "Dune" e a página 40

    Cenário: Uma ligação descoberta depois não troca o livro que já salvei
      Dado que salvei um volume com id próprio do Google Books
      E agora o ISBN desse volume identifica uma obra da Open Library
      Quando as duas fontes encontram o livro
      Então o único resultado abre a ficha que já salvei, com o mesmo id e progresso

  Regra: a busca de livros continua enquanto uma das fontes responder

    Cenário: A chave de busca fica no servidor
      Dado que a busca no Google Books está configurada
      Quando busco um livro
      Então a chave não aparece nos pedidos do navegador, nas respostas da busca nem nos endereços das capas
      E mesmo se a busca falhar, a chave e o termo buscado ficam fora dos registros de erro

    Esquema do Cenário: Uma fonte de livros continua disponível
      Dado que a Open Library <situação da Open Library>
      E o Google Books <situação do Google Books>
      Quando busco "duna"
      Então vejo o livro encontrado pela fonte disponível
      E o filtro "Livros" continua disponível, sem aviso de falha nem dica de buscar pelo autor

      Exemplos:
        | situação da Open Library | situação do Google Books   |
        | encontra o livro         | está sem chave configurada |
        | encontra o livro         | esgotou a cota             |
        | encontra o livro         | responde com erro          |
        | encontra o livro         | demora mais de 5 segundos  |
        | está fora do ar          | encontra o livro           |

    Cenário: O motivo de uma fonte de livros falhar fica registrado
      Dado que uma das duas fontes de livros falhou ou está sem chave
      Quando busco um livro
      Então a tela continua sem aviso de falha
      E o log do servidor diz qual fonte falhou e por quê

    Cenário: A dica dos livros quando nenhum livro combina com a busca
      Dado que pelo menos uma fonte de livros responde e nenhuma encontra o livro
      Quando a busca termina
      Então vejo "Não achou o livro? Busque pelo título original ou pelo nome do autor."
      E se nenhuma mídia tiver resultados, vejo também "Nenhuma fita nessa prateleira" e a dica de conferir a grafia

    Cenário: Seguir a dica quando a tradução não aparece
      Dado que nenhuma das fontes encontrou o livro pelo título em português e vi a dica dos livros
      Quando busco "Arkady Martine"
      Então vejo o livro "A Memory Called Empire"

  Regra: só aparece o que dá para pôr no backlog
    # Escrita com o Renato em 04/12/2026, depois de ver DLCs, edições repetidas e um trailer na busca.

    Esquema do Cenário: Que tipo de jogo aparece
      Dado que o IGDB tem <registro> com o nome que busquei
      Então <resultado>

      Exemplos:
        | registro                                                                          | resultado                  |
        | um jogo                                                                           | ele aparece                |
        | um remake ou um remaster                                                          | ele aparece                |
        | uma expansão que roda sem o jogo base                                             | ela aparece                |
        | uma versão expandida, como Persona 5 Royal                                        | ela aparece                |
        | uma edição de um jogo (GOTY, Deluxe, de colecionador)                             | só o jogo original aparece |
        | uma DLC ou uma expansão que precisa do jogo base                                  | ela não aparece            |
        | um pacote, um mod, uma versão para outro console, um episódio ou uma atualização | ele não aparece            |

    Esquema do Cenário: Filmes e séries que não são o que parecem
      Dado que o TMDB tem <registro>
      Então <resultado>

      Exemplos:
        | registro                                                   | resultado       |
        | um filme com capa e com avaliações                         | ele aparece     |
        | um filme com capa e sem avaliações, que ainda vai estrear  | ele aparece     |
        | um filme sem capa e com 1 avaliação                        | ele aparece     |
        | um filme sem capa e sem nenhuma avaliação, como um trailer | ele não aparece |
        | um show, uma compilação ou um stand-up, marcado como vídeo | ele não aparece |
        | uma série sem capa e sem nenhuma avaliação                 | ela não aparece |

    Cenário: Cada fonte continua trazendo até 10 resultados
      Dado que o TMDB devolve 20 filmes e 3 deles não aparecem
      Então vejo 10 filmes, e não 7

  Regra: filmes, séries e livros têm a ver com o que busquei
    # Pelo menos uma palavra buscada, de 2 letras ou mais, está no título, no título original, no
    # título de uma edição ou no autor. Começou como "cada palavra", mas assim o "Grande sertão",
    # do Guimarães Rosa, sumia da busca "grande sertão veredas" (Renato, 04/12/2026).
    # Nos jogos a regra não vale: o IGDB acha jogos pelos apelidos.

    Esquema do Cenário: Alguma palavra buscada está no resultado
      Quando busco <termo>
      Então <resultado> <aparece>

      Exemplos:
        | termo             | resultado                                                   | aparece     |
        | "duna"            | o filme "Duna"                                              | aparece     |
        | "dune"            | o filme "Duna", de título original "Dune"                   | aparece     |
        | "duna parte dois" | o filme "Duna: Parte Dois"                                  | aparece     |
        | "duna 2"          | o filme "Duna: Parte Dois", porque o "2" tem 1 letra só     | aparece     |
        | "duna"            | o filme "D'una matinada"                                    | não aparece |
        | "duna"            | o livro "Casa na duna"                                      | aparece     |
        | "duna"            | o livro "Dune", que tem uma edição chamada "Duna"           | aparece     |
        | "herbert"         | o livro "Dune", de Frank Herbert                            | aparece     |
        | "duna herbert"    | o livro "Dune", de Frank Herbert                            | aparece     |
        | "duna"            | o livro "Born a Crime", sem "duna" no título nem no autor   | não aparece |
        | "grande sertão veredas" | o livro "Grande sertão", do Guimarães Rosa            | aparece     |

    Cenário: Nos jogos, vale o que o IGDB acha
      Dado que o IGDB acha um jogo por um apelido, como "gta 5"
      Então o jogo aparece, mesmo sem as palavras buscadas no nome

  Regra: se uma fonte falhar, as outras continuam

    Esquema do Cenário: Nenhuma fonte da mídia responde a tempo
      Dado que <fonte> <problema>
      Quando busco "duna"
      Então vejo os resultados das outras fontes
      E um aviso discreto de que não deu para buscar <mídia> agora, com "Tentar de novo"
      E o filtro de <mídia> aparece como fora do ar

      Exemplos:
        | fonte                    | problema          | mídia           |
        | o TMDB                   | responde com erro | filmes e séries |
        | o IGDB                   | responde com erro | jogos           |
        | as duas fontes de livros | falham            | livros          |

    Cenário: Todas as fontes fora do ar
      Dado que todas as fontes estão fora do ar
      Quando busco "duna"
      Então vejo o aviso de que não deu para buscar agora, com "Tentar de novo"

  Regra: no celular, a lista rola, e o campo e as fitas ficam parados embaixo
    # O layout novo é de 15/12/2026.

    Cenário: Mais resultados na tela
      Dado que estou no celular e busquei "duna"
      Então vejo pelo menos 6 resultados sem rolar a tela

    Cenário: Rolar até o fim
      Dado que estou no celular e a busca trouxe mais resultados do que cabem na tela
      Quando rolo até o fim, com o teclado aberto ou fechado
      Então vejo o último resultado inteiro, acima do campo, que não saiu do lugar

    Esquema do Cenário: Tocar num resultado no celular
      Dado que estou no celular e <título> <situação>
      Quando toco nele
      Então <o que acontece>

      Exemplos:
        | título         | situação                | o que acontece                                 |
        | o livro "Duna" | está no meu backlog     | a ficha dele abre, e o "← Busca" devolve a lista como estava |
        | o filme "Duna" | não está no meu backlog | a página da mídia abre, com "Adicionar ao backlog", e o "← Busca" devolve a lista como estava |

    # Pedido do Renato em 24/12/2026. Até o dia 23, só o "+" respondia num título fora do backlog.
    Cenário: O cartão inteiro é o botão
      Dado que estou no celular e busquei "duna"
      Quando toco em qualquer ponto de um resultado, na capa, no texto ou na faixa do Google Books
      Então o cartão acende na hora, e a página do título abre
      E o "+", a seta do status e o link do Google Books continuam a fazer só o que é deles

    Cenário: Adicionar pela página da mídia
      Dado que abri a página de um título que não está no meu backlog
      Quando toco em "Adicionar ao backlog"
      Então a ficha dele abre no lugar dela
      E o "← Busca" ainda devolve a lista como estava
      E a seta ao lado do botão adiciona já com outro status, como na lista (QL-03)
      E o que der XP comemora antes de a ficha abrir

    Cenário: A página da mídia não abre
      Dado que a fonte do título não responde
      Quando toco no resultado
      Então vejo que não deu para abrir, com "Tentar de novo" e o "← Busca"

    # Achado na revisão de 24/12/2026: o Next mostrava a tela dele, branca e em inglês.
    Cenário: Um endereço errado ou uma página que quebra
      Quando abro um endereço que não existe, ou uma tela quebra
      Então vejo o que houve em português, com a cara do app e uma saída

    Cenário: Filtrar, buscar na hora e fechar no celular
      Dado que estou no celular e busquei "duna"
      Então os filtros têm o "Tudo" e as quatro mídias, com as quantidades
      E a tecla de buscar do teclado busca na hora e guarda o teclado
      E o botão de fechar volta à tela de onde abri a Busca

  Regra: no computador, a Busca é uma página, com a lista à esquerda e a prévia à direita
    # Decidido em 15/12/2026. Até aqui, os resultados desciam da barra num painel flutuante.

    Cenário: O campo da barra abre a página
      Dado que estou no computador, em qualquer tela
      Quando clico no campo de busca, digito nele ou aperto Enter
      Então a página da Busca abre, com o foco no campo
      E só passar pelo campo com o Tab não troca de tela

    Cenário: A prévia segue o mouse parado e o teclado
      Dado que busquei "duna"
      Então a prévia mostra o primeiro resultado
      E ela troca quando o mouse para sobre outro resultado ou o foco chega a ele
      E não troca quando o mouse só atravessa a lista

    Esquema do Cenário: Escolher um resultado, com um clique ou com o Enter
      # A ficha só existe para o que já está no backlog.
      Dado que <título> <situação>
      Quando escolho esse resultado
      Então <o que acontece>

      Exemplos:
        | título         | situação                     | o que acontece                                               |
        | o livro "Duna" | está no meu backlog          | a ficha dele abre                                            |
        | o filme "Duna" | não está no meu backlog      | ele fica preso na prévia, mesmo com o mouse sobre outro      |

    Cenário: Andar pelos resultados com o teclado
      Dado que busquei "duna"
      Então as setas andam do campo para a lista e pela lista
      E o Enter no campo só busca na hora, sem adicionar nem abrir nada
      E o Esc na lista volta ao campo, e no campo fecha a Busca

    Cenário: Filtrar no computador
      Dado que busquei "duna"
      Quando escolho "Livros"
      Então vejo só os livros, e as quantidades dos filtros continuam as da busca inteira
      E o "Tudo" volta a mostrar todos

    Cenário: Voltar da ficha e fechar a Busca
      Dado que filtrei a busca e abri a ficha de um resultado
      Quando escolho "← Busca"
      Então a Busca está com o mesmo termo, o filtro, a posição e o foco
      E, ao fechar, volto à tela de onde abri a Busca, ou ao Início se cheguei pelo endereço

  Regra: mudar o que busco tira da tela os resultados de antes
    # Até 15/12/2026, eles continuavam clicáveis até a busca nova responder, e dava para adicionar
    # o título errado. Vale no celular e no computador.

    Cenário: Trocar o termo com resultados na tela
      Dado que busquei "matrix" e vejo os resultados
      Quando troco o campo para "duna"
      Então os resultados de "matrix" somem na hora, e o filtro volta para todos
      E uma resposta atrasada de "matrix" não aparece

  Regra: a busca funciona com o leitor de tela

    Cenário: Quantos resultados
      Quando busco "duna"
      Então o leitor de tela anuncia quantas fitas foram encontradas
