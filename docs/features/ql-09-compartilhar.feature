# language: pt
# Critérios da QL-09, escritos com o Renato em 14/12/2026. O desenho do card é o wireframe 08
# (docs/wireframes.md); as decisões estão em docs/backlog/QL-09.md.

Funcionalidade: Compartilhar uma conclusão nos stories
  Como pessoa que acompanha o que vê, joga e lê
  Quero gerar um card do que concluí
  Para mostrar aos amigos o que terminei

  Contexto:
    Dado que entrei no Quest Log

  Regra: o Compartilhar fica na ficha de todo item concluído

    Cenário: Compartilhar logo depois de concluir
      Dado que estou na ficha de Interestelar, assistindo
      Quando marco como assistido
      Então vejo "Filme concluído", o XP e o botão "Compartilhar nos stories"

    Cenário: Compartilhar uma conclusão antiga
      Dado que concluí Interestelar no mês passado
      Quando abro a ficha de Interestelar
      Então vejo o botão "Compartilhar nos stories"

    Esquema do Cenário: Só o concluído tem o Compartilhar
      Dado que Interestelar está em "<status>"
      Quando abro a ficha de Interestelar
      Então o botão "Compartilhar nos stories" <aparece>

      Exemplos:
        | status       | aparece     |
        | Quero        | não aparece |
        | Em andamento | não aparece |
        | Pausado      | não aparece |
        | Abandonado   | não aparece |
        | Concluído    | aparece     |

    Cenário: Desmarcar a conclusão tira o Compartilhar
      Dado que Interestelar está concluído
      Quando desmarco a conclusão
      Então o botão "Compartilhar nos stories" some da ficha

  Regra: no celular, o card abre o menu de compartilhar; no computador, ele é baixado

    Cenário: No celular
      Dado que estou no celular, na ficha de Interestelar concluído
      Quando toco em "Compartilhar nos stories"
      Então o menu de compartilhar do aparelho abre com a imagem do card
      E dali escolho o Instagram, ou outro app

    Cenário: Desistir no menu do celular
      Dado que abri o menu de compartilhar do aparelho
      Quando fecho o menu sem escolher nada
      Então continuo na ficha, sem nenhum aviso

    Cenário: O celular que não compartilha imagens
      Dado que estou num celular cujo navegador não compartilha imagens
      Quando toco em "Compartilhar nos stories"
      Então o card é baixado, como no computador

    Cenário: No computador
      Dado que estou no computador, na ficha de Interestelar concluído
      Quando clico em "Baixar o card do story"
      Então baixo "quest-log-interestelar.png"

    Cenário: Enquanto o card é gerado
      Quando toco em "Compartilhar nos stories"
      Então o botão mostra "Gerando o card…" até a imagem chegar
      E não aceita um segundo toque

    Cenário: O card não foi gerado
      Dado que o servidor não respondeu
      Quando toco em "Compartilhar nos stories"
      Então vejo "Não deu para gerar o card agora. Tente de novo."
      E o botão volta a funcionar

  Regra: o card mostra a conclusão, sem XP, porque quem vê o story não usa o app

    Cenário: O card de um filme com capa e nota
      Dado que concluí Interestelar com a nota 4,5
      Quando gero o card
      Então vejo uma imagem vertical de 1080 × 1920
      E vejo, de cima para baixo, o logo do Quest Log, a capa, "Filme concluído" na cor dos filmes, "Interestelar" e 4 estrelas e meia
      E não vejo XP, nível, nem o nome de quem compartilha

    Esquema do Cenário: O selo de cada mídia
      Dado que concluí um <midia>
      Quando gero o card
      Então vejo "<selo>" na cor <cor>

      Exemplos:
        | midia | selo             | cor        |
        | filme | Filme concluído  | dos filmes |
        | série | Série concluída  | das séries |
        | jogo  | Jogo concluído   | dos jogos  |
        | livro | Livro concluído  | dos livros |

    Cenário: Sem capa
      Dado que Interestelar não tem capa na fonte
      Quando gero o card
      Então vejo, no lugar da capa, um bloco na cor dos filmes com o desenho da claquete

    Cenário: Sem nota
      Dado que concluí Interestelar sem dar nota
      Quando gero o card
      Então o card não mostra estrelas
      E o resto do card fica igual

    Esquema do Cenário: As estrelas da nota
      Dado que concluí Interestelar com a nota <nota>
      Quando gero o card
      Então vejo <estrelas>

      Exemplos:
        | nota | estrelas                           |
        | 0,5  | meia estrela e 4 apagadas          |
        | 3    | 3 estrelas e 2 apagadas            |
        | 4,5  | 4 estrelas e meia                  |
        | 5    | 5 estrelas                         |

    Cenário: Um título longo
      Dado que concluí "Star Wars: Episódio V – O Império Contra-Ataca"
      Quando gero o card
      Então o título quebra em até 3 linhas, e o que passar termina em "…"

  Regra: a conquista que a conclusão desbloqueou entra no card só logo depois de concluir

    Cenário: Compartilhar logo depois da conclusão que desbloqueou uma conquista
      Dado que tenho 9 filmes concluídos
      Quando concluo Interestelar e toco em "Compartilhar nos stories" no resultado
      Então o card mostra "Conquista desbloqueada", "Cinéfilo I" e "Concluir 10 filmes"

    Cenário: A conclusão que desbloqueou duas conquistas
      Dado que a conclusão de Interestelar, o 10º filme e o 3º item em 7 dias, desbloqueou o Maratonista e o Cinéfilo I
      Quando compartilho logo depois de concluir
      Então o card mostra só o Cinéfilo I, a última na ordem das regras do jogo

    Cenário: Compartilhar depois, de uma ficha aberta de novo
      Dado que a conclusão de Interestelar desbloqueou o Cinéfilo I
      E que saí da ficha
      Quando abro a ficha de novo e compartilho
      Então o card não mostra conquista

    Cenário: A conclusão sem conquista
      Dado que a conclusão de Interestelar não desbloqueou nenhuma conquista
      Quando compartilho logo depois de concluir
      Então o card não mostra conquista

  Regra: só eu gero o card dos meus itens

    Cenário: O card do item de outra pessoa
      Dado que Ana concluiu Interestelar
      Quando peço o card de Interestelar de Ana
      Então não recebo o card

    Cenário: O card de um item que não está concluído
      Dado que Interestelar está em andamento
      Quando peço o card de Interestelar pelo endereço
      Então não recebo o card

  Regra: o botão é acessível

    Cenário: O leitor de tela
      Quando o leitor de tela passa pelo botão no celular
      Então ele ouve "Compartilhar nos stories"
      E, enquanto o card é gerado, ouve "Gerando o card…"
