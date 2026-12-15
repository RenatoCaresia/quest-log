# language: pt
# Critérios da QL-03, escritos com o Renato em 03/12/2026.
# Mudar o status, filtrar e favoritar são da QL-04; os 3 primeiros itens do primeiro acesso são da S2-01.

Funcionalidade: Adicionar um resultado da busca ao meu backlog
  Como pessoa montando o meu backlog
  Quero guardar o que encontrei na busca
  Para lembrar o que quero ver, jogar ou ler

  Contexto:
    Dado que entrei no Quest Log

  Regra: o que eu adiciono entra como "Quero"

    Cenário: Adicionar um resultado da busca
      Dado que busquei "duna"
      Quando adiciono o filme "Duna", de 2021
      Então ele entra no meu backlog com o status "Quero"
      E o resultado troca o botão "Adicionar" pelo selo "No backlog · Quero"
      E vejo o aviso "Duna entrou no backlog como Quero." com um atalho para o backlog

  Regra: dá para desfazer um toque sem querer, enquanto o aviso está na tela

    Cenário: Desfazer logo depois de adicionar
      Dado que acabei de adicionar o filme "Duna"
      Quando escolho "Desfazer" no aviso
      Então "Duna" sai do meu backlog
      E o resultado volta a mostrar o botão "Adicionar"

    Cenário: O aviso fica 5 segundos na tela
      Dado que acabei de adicionar o filme "Duna"
      Quando passam 5 segundos sem eu fazer nada
      Então o aviso some, e "Duna" continua no meu backlog

  Regra: adicionar não dá XP

    Cenário: Adicionar não muda o XP
      Quando adiciono o filme "Duna"
      Então meu XP não muda

  Regra: cada título entra uma vez só no meu backlog

    Esquema do Cenário: O que já está no backlog mostra o status atual
      Dado que o <titulo> já está no meu backlog como <status>
      Quando busco "duna"
      Então o resultado mostra o selo "No backlog · <selo>" no lugar do botão "Adicionar"
      E tocar no resultado abre a ficha dele (no primeiro acesso, o selo leva ao meu backlog)

      Exemplos:
        | titulo                   | status       | selo       |
        | filme "Duna"             | Quero        | Quero      |
        | livro "Duna"             | Em andamento | Lendo      |
        | série "Duna: A Profecia" | Em andamento | Assistindo |
        | jogo "Dune 2000"         | Pausado      | Pausado    |
        | filme "Duna"             | Concluído    | Concluído  |
        | livro "Duna"             | Abandonado   | Abandonado |

    Cenário: Adicionar duas vezes ao mesmo tempo não duplica
      Quando adiciono o filme "Duna" duas vezes quase ao mesmo tempo, com um toque duplo ou em duas abas
      Então ele aparece uma vez só no meu backlog

    Cenário: O mesmo título em mídias diferentes são itens diferentes
      Quando adiciono o filme "Duna" e o livro "Duna"
      Então os dois estão no meu backlog, cada um com a sua mídia

    Cenário: Buscas diferentes acham o mesmo item
      Dado que adicionei o filme "Duna" buscando "duna"
      Quando busco "dune"
      Então o filme "Duna" mostra o selo "No backlog · Quero"

  Regra: o que eu adicionei aparece na minha lista

    # Até a QL-04, a lista é simples; o visual final do Backlog vem com os filtros e os status.
    Cenário: Ver o item na lista do Backlog
      Dado que adicionei o filme "Duna" e depois o livro "Duna"
      Quando abro o Backlog
      Então vejo os dois, do mais recente para o mais antigo
      E cada um mostra a capa, o título, a mídia e o status

    Esquema do Cenário: O Backlog em cada tela
      # Aprovado pelo Renato em 04/12/2026, junto com a lista compacta da busca. No mesmo dia,
      # o celular passou a mostrar a capa VHS à esquerda, como a do computador. A ordem do texto
      # é de 15/12/2026 (ql-04-backlog.feature, "o card diz primeiro o que importa agora").
      Dado que adicionei o filme "Duna"
      Quando abro o Backlog no <aparelho>
      Então vejo <como>

      Exemplos:
        | aparelho   | como                                                                             |
        | celular    | uma lista com a capa à esquerda e o status, o título, a mídia e a data à direita |
        | computador | uma grade de capas pequenas, com o status, o título e a data embaixo             |

    Cenário: A capa responde ao toque no celular
      Dado que estou no Backlog, no celular
      Quando encosto o dedo num item
      Então a capa sobe um pouco, inclina e clareia, como com o mouse no computador
      E volta para o lugar quando tiro o dedo

    Cenário: O backlog vazio convida a buscar
      Dado que ainda não adicionei nada
      Quando abro o Backlog
      Então vejo o aviso de que a prateleira está vazia e um atalho para a Busca

  Regra: o meu backlog é só meu

    Cenário: Outra pessoa não vê o meu backlog
      Dado que a Ana adicionou o filme "Duna"
      Quando o Bruno abre o backlog dele
      Então "Duna" não aparece para ele

    Cenário: Ninguém adiciona no backlog de outra pessoa
      Quando alguém tenta gravar um item no backlog da Ana sem ser a Ana
      Então nada é gravado

  Regra: adicionar funciona do mesmo jeito no celular e no computador

    Cenário: No celular, adicionar pela lista
      Dado que estou no celular e busquei "duna"
      Quando toco em "Adicionar" no filme "Duna"
      Então ele entra no meu backlog, o selo dá um pulinho e o celular vibra de leve, onde o aparelho deixa

    Cenário: No computador, adicionar só com o teclado
      Dado que estou no computador e busquei "duna"
      Quando o "Adicionar" do filme "Duna" está em foco e aperto Enter
      Então ele entra no meu backlog e a Busca continua aberta
      E o foco fica na linha do filme "Duna"

    Cenário: No computador, adicionar pela prévia e desfazer
      Dado que estou no computador e a prévia mostra o filme "Duna"
      Quando escolho "Adicionar ao backlog"
      Então ele entra como Quero, na lista e na prévia, que passa a ter o "Abrir ficha"
      E, ao escolher "Desfazer", o foco volta para o "Adicionar" dele

    Cenário: O leitor de tela sabe o que aconteceu
      Quando adiciono o filme "Duna"
      Então o leitor de tela anuncia "Duna entrou no backlog como Quero."
      E o resultado passa a se chamar "Duna, filme, 2021, no backlog · Quero: abrir a ficha"

  Regra: uma falha ao adicionar não passa em silêncio

    Cenário: Sem conexão na hora de adicionar
      Dado que estou sem conexão
      Quando adiciono o filme "Duna"
      Então vejo o aviso "Não deu para adicionar agora." com "Tentar de novo"
      E o resultado continua com o botão "Adicionar"
