# language: pt
# Aprovado pelo Renato em 21/12/2026. A referência do visual é a proposta navegável, aprovada no mesmo dia.
# As decisões estão em docs/backlog/QL-13.md.
#
# Este arquivo tem a parte 1, o cartão e os favoritos, e a parte 2, Atualmente e Minha trajetória, de
# 22/12/2026, aprovada no mesmo dia, e a parte 3, metas e quests, conquistas e histórico, escrita em
# 22/12/2026 e aprovada no mesmo dia. Os cenários das outras partes entram antes de cada uma. O nível, o título e o XP seguem docs/regras-do-jogo.md.

Funcionalidade: O perfil completo
  Como quem guarda filmes, séries, livros e jogos
  Quero um perfil com o meu cartão e as obras de que mais gosto
  Para me reconhecer nele

  Contexto:
    Dado que entrei com "ana@email.com"

  # ---------- Fatia 1: o cartão ----------

  Regra: o cartão é a primeira coisa do Perfil

    Cenário: O cartão preenchido
      Dado que o meu nome é "Ana Lima", o nome de usuário é "analima" e a biografia é "Leio o livro antes do filme."
      E que criei a conta em 3 de março de 2024 e tenho 126.600 XP
      Quando abro o Perfil
      Então vejo, no cartão, o avatar, o fundo, "Ana Lima", "@analima", a biografia e "No Quest Log desde 3 de março de 2024"
      E vejo o nível 16, "Veterano", "126.600 XP no total" e "Faltam 9.400 XP para o nível 17", com a barra
      E vejo "Editar perfil"

    Cenário: O cartão de quem acabou de chegar
      Dado que criei a conta hoje e não preenchi nada
      Quando abro o Perfil
      Então vejo "Seu perfil" no lugar do nome, a inicial do e-mail no avatar, o fundo "Fita virgem" e "No Quest Log desde hoje"
      E vejo "Escrever uma biografia curta", que abre "Editar perfil"
      E não vejo o "@" nem o meu e-mail no cartão

    Esquema do Cenário: O dia em que entrei é o do fuso da minha conta
      Dado que a minha conta está no fuso de São Paulo e foi criada em 3 de março de 2024, às <hora> UTC
      Quando abro o Perfil
      Então vejo "No Quest Log desde <dia>"

      Exemplos:
        | hora     | dia                |
        | 02:59:59 | 2 de março de 2024 |
        | 03:00:00 | 3 de março de 2024 |

    Cenário: A ordem do Perfil
      Dado que já descobri uma conquista
      Quando abro o Perfil
      Então vejo, de cima para baixo, o cartão, os favoritos, as conquistas, os números e o caminho para "Minha conta"
      E o nível aparece só no cartão

    Cenário: O leitor de tela ouve o mesmo que se vê
      Dado que tenho 126.600 XP
      Quando o leitor de tela passa pelo nível no cartão
      Então ele ouve "Nível 16, Veterano, 126.600 XP no total" e quanto falta para o nível 17

  Regra: editar mostra a prévia, e só salvar muda o cartão

    Cenário: Ver antes de salvar
      Quando abro "Editar perfil" e mudo o nome, a biografia, o avatar, o fundo e a moldura
      Então a prévia ao lado muda a cada escolha
      E o meu cartão continua como estava

    Cenário: Salvar
      Dado que mudei o nome e o avatar em "Editar perfil"
      Quando salvo
      Então a janela fecha, e o cartão e a barra do computador mostram o nome e o avatar novos
      E vejo "Perfil atualizado."

    Cenário: Cancelar
      Dado que mudei o cartão em "Editar perfil"
      Quando escolho "Cancelar" ou aperto Esc
      Então nada muda, e o foco volta para "Editar perfil"

    Cenário: Não deu para salvar
      Dado que mudei a biografia e fiquei sem conexão
      Quando salvo
      Então a janela continua aberta, com tudo o que escrevi, e vejo "Não deu para salvar agora. Tente de novo."
      E o meu cartão continua como estava

    Cenário: O nome e o avatar têm um lugar só
      Quando abro "Minha conta"
      Então vejo o e-mail, a senha, os meus dados e a exclusão
      E não vejo mais o nome nem o avatar, que ficam em "Editar perfil"

  Regra: o nome de usuário é opcional e só de uma pessoa

    Esquema do Cenário: O formato
      Quando salvo o nome de usuário "<usuario>"
      Então <resultado>

      Exemplos:
        | usuario               | resultado                                                               |
        |                       | fico sem nome de usuário                                                |
        | an                    | nada muda, e vejo "De 3 a 20 letras minúsculas, números ou _."           |
        | ana                   | ele é salvo                                                             |
        | ana_lima_2024_filmes  | ele é salvo, com os 20 caracteres                                       |
        | ana_lima_2024_filmes1 | não cabe: o campo para em 20 caracteres                                 |
        | AnaLima               | ele é salvo como "analima"                                              |
        | ana.lima              | nada muda, e vejo "De 3 a 20 letras minúsculas, números ou _."           |
        | joão                  | nada muda, e vejo "De 3 a 20 letras minúsculas, números ou _."           |

    Esquema do Cenário: Um nome que não está livre
      Dado que "bruno" é o nome de usuário de outra pessoa
      Quando salvo o nome de usuário "<usuario>"
      Então nada muda, e vejo "Este nome de usuário já tem dono."

      Exemplos:
        | usuario   |
        | bruno     |
        | Bruno     |
        | astralyze |
        | admin     |

    Cenário: Duas pessoas escolhem o mesmo ao mesmo tempo
      Dado que "cinefila" está livre
      Quando duas pessoas salvam "cinefila" ao mesmo tempo
      Então uma fica com ele, e a outra vê "Este nome de usuário já tem dono."

    Cenário: Trocar
      Dado que o meu nome de usuário é "analima"
      Quando troco para "ana_filmes"
      Então o cartão mostra "@ana_filmes"
      E "analima" fica livre para outra pessoa

  Regra: a biografia é curta

    Esquema do Cenário: O tamanho da biografia
      Quando salvo uma biografia de <tamanho> caracteres, sem contar os espaços das pontas
      Então <resultado>

      Exemplos:
        | tamanho | resultado                                       |
        | 0       | fico sem biografia                              |
        | 1       | ela é salva                                     |
        | 119     | ela é salva                                     |
        | 120     | ela é salva                                     |
        | 121     | não cabe: o campo para em 120 caracteres         |

    Cenário: Quantas letras sobram
      Quando escrevo 76 caracteres na biografia
      Então vejo "44 letras sobrando"

  Regra: os itens livres são de todos, desde o começo

    # Os que se ganham aparecem depois deles, com as regras da parte 4, fatia 9.
    Esquema do Cenário: O que dá para escolher
      Quando abro a parte "<parte>" de "Editar perfil"
      Então posso escolher entre <itens>

      Exemplos:
        | parte   | itens                                                                        |
        | Avatar  | a inicial, a claquete, a televisão, o controle, o livro, o coração e a estrela |
        | Fundo   | "Fita virgem" e "Telhados"                                                   |
        | Moldura | "Simples" e "Quatro cores"                                                   |

  Regra: o cartão é só meu

    Cenário: Outra pessoa não vê nem muda o meu cartão
      Quando outra pessoa tenta ler ou mudar o meu cartão, mesmo sem usar a tela
      Então ela não recebe nada, e nada muda

    Cenário: Os meus dados levam o cartão
      Quando baixo os meus dados
      Então o arquivo tem o nome de usuário, a biografia, o avatar, o fundo e a moldura

  # ---------- Fatia 2: os favoritos ----------

  Regra: até seis obras, de qualquer mídia, na ordem que eu quiser

    Cenário: A prateleira
      Dado que escolhi dois filmes, uma série, dois livros e um jogo como favoritos
      Quando abro o Perfil
      Então vejo as seis capas em "Meus favoritos", na ordem que eu dei, cada uma com a mídia e o título
      E tocar numa capa abre a ficha da obra
      E uma obra sem capa mostra o símbolo da mídia no lugar

    Esquema do Cenário: Quantos lugares sobram
      Dado que tenho <quantos> favoritos
      Quando abro o Perfil
      Então <convite>

      Exemplos:
        | quantos | convite                                                                                                      |
        | 0       | vejo "Escolher o primeiro" e "Seis lugares para o que mais marcou você: filme, série, livro ou jogo."          |
        | 1       | vejo "Escolher mais um" no segundo lugar                                                                     |
        | 5       | vejo "Escolher mais um" no sexto lugar                                                                       |
        | 6       | não vejo mais o convite                                                                                      |

    Cenário: O que dá para escolher
      Dado que tenho Duna concluído, Matrix concluído e com o coração, Ruptura em andamento e com o coração e O Hobbit em Quero
      Quando vou escolher um favorito
      Então vejo Matrix e Ruptura em "Com o coração", e Duna em "Outras que você concluiu"
      E não vejo O Hobbit nem as obras que já estão entre os seis

    Cenário: Procurar entre as minhas obras
      Dado que concluí "Órbita Zero"
      Quando vou escolher um favorito e procuro "orbita"
      Então vejo "Órbita Zero"
      E, se eu procurar "xyz", vejo "Nenhuma obra sua com “xyz”."

    Cenário: Ainda não há o que escolher
      Dado que não concluí nenhuma obra nem marquei nenhum coração
      Quando vou escolher um favorito
      Então leio que os favoritos saem das obras que concluí ou marquei com o coração
      E posso ir para a Busca

    Cenário: Escolher
      Dado que tenho 3 favoritos
      Quando escolho Matrix
      Então ele entra na hora no quarto lugar
      E continua lá quando recarrego a página

  Regra: arrumar troca a ordem e tira, com o dedo, o mouse ou o teclado

    Cenário: Mudar a ordem arrastando
      Dado que os meus favoritos são Matrix, Duna e Ruptura, nesta ordem
      Quando toco em "Arrumar" e arrasto Ruptura para o primeiro lugar
      Então a ordem fica Ruptura, Matrix e Duna, e continua assim quando recarrego a página

    Cenário: Mudar a ordem com as setas
      Dado que os meus favoritos são Matrix, Duna e Ruptura, nesta ordem
      Quando toco em "Arrumar" e levo Matrix para a direita
      Então a ordem fica Duna, Matrix e Ruptura
      E o leitor de tela ouve "Matrix: lugar 2 de 3."

    Cenário: Tirar
      Dado que os meus favoritos são Matrix, Duna e Ruptura, nesta ordem
      Quando toco em "Arrumar" e tiro Duna
      Então ficam Matrix e Ruptura, sem um buraco no meio
      E Duna continua no backlog, com a nota e o coração como estavam

    Cenário: Não deu para salvar
      Dado que fiquei sem conexão
      Quando mudo a ordem, escolho ou tiro um favorito
      Então a prateleira volta a como estava, e vejo "Não deu para salvar os favoritos agora. Tente de novo."

  Regra: os seis e o coração são escolhas separadas

    Esquema do Cenário: O que mexe nos seis
      Dado que Matrix está concluído, com o coração, e é um dos meus seis favoritos
      Quando <acao>
      Então Matrix <resultado>

      Exemplos:
        | acao                              | resultado                                          |
        | tiro o coração de Matrix          | continua entre os seis                             |
        | desmarco a conclusão de Matrix    | continua entre os seis                             |
        | tiro Matrix do backlog            | sai dos seis, e os outros ocupam o lugar dele       |

    Cenário: Escolher não liga o coração
      Dado que Duna está concluído, sem o coração
      Quando escolho Duna como favorito
      Então Duna continua sem o coração

    Cenário: Arrumar o perfil não dá XP
      Quando preencho o cartão e escolho os seis favoritos
      Então o meu XP não muda

  Regra: o banco também garante os seis

    Esquema do Cenário: O que o banco recusa, mesmo sem a tela
      Dado que tenho seis favoritos
      Quando peço ao banco para gravar <pedido>
      Então ele recusa, e os meus favoritos continuam como estavam

      Exemplos:
        | pedido                             |
        | sete obras                         |
        | a mesma obra em dois lugares       |
        | uma obra do backlog de outra pessoa |

    Cenário: Os meus dados levam os favoritos
      Quando baixo os meus dados
      Então o arquivo tem os meus favoritos, na ordem

  # ---------- Fatia 3: as imagens próprias ----------

  Regra: posso usar uma imagem minha no avatar e no fundo

    Cenário: Importar e enquadrar
      Quando importo uma foto para o avatar, arrasto e aumento o zoom
      Então a prévia mostra só o pedaço que escolhi
      E, depois de salvar, o cartão e a barra do computador mostram o mesmo pedaço
      # Pelo teclado, as setas movem a imagem, e o zoom é um controle comum.
      # Enquanto a cópia menor fica pronta, o botão diz "Preparando a imagem…" e espera.

    Cenário: O fundo continua legível
      Quando importo uma foto muito clara para o fundo
      Então ela ganha as linhas e a sombra do cartão, e o nome e a biografia continuam legíveis

    Esquema do Cenário: O arquivo
      Quando escolho <arquivo>
      Então <resultado>

      Exemplos:
        | arquivo                              | resultado                                                      |
        | um JPG, PNG ou WebP de 5 MB exatos   | a imagem aparece na prévia                                     |
        | um JPG com um byte a mais que 5 MB   | nada muda, e vejo "A imagem passa de 5 MB. Escolha uma menor." |
        | um PDF                               | nada muda, e vejo "Escolha uma imagem JPG, PNG ou WebP."       |
        | um PDF com o nome trocado para .jpg  | nada muda, e vejo "Não foi possível abrir esta imagem. Tente outra." |

    Cenário: A foto não leva a localização
      Dado que a foto guarda o lugar onde foi tirada
      Quando importo a foto e salvo
      Então o app guarda uma cópia menor, sem o lugar, e o arquivo original não sai do aparelho

  Regra: a imagem é só minha, e eu apago quando quiser

    Cenário: Voltar para um desenho
      Dado que uso uma imagem minha no avatar
      Quando escolho o desenho da claquete e salvo
      Então o cartão mostra a claquete
      E a minha imagem continua entre as opções, para eu usar de novo

    Cenário: Apagar a imagem
      Dado que uso uma imagem minha no avatar
      Quando escolho "Apagar imagem" e salvo
      Então o avatar volta para a inicial, e a imagem some do app

    Cenário: Trocar de imagem
      Dado que uso uma imagem minha no fundo
      Quando importo outra e salvo
      Então o fundo mostra a nova, e a antiga some do app

    # Quem mais vê a imagem está em "As fotos que os outros veem" (23/12/2026).
    Cenário: Outra pessoa não troca nem apaga a minha imagem
      Quando alguém sem a minha conta tenta trocar ou apagar a minha imagem, ou abrir uma que não pode ver
      Então não consegue

    Cenário: Os meus dados e a exclusão
      Dado que importei um avatar e um fundo
      Quando baixo os meus dados
      Então as duas imagens vêm junto
      E, quando excluo a conta, elas somem com o resto

  # ---------- Parte 2 · Fatia 4: Atualmente ----------
  # Decidido pelo Renato em 22/12/2026: até quatro obras, como no Início; cada obra conta uma vez na
  # trajetória, no dia que a pessoa disse. As regras do progresso são as de ql-10-progresso.feature.

  Regra: Atualmente mostra até quatro obras em andamento, da que avançou por último

    Cenário: O que está em andamento
      Dado que tenho, em andamento:
        | obra           | mídia | onde parei                                                |
        | Duna           | livro | página 120 de 605                                         |
        | Ruptura        | série | T2 E5, com 2 temporadas, de 10 e 8 episódios              |
        | Hollow Knight  | jogo  | jogando desde 3 de dezembro, neste ano                    |
      Quando abro o Perfil
      Então vejo, logo abaixo dos favoritos, "Atualmente", com a capa, a mídia e o título de cada uma
      E vejo "Página 120 de 605", com a barra em 19%, e o campo da página
      E vejo "Próximo · T2 E6", com a barra em 83%, e o botão "Marcar T2 E6"
      E vejo "Jogando desde 3 de dezembro" e "Abrir a ficha"

    Esquema do Cenário: Quantas aparecem
      Dado que tenho <quantas> obras em andamento
      Quando abro o Perfil
      Então vejo <aparecem> em "Atualmente", na mesma ordem do Início

      Exemplos:
        | quantas | aparecem |
        | 1       | 1        |
        | 4       | 4        |
        | 5       | 4        |

    Cenário: Ver o resto
      Dado que tenho 5 obras em andamento
      Quando toco em "Ver no Backlog"
      Então abro o Backlog em "Em andamento", com as 5

    Cenário: Abrir a ficha e voltar
      Quando toco na capa de "Duna" em "Atualmente"
      Então abro a ficha dela
      E o "← Perfil" da ficha volta para o Perfil

    Cenário: Nada em andamento
      Dado que não tenho nenhuma obra em andamento
      Quando abro o Perfil
      Então vejo "Nada em andamento por enquanto. Comece uma obra, e o próximo passo dela fica aqui."
      E o botão "Buscar uma obra" abre a Busca, e o "Ver no Backlog" não aparece

  Regra: o próximo passo se registra ali mesmo

    Cenário: Marcar o próximo episódio
      Dado que parei em T2 E5 de "Ruptura", que tem 2 temporadas, de 10 e 8 episódios
      Quando toco em "Marcar T2 E6" no Perfil
      Então vejo na hora "Próximo · T2 E7", com a barra em 88%, e "Salvando…"
      E, com a gravação confirmada, vejo "Salvo" e "Desfazer"
      E a ficha, o Backlog e o Início mostram o mesmo progresso

    Cenário: Salvar a página
      Dado que parei na página 120 de 605 de "Duna"
      Quando toco em "+10" e em "Salvar"
      Então vejo "Página 130 de 605", com a barra em 21%, e "Salvo", com "Desfazer"

    Cenário: Mexer no campo ainda não grava
      Dado que parei na página 120 de 605 de "Duna"
      Quando toco em "+10" e saio do Perfil sem salvar
      Então continuo na página 120

    Cenário: Um livro sem o total de páginas
      Dado que parei na página 40 de um livro sem o total
      Quando salvo a página 55
      Então vejo "Página 55", sem a barra

    Cenário: Uma série sem os episódios na fonte
      Dado que parei em T1 E3 de uma série sem os episódios no TMDB
      Quando abro o Perfil
      Então vejo "Último visto · T1 E3" e "Abrir a ficha", porque o próximo não é conhecido

    Cenário: Desfazer
      Dado que marquei T2 E6 de "Ruptura" no Perfil
      Quando toco em "Desfazer"
      Então volto para "Próximo · T2 E6"
      E os episódios vistos no ano voltam ao que eram

    Cenário: A gravação falhou
      Dado que parei em T2 E5 de "Ruptura"
      Quando toco em "Marcar T2 E6" e o servidor não responde
      Então a obra volta para "Próximo · T2 E6", com o aviso de que não salvou
      E posso tentar de novo

    Cenário: A ordem não muda enquanto mexo
      Dado que "Duna" é a terceira de "Atualmente"
      Quando salvo a página dela
      Então ela continua no mesmo lugar
      E, na próxima vez que abro o Perfil, ela é a primeira

    Cenário: O progresso não dá XP
      Quando marco um episódio e salvo uma página no Perfil
      Então o XP do cartão não muda

    # Como na Busca (QL-03): a descoberta abre por cima da tela em que a pessoa está.
    Cenário: Um episódio que traz uma descoberta
      Dado que o próximo episódio me dá uma conquista
      Quando marco esse episódio no Perfil
      Então a cena da conquista abre por cima do Perfil, igual à da ficha
      E, quando ela fecha, o XP do cartão já conta o prêmio

  Regra: terminar uma obra continua na ficha

    Esquema do Cenário: Perto do fim
      Dado que tenho <obra>, em andamento
      Quando abro o Perfil
      Então vejo <resultado>

      Exemplos:
        | obra                                                     | resultado                                  |
        | uma série em T2 E6, com 8 episódios na última temporada  | "Marcar T2 E7"                             |
        | uma série em T2 E7, com 8 episódios na última temporada  | "Terminar na ficha", sem marcar o T2 E8    |
        | uma série em T2 E8, o último episódio                    | "Terminar na ficha"                        |
        | um filme, "Assistindo"                                   | "Abrir a ficha"                            |

    Esquema do Cenário: Valores-limite da página no Perfil
      Dado que parei na página 590 de 605 de "Duna"
      Quando informo a página <pagina>
      Então <resultado>

      Exemplos:
        | pagina | resultado                                               |
        | 0      | não consigo salvar                                      |
        | 1      | posso salvar                                            |
        | 604    | posso salvar                                            |
        | 605    | o "Salvar" dá lugar a "Terminar na ficha"               |
        | 606    | não consigo salvar                                      |

  # ---------- Parte 2 · Fatia 5: Minha trajetória ----------
  # Substitui "Seus números" (ql-08-inicio-e-perfil.feature). O dia é o que a ficha mostra: o que a
  # pessoa disse em "Mudar data" ou, sem ele, o do registro. O XP, as quests e as metas continuam no
  # dia do registro (docs/regras-do-jogo.md).

  Regra: cada obra concluída aparece uma vez, no dia que eu disse

    Esquema do Cenário: Em que mês a obra aparece
      Dado que concluí um filme no app em 22 de dezembro de 2026 e, em "Mudar data", <data>
      Quando abro "Minha trajetória"
      Então ele aparece em <mes>

      Exemplos:
        | data                              | mes               |
        | não mudei nada                    | dezembro de 2026  |
        | escolhi 3 de março de 2024        | março de 2024     |
        | escolhi 31 de dezembro de 2025    | dezembro de 2025  |
        | escolhi 1º de janeiro de 2026     | janeiro de 2026   |

    Cenário: O dia é o do meu fuso
      Dado que estou em São Paulo e concluí um filme às 23h de 31 de dezembro de 2026
      Quando abro "Minha trajetória"
      Então ele aparece em dezembro de 2026

    Cenário: A trajetória e a meta podem contar diferente
      Dado que registrei hoje, em 2026, um livro que terminei em 2024
      Quando abro o Perfil
      Então a trajetória mostra o livro em 2024
      E a meta de livros de 2026 conta esse livro, como hoje

    Cenário: Ver de novo não cria outra fita
      Dado que concluí um filme em 2024 e toquei em "Assisti de novo" em 2026
      Quando abro "Minha trajetória"
      Então ele conta uma vez, em 2024

    Esquema do Cenário: O que entra
      Dado que tenho uma obra em "<status>"
      Quando abro "Minha trajetória"
      Então ela <resultado>

      Exemplos:
        | status       | resultado     |
        | Concluído    | aparece       |
        | Quero        | não aparece   |
        | Em andamento | não aparece   |
        | Pausado      | não aparece   |
        | Abandonado   | não aparece   |

    Cenário: Desmarcar a conclusão
      Dado que um filme aparece em dezembro de 2026
      Quando desmarco a conclusão dele
      Então ele sai da trajetória

  Regra: o resumo é por mídia, desde sempre ou num ano

    Cenário: Desde sempre
      Dado que estamos em 2026 e que concluí:
        | mídia | em 2024 | em 2026 | as notas que dei |
        | filme | 2       | 1       | 4,5, 4 e 3       |
        | série | 1       | 0       | nenhuma          |
        | livro | 0       | 2       | 5 e 4            |
        | jogo  | 1       | 0       | 3,5              |
      E que tenho 120 episódios vistos e 2.400 páginas lidas
      Quando abro o Perfil
      Então vejo, em "Minha trajetória", "Desde sempre" marcado
      E vejo 7 obras concluídas, com nota média 4,0
      E vejo 3 filmes, com "1 em 2026" e nota média 3,8
      E vejo 1 série, com "120 episódios" e "sem nota"
      E vejo 2 livros, com "2.400 páginas" e nota média 4,5
      E vejo 1 jogo, com "0 em 2026" e nota média 3,5

    Cenário: Um ano
      Dado que concluí 2 filmes e 1 série em 2024
      Quando escolho 2024
      Então os totais, as notas e as fitas são só das obras daquele ano

    Cenário: Os anos que aparecem
      Dado que tenho conclusões em 2026, 2024 e 1998
      Quando abro "Minha trajetória"
      Então posso escolher "Desde sempre", 2026, 2024 e 1998, sem os anos vazios

    # As páginas e os episódios continuam no ano em que foram registrados (QL-10): o app não sabe
    # quando foi lida cada página de um livro que já entrou terminado.
    Cenário: Um ano sem páginas registradas
      Dado que terminei um livro em 1998 e só o registrei agora, já concluído
      Quando escolho 1998
      Então vejo 1 livro, com "sem páginas registradas"

    Cenário: Escolher uma mídia
      Dado que estou em 2026
      Quando toco em "Filmes"
      Então as outras fitas se apagam, e o total, a nota média e o mês escolhido são só dos filmes
      E tocar em "Filmes" de novo, ou em "Tudo", volta a mostrar todas as mídias

  Regra: cada obra é uma fita no mês em que terminou

    Cenário: As fitas do mês
      Dado que concluí 2 filmes e 1 livro em março de 2024
      Quando olho para março de 2024
      Então vejo uma pilha com 3 fitas, nas cores das mídias, com a legenda ao lado
      E o leitor de tela ouve "Março de 2024: 2 filmes, 1 livro"

    Cenário: Abrir um mês
      Dado que concluí 2 filmes e 1 livro em março de 2024
      Quando toco em março de 2024
      Então vejo as 3 capas, com o título e a nota de quem tem nota
      E tocar numa capa abre a ficha, que volta para o Perfil

    Cenário: O mês que já vem aberto
      Dado que as minhas últimas conclusões são de outubro de 2026, e estamos em dezembro
      Quando abro "Minha trajetória"
      Então outubro de 2026 vem aberto

    Esquema do Cenário: Os meses sem nada
      Dado que estamos em novembro de 2026 e que não concluí nada em <mes>
      Quando olho para <mes>
      Então <resultado>

      Exemplos:
        | mes              | resultado                                         |
        | maio de 2026     | posso tocar, e vejo "Nenhuma obra neste mês"      |
        | dezembro de 2026 | não dá para tocar, porque ainda não chegou        |

    Esquema do Cenário: Um mês com muitas obras
      Dado que concluí <quantas> obras em março de 2024
      Quando toco em março de 2024
      Então vejo <capas> capas e <resto>

      Exemplos:
        | quantas | capas | resto                 |
        | 12      | 12    | nenhum botão          |
        | 13      | 12    | o botão "Ver mais 1"  |
        | 60      | 12    | o botão "Ver mais 48" |

    Esquema do Cenário: Muitos anos em "Desde sempre"
      Dado que tenho conclusões em <anos> anos
      Quando abro "Minha trajetória"
      Então vejo as fitas <resultado>

      Exemplos:
        | anos | resultado                                                    |
        | 3    | dos 3 anos                                                   |
        | 4    | dos 3 anos mais recentes e o botão "Ver todos os anos"       |

  Regra: "Ver mais números" guarda o detalhe

    Cenário: As minhas notas e o backlog de agora
      Dado que escolhi "Filmes" e 2026
      Quando toco em "Ver mais números"
      Então vejo quantos filmes de 2026 têm cada nota, de 0,5 a 5, e quantos estão sem nota
      E vejo, em "Seu backlog agora", quantos filmes tenho em cada status, de qualquer ano
      E ainda não vejo gêneros, que entram na parte 5

  Regra: a trajetória começa com um convite

    Cenário: Nenhuma conclusão
      Dado que ainda não concluí nada
      Quando abro o Perfil
      Então vejo "Cada obra que você concluir vira uma fita nesta estante, no mês em que ela terminou."
      E não vejo totais zerados

    Cenário: O banco não respondeu
      Quando abro o Perfil e as minhas conclusões não carregam
      Então vejo o título "Minha trajetória" com um aviso, e o resto do Perfil continua

    Cenário: A ordem do Perfil
      Dado que já descobri uma conquista
      Quando abro o Perfil
      Então vejo, de cima para baixo, o cartão, os favoritos, Atualmente, Minha trajetória, as conquistas e Minha conta
      E, no celular, o "Sair" fica no fim

  # ---------- Parte 3 · Fatia 6: Metas e quests ----------
  # A tela de Quests continua sendo o lugar de criar, editar, desistir e apagar. As regras são as de
  # ql-07-quests-e-metas.feature e docs/regras-do-jogo.md.

  Regra: o Perfil mostra as metas e as quests, só para ver

    Cenário: As metas do ano, as quests ativas e as que já completei
      Dado que tenho a meta "Assistir 24 filmes" de 2026, com 18 vistos, e a quest "Concluir 3 jogos em 30 dias" ativa
      E que já completei 5 quests e metas
      Quando abro o Perfil
      Então vejo, em "Metas e quests", "Metas de 2026" com 18 / 24, a barra, 75% e a recompensa
      E vejo, em "Side quests ativas", a quest com o placar, a barra, o prazo e a recompensa
      E vejo, em "Já completadas", as 3 mais recentes, com o dia e o XP de cada uma
      E "Gerenciar" abre a tela de Quests

    Esquema do Cenário: Só aparecem as partes que têm alguma coisa
      Dado que tenho <o que>
      Quando abro o Perfil
      Então vejo, em "Metas e quests", <resultado>

      Exemplos:
        | o que                                      | resultado                               |
        | só uma meta deste ano                      | só "Metas de 2026"                      |
        | só uma quest ativa                         | só "Side quests ativas"                 |
        | só uma quest completada                    | só "Já completadas"                     |
        | só uma meta do ano passado que não bati    | o convite                               |
        | só uma quest que falhou ou de que desisti  | o convite                               |

    Cenário: O convite
      Dado que nunca criei uma meta nem uma quest
      Quando abro o Perfil
      Então vejo "Uma meta para o ano ou uma quest de poucos dias: as duas valem XP quando você completa."
      E "Criar a primeira" abre a tela de Quests

    Cenário: Uma completada que voltou a ficar ativa
      Dado que completei uma quest e depois desmarquei uma das obras dela, com o prazo ainda aberto
      Quando abro o Perfil
      Então ela está em "Side quests ativas", e não em "Já completadas"

    Cenário: O banco não respondeu
      Quando abro o Perfil e as metas e quests não carregam
      Então vejo o título "Metas e quests" com um aviso, e o resto do Perfil continua

  # ---------- Parte 3 · Fatia 7: as conquistas fixadas ----------
  # As conquistas são secretas: nada aqui diz que existem outras, nem quantas são (ql-06-conquistas.feature).
  # Os nomes abaixo são inventados.

  Regra: deixo até três conquistas à vista, das que eu descobri

    Cenário: Ainda não fixei nenhuma
      Dado que descobri 4 conquistas e não fixei nenhuma
      Quando abro o Perfil
      Então vejo, em "Conquistas", a prateleira com "Escolha até três para deixar à vista." e "Fixar conquistas"

    Cenário: Fixar
      Dado que descobri Dois Faróis, Três Portas, Luz Acesa e Maré Cheia
      Quando toco em "Fixar conquistas", marco Três Portas e depois Dois Faróis e salvo
      Então a prateleira mostra Três Portas e Dois Faróis, nessa ordem, com a estrela, o nome e a raridade
      E o botão passa a ser "Trocar as fixadas"
      E tocar numa delas abre o detalhe, com a frase, a data e as obras

    Esquema do Cenário: O limite de três
      Dado que marquei <marcadas> conquistas na janela
      Quando tento marcar mais uma
      Então <resultado>

      Exemplos:
        | marcadas | resultado                                                          |
        | 2        | ela é marcada, e vejo "3 de 3 escolhidas"                          |
        | 3        | ela não pode ser marcada até eu desmarcar outra                    |

    Cenário: Tirar todas
      Dado que tenho 2 conquistas fixadas
      Quando desmarco as duas e salvo
      Então a prateleira volta ao convite

    Cenário: Cancelar não muda nada
      Dado que tenho Três Portas fixada
      Quando abro a janela, marco Luz Acesa e cancelo
      Então a prateleira continua só com Três Portas

    Cenário: Não deu para salvar
      Dado que estou sem internet
      Quando salvo as fixadas
      Então a janela continua aberta, com o que eu marquei e um aviso

    Cenário: Fixar é só arrumação
      Quando fixo uma conquista
      Então não ganho XP, e nenhuma quest, meta ou conquista muda

  Regra: a seção resume o que descobri e leva à sala de troféus

    Cenário: O resumo
      Dado que descobri 4 conquistas, 3 delas em 2026
      Quando abro o Perfil
      Então vejo "4 descobertas, 3 delas em 2026"
      E vejo as quatro raridades, com a quantidade de cada uma, que abrem a sala já filtrada
      E vejo, em "Mais recentes", as 3 últimas, e cada uma abre o detalhe
      E nada diz quantas faltam

    Cenário: Nenhuma deste ano
      Dado que descobri 2 conquistas, todas em 2025, e estamos em 2026
      Quando abro o Perfil
      Então vejo só "2 descobertas", sem falar de 2026

    Cenário: A sala de troféus
      Quando toco em "Sala de troféus"
      Então vejo a coleção de sempre, com o filtro por raridade, agora com esse nome

    Cenário: Ainda não descobri nenhuma
      Dado que não descobri nenhuma conquista
      Quando abro o Perfil
      Então a seção não existe, e nada fala em conquistas, em fixar nem em sala de troféus

  Regra: o banco também garante as fixadas

    Cenário: Só as minhas, e no máximo três
      Quando alguém tenta fixar, direto no banco, uma quarta conquista, a mesma duas vezes, a de outra pessoa ou uma que não descobriu
      Então nada é gravado, e a resposta não diz se a conquista existe

    Cenário: As fixadas são só minhas
      Dado que tenho um amigo no app
      Quando ele abre o meu cartão
      Então ele não vê as minhas conquistas fixadas

    Cenário: Meus dados
      Dado que fixei duas conquistas
      Quando baixo os meus dados
      Então o arquivo traz as duas, na ordem
      E, se eu excluir a conta, elas saem junto

  # ---------- Parte 3 · Fatia 8: o histórico ----------
  # Decidido pelo Renato em 22/12/2026: a obra fica no dia que a pessoa disse, e "Assisti de novo" entra.
  # O histórico é calculado do que existe agora: o que foi desfeito sai dele.

  Regra: o histórico conta os marcos, do mais recente ao mais antigo

    Esquema do Cenário: O que entra
      Quando <o que>
      Então o histórico mostra "<linha>", com "<embaixo>"

      Exemplos:
        | o que                                              | linha                          | embaixo                          |
        | concluo o filme Farol de Sal                       | Farol de Sal                   | Assistiu ao filme                |
        | concluo a série Ilha de Vidro                      | Ilha de Vidro                  | Terminou a série                 |
        | concluo o livro Duna                               | Duna                           | Leu o livro                      |
        | concluo o jogo Hades                               | Hades                          | Finalizou o jogo                 |
        | dou nota a um filme que concluí ontem              | Farol de Sal                   | Deu a nota                       |
        | vejo o filme de novo                               | Farol de Sal                   | Assistiu de novo                 |
        | descubro uma conquista rara                        | Três Portas                    | Conquista Rara                   |
        | chego ao nível 12                                  | Nível 12                       | Subiu de nível · Veterano        |
        | completo uma quest                                 | Concluir 3 jogos em 30 dias    | Quest completada · +3.000 XP     |
        | bato a meta de filmes do ano                       | Assistir 24 filmes em 2026     | Meta alcançada · +6.000 XP       |

    Esquema do Cenário: O que não entra
      Quando <o que>
      Então o histórico não ganha nenhuma linha

      Exemplos:
        | o que                                          |
        | coloco uma obra na lista ou começo uma         |
        | marco um episódio ou salvo uma página          |
        | pauso ou abandono uma obra                     |
        | crio, deixo falhar ou desisto de uma quest     |
        | troco uma nota que eu já tinha dado            |
        | arrumo o cartão, os favoritos ou as fixadas    |

  Regra: cada coisa fica no dia certo

    Esquema do Cenário: O dia da obra é o que eu disse
      Dado que registrei um filme como concluído em 22 de dezembro de 2026
      E que <a data>
      Quando abro o histórico
      Então o filme está em <dia>

      Exemplos:
        | a data                                   | dia                     |
        | não mudei a data                         | 22 de dezembro de 2026  |
        | mudei a data para 10 de março de 2019    | 10 de março de 2019     |

    Cenário: O que o app deu fica no dia em que deu
      Dado que hoje registrei um filme com a data de 10 de março de 2019, e com ele completei uma quest e subi de nível
      Quando abro o histórico
      Então o filme está em 10 de março de 2019, e a quest e o nível estão em "Hoje"

    Esquema do Cenário: A nota e a conclusão
      Dado que a obra está no histórico em 22 de dezembro
      Quando dou a nota 4,5 em <dia da nota>
      Então vejo <resultado>

      Exemplos:
        | dia da nota     | resultado                                                      |
        | 22 de dezembro  | uma linha só, a da conclusão, com a nota                       |
        | 23 de dezembro  | a conclusão no dia 22, sem a nota, e "Deu a nota" no dia 23    |

    Cenário: Trocar a nota
      Dado que dei a nota 4 em 23 de dezembro
      Quando troco para 5 em 26 de dezembro
      Então a linha continua em 23 de dezembro, agora com a nota 5

    Cenário: Os dias têm nome
      Quando abro o histórico
      Então vejo as linhas separadas por dia, com "Hoje", "Ontem" e, antes disso, a data
      E, no mesmo dia, o mais recente vem primeiro, e a obra com a data mudada fica por último, porque não tem hora

  Regra: o que foi desfeito sai do histórico

    Esquema do Cenário: Desfazer
      Dado que <antes> está no histórico
      Quando <desfaço>
      Então a linha sai

      Exemplos:
        | antes                         | desfaço                                             |
        | a conclusão de um filme       | desmarco a conclusão ou tiro o filme do backlog     |
        | uma nota                      | tiro a nota                                         |
        | uma quest completada          | desmarco a obra que a completou                     |
        | o nível 12                    | desmarco uma conclusão e volto ao nível 11          |

    Cenário: A conquista fica
      Dado que uma conquista está no histórico
      Quando desmarco uma das obras dela
      Então ela continua lá, como na sala de troféus

  Regra: no Perfil, os últimos, e o resto numa tela própria

    Esquema do Cenário: A atividade recente
      Dado que o meu histórico tem <linhas> linhas
      Quando abro o Perfil
      Então vejo, em "Atividade recente", <quantas>

      Exemplos:
        | linhas | quantas                                          |
        | 6      | as 6                                             |
        | 7      | as 7                                             |
        | 8      | as 7 mais recentes, e "Histórico completo" abre o resto |

    Esquema do Cenário: O histórico completo
      Dado que o meu histórico tem <linhas> linhas
      Quando abro "Histórico completo"
      Então vejo <quantas>

      Exemplos:
        | linhas | quantas                                    |
        | 24     | as 24, sem botão                           |
        | 25     | 24, e "Ver mais antigos" mostra a outra    |

    Esquema do Cenário: Os filtros
      Quando escolho "<filtro>" no histórico
      Então vejo só <o que>

      Exemplos:
        | filtro          | o que                                                              |
        | Obras           | as conclusões e o que vi, li ou joguei de novo                     |
        | Notas           | as notas, incluindo as que estão na linha da conclusão             |
        | Conquistas      | as conquistas que descobri                                         |
        | Níveis          | os níveis a que cheguei                                            |
        | Metas e quests  | as metas alcançadas e as quests completadas                        |

    Cenário: Um filtro sem nada
      Dado que não dei nenhuma nota
      Quando escolho "Notas"
      Então vejo "Nada aqui ainda."

    Cenário: Sem conquistas, o filtro não existe
      Dado que não descobri nenhuma conquista
      Quando abro o histórico
      Então não há o filtro "Conquistas", e nada fala delas

    Cenário: Ir à ficha e voltar
      Dado que escolhi "Obras" e toquei em "Ver mais antigos"
      Quando toco numa obra e volto da ficha
      Então o histórico está no mesmo filtro e no mesmo ponto

  Regra: o histórico começa no dia em que entrei

    Cenário: Uma conta nova
      Dado que criei a conta hoje e ainda não concluí nada
      Quando abro o Perfil
      Então vejo, em "Hoje", "Você entrou no Quest Log", com "Sua história começa aqui"

    Cenário: Essa linha também tem o dia dela
      Dado que criei a conta em 4 de dezembro e registrei um filme com a data de 2019
      Quando chego ao fim do histórico, em "Tudo"
      Então a linha de quando entrei está em 4 de dezembro, e o filme vem depois dela, em 2019

    Cenário: O banco não respondeu
      Quando abro o Perfil e a atividade não carrega
      Então vejo o título "Atividade recente" com um aviso, e o resto do Perfil continua

  Regra: o Perfil completo tem uma ordem só

    Cenário: A ordem, com a parte 3
      Dado que já descobri uma conquista
      Quando abro o Perfil
      Então vejo, de cima para baixo, o cartão, os favoritos, Atualmente, Minha trajetória, Metas e quests, as conquistas, a atividade recente e Minha conta
      E, no computador, as conquistas e a atividade ficam lado a lado
      E, sem nenhuma conquista, a atividade ocupa a largura toda, sem um vazio ao lado
      E, no celular, o "Sair" fica no fim

  # ---------- Os seis favoritos no cartão que os amigos veem (decidido em 23/12/2026) ----------

  Regra: o amigo vê os seis que eu escolhi, na minha ordem

    Cenário: A prateleira no cartão do amigo
      Dado que Bruno é meu amigo e escolheu Matrix, Duna e Ruptura como favoritos, nesta ordem
      E que ele concluiu Matrix antes da nossa amizade
      Quando abro o cartão de Bruno em Amigos
      Então vejo as três capas em "Favoritos", na ordem dele, cada uma com a mídia e o título

    Cenário: O coração não escolhe por ele
      Dado que Bruno marcou o coração em O Hobbit, que não está entre os seis
      Quando abro o cartão dele
      Então não vejo O Hobbit

    Cenário: Só o que ele escolheu mostrar
      Dado que Bruno deu nota 5 a Matrix e está na metade de Ruptura
      Quando abro o cartão dele
      Então não vejo a nota, o status, o progresso nem as datas das obras

    Cenário: As obras que eu também tenho
      Dado que Duna está no meu backlog e Matrix não está
      Quando abro o cartão de Bruno
      Então leio "No seu backlog também · Duna"
      E tocar em Duna abre a minha ficha
      E tocar em Matrix me deixa adicionar ao meu backlog

    Cenário: Ele não escolheu nenhum
      Dado que Bruno não tem nenhum favorito
      Quando abro o cartão dele
      Então a seção "Favoritos" não aparece

    Cenário: Ele mudou a prateleira
      Dado que Bruno trocou a ordem ou tirou uma obra dos seis
      Quando abro o cartão dele de novo
      Então vejo a prateleira como ela está agora

  Regra: só um amigo vê, e só enquanto eu quiser

    Esquema do Cenário: Quem vê os meus favoritos
      Dado que escolhi seis favoritos
      Quando <situacao>
      Então <resultado>

      Exemplos:
        | situacao                                              | resultado                                                  |
        | um amigo abre o meu cartão                            | ele vê os seis                                             |
        | alguém me acha na busca, nas sugestões ou por convite | essa pessoa não vê nenhum, nem fica sabendo que existem    |
        | um pedido de amizade ainda espera o aceite            | nenhum dos dois vê os favoritos do outro                   |
        | desfazemos a amizade ou um bloqueia o outro           | a pessoa deixa de ver                                      |
        | desmarco "Favoritos do Perfil" em Privacidade         | nenhum amigo vê, e o resto do meu cartão continua          |
        | escolho "Só eu" em Privacidade                        | nenhum amigo vê                                            |
        | desmarco só "Obras iniciadas e concluídas"            | os amigos continuam vendo os seis                          |

    Cenário: A opção já vem marcada
      Dado que nunca mexi na Privacidade
      Quando abro "Privacidade"
      Então "Favoritos do Perfil" está marcado, como os outros grupos

    Cenário: Quem já escondia tudo continua escondido
      Dado que eu já tinha escolhido "Só eu"
      Quando esta mudança chega
      Então os meus amigos continuam sem ver os meus favoritos

    Cenário: Mudar os favoritos não vira atividade
      Quando escolho, tiro ou mudo a ordem dos favoritos
      Então nada aparece em Amigos, e ninguém recebe uma notificação

  Regra: o Perfil conta que os amigos veem

    Esquema do Cenário: O aviso em "Meus favoritos"
      Dado que <situacao>
      Quando abro o Perfil
      Então <aviso>

      Exemplos:
        | situacao                                                       | aviso                                                                    |
        | tenho um amigo, algum favorito e a opção marcada               | leio "Seus amigos veem esta prateleira.", com o caminho para Privacidade |
        | tenho um amigo e a opção marcada, mas nenhum favorito          | não há aviso                                                             |
        | não tenho nenhum amigo                                         | não há aviso                                                             |
        | desmarquei a opção ou escolhi "Só eu"                          | não há aviso                                                             |

    Cenário: Do aviso até a opção
      Dado que leio o aviso em "Meus favoritos"
      Quando toco em "Privacidade"
      Então a janela "Privacidade" abre, com "Favoritos do Perfil" à vista

  # ---------- As fotos que os outros veem (cenários aprovados pelo Renato em 23/12/2026) ----------

  Regra: um amigo vê a minha foto e o meu fundo como eu os enquadrei

    Cenário: A foto no cartão do amigo
      Dado que Bruno é meu amigo, mostra as fotos aos amigos e usa uma foto no avatar e outra no fundo
      Quando abro o cartão dele
      Então vejo as duas, com o enquadramento que ele escolheu e a moldura dele

    Esquema do Cenário: A foto do avatar nos outros lugares
      Dado que Bruno é meu amigo, mostra as fotos aos amigos e usa uma foto no avatar
      Quando vejo Bruno <lugar>
      Então vejo a foto dele, e não a inicial

      Exemplos:
        | lugar                                  |
        | na lista de amigos                     |
        | numa atividade ou numa notificação     |
        | num comentário                         |
        | numa quest em conjunto                 |
        | numa indicação                         |

    Cenário: Só a que está em uso
      Dado que Bruno guardou uma foto, mas o cartão dele usa o avatar Claquete
      Quando abro o cartão dele
      Então vejo a Claquete, e nada diz que existe uma foto

    Cenário: A foto não abre
      Dado que a foto de Bruno não carregou
      Quando vejo Bruno em qualquer lugar
      Então vejo a inicial no lugar da foto e a "Fita virgem" no lugar do fundo

    Cenário: Ele trocou ou apagou a foto
      Dado que Bruno trocou ou apagou a foto
      Quando abro o cartão dele de novo
      Então vejo o cartão como ele está agora, e a foto antiga não abre mais

  Regra: eu escolho quem vê as minhas fotos

    Cenário: As três opções
      Quando abro "Privacidade"
      Então em "Quem vê minhas fotos?" posso escolher "Todo mundo", "Só amigos" ou "Só eu"
      E a escolha vale para a foto do avatar e para a do fundo
      E leio que "Todo mundo" é quem tem conta no Quest Log

    Esquema do Cenário: Quem vê com cada opção
      Dado que uso uma foto no avatar e outra no fundo
      E que escolhi "<escolha>" em "Quem vê minhas fotos?"
      Quando <quem> me vê no app
      Então <resultado>

      Exemplos:
        | escolha    | quem                                                   | resultado                                     |
        | Todo mundo | um amigo                                               | ele vê as duas                                |
        | Todo mundo | alguém na busca, nas sugestões, por convite ou pedido  | essa pessoa vê a foto do avatar               |
        | Todo mundo | alguém da mesma quest em conjunto, que não é meu amigo | essa pessoa vê a foto do avatar               |
        | Todo mundo | alguém que eu bloqueei ou que me bloqueou              | essa pessoa não vê nenhuma                    |
        | Todo mundo | alguém que não entrou no app                           | essa pessoa não vê nenhuma                    |
        | Só amigos  | um amigo                                               | ele vê as duas                                |
        | Só amigos  | alguém na busca, nas sugestões, por convite ou pedido  | essa pessoa vê a minha inicial                |
        | Só amigos  | alguém da mesma quest em conjunto, que não é meu amigo | essa pessoa vê a minha inicial                |
        | Só amigos  | alguém com quem desfiz a amizade                       | essa pessoa volta a ver a minha inicial       |
        | Só eu      | um amigo                                               | ele vê a minha inicial e a "Fita virgem"      |

    Cenário: O fundo continua no cartão
      Dado que escolhi "Todo mundo"
      Quando alguém que não é meu amigo me encontra
      Então vê só a foto do avatar, porque o cartão, com o fundo, continua sendo só dos amigos

    Cenário: Mudar vale na hora
      Dado que escolhi "Todo mundo"
      Quando mudo para "Só eu"
      Então quem abrir ou recarregar uma tela depois disso já não recebe as fotos

    Cenário: Separado da atividade
      Dado que escolhi "Só eu" em "Quem vê minha atividade?"
      Quando olho "Quem vê minhas fotos?"
      Então a escolha das fotos continua como estava

    Cenário: Eu continuo vendo
      Dado que escolhi "Só eu"
      Quando abro o meu Perfil
      Então o meu cartão continua com as fotos

    Esquema do Cenário: Sem usar a tela
      Quando <quem> tenta <tentativa> a minha foto, sem usar a tela
      Então não consegue

      Exemplos:
        | quem                              | tentativa        |
        | alguém que não entrou             | abrir            |
        | alguém que não é meu amigo, com "Só amigos" | abrir  |
        | um amigo, com "Só eu"             | abrir            |
        | outra pessoa, com qualquer opção  | trocar ou apagar |
        | outra pessoa, com qualquer opção  | abrir a que guardei e não uso |

    Cenário: O endereço da foto não conta quem sou
      Quando outra pessoa recebe a minha foto
      Então o endereço dela não traz o meu e-mail nem o identificador da minha conta

    Cenário: Trocar de foto não vira atividade
      Quando importo, troco ou apago uma foto
      Então nada aparece em Amigos, e ninguém recebe uma notificação

  Regra: ninguém passa a mostrar uma foto sem saber

    Esquema do Cenário: O aviso em "Editar perfil"
      Dado que escolhi "<escolha>" e uso uma foto no avatar
      Quando abro a parte "Avatar" de "Editar perfil"
      Então leio "<aviso>", com o caminho para Privacidade

      Exemplos:
        | escolha    | aviso                                             |
        | Todo mundo | Quem tem conta no Quest Log pode ver esta foto.   |
        | Só amigos  | Seus amigos podem ver esta foto.                  |
        | Só eu      | Só você vê esta foto.                             |

    Cenário: Quem nunca tinha importado uma foto
      Dado que eu não tinha nenhuma foto quando esta mudança chegou
      Quando abro "Privacidade"
      Então "Quem vê minhas fotos?" está em "Só amigos"

    Cenário: Quem já tinha uma foto escolhe antes
      Dado que eu já tinha importado uma foto quando esta mudança chegou
      Quando abro o Perfil
      Então leio "Quem pode ver suas fotos?", com "Todo mundo", "Só amigos" e "Só eu"
      E, até eu escolher, só eu vejo
      E, depois de escolher, a pergunta não volta

  Regra: uma foto imprópria pode ser denunciada

    Cenário: Denunciar
      Dado que Bruno é meu amigo e mostra uma foto
      Quando abro o cartão dele, toco em "Denunciar foto" e confirmo
      Então as fotos dele somem para mim em todo lugar, com a inicial e a "Fita virgem"
      E a denúncia fica registrada para análise
      E Bruno não recebe nenhum aviso, e a amizade continua

    Cenário: Denunciar quem não é meu amigo
      Dado que encontrei Caio na busca, e ele mostra a foto para todo mundo
      Quando abro Caio e toco em "Denunciar foto"
      Então acontece o mesmo

    Cenário: Sem foto, sem denúncia
      Dado que o cartão de Bruno usa um desenho e um fundo do app
      Quando abro o cartão dele
      Então "Denunciar foto" não aparece

    Cenário: Uma foto nova
      Dado que denunciei a foto de Bruno
      Quando ele troca por outra
      Então vejo a nova

  Regra: os meus dados e a exclusão levam a escolha

    Cenário: Baixar e excluir
      Quando baixo os meus dados
      Então eles dizem quem pode ver as minhas fotos
      E, quando excluo a conta, as fotos deixam de abrir para todos, e as denúncias que fiz saem com ela

  # ---------- Parte 4: os itens que se desbloqueiam ----------
  # A lista foi aprovada pelo Renato em 23/12/2026 e está em docs/regras-do-jogo.md, "Itens do Perfil".
  # Cenários aprovados no mesmo dia.

  # ---------- Parte 4 · Fatia 9: os itens ----------

  Regra: cada item tem uma condição, e cumpri-la dá o item na hora

    Esquema do Cenário: Os itens de nível
      Dado que nunca passei do nível <antes>
      Quando chego ao nível <nivel>
      Então ganho <itens>

      Exemplos:
        | antes | nivel | itens                               |
        | 2     | 3     | o avatar Fita                       |
        | 4     | 5     | a moldura Carretel                  |
        | 7     | 8     | o fundo Locadora                    |
        | 9     | 10    | a moldura Neon                      |
        | 11    | 12    | o avatar Fantasma                   |
        | 14    | 15    | o fundo Farol                       |
        | 19    | 20    | o fundo Fora do ar e o avatar Foguete |
        | 29    | 30    | a moldura Ouro                      |

    Esquema do Cenário: O limite de um nível
      Dado que ainda não tenho o fundo Locadora, do nível 8
      Quando o meu XP chega a <xp>
      Então <resultado>

      Exemplos:
        | xp     | resultado             |
        | 27.999 | ele continua trancado |
        | 28.000 | ele é meu             |
        | 28.001 | ele é meu             |

    Cenário: Uma ação que passa de mais de um nível
      Dado que estou no nível 2
      Quando uma ação me leva direto ao nível 5
      Então ganho o avatar Fita e a moldura Carretel

    Esquema do Cenário: Os itens de meta anual
      Quando completo uma meta anual de <quantidade> <midia>
      Então <resultado>

      Exemplos:
        | quantidade | midia  | resultado                                               |
        | 11         | filmes | nada se destranca                                       |
        | 12         | filmes | ganho o fundo Sala escura e o título "Primeira Fila"     |
        | 13         | filmes | ganho o fundo Sala escura e o título "Primeira Fila"     |
        | 3          | séries | nada se destranca                                       |
        | 4          | séries | ganho o fundo Barras de cor e o título "Só Mais Um Episódio" |
        | 5          | séries | ganho o fundo Barras de cor e o título "Só Mais Um Episódio" |
        | 3          | livros | nada se destranca                                       |
        | 4          | livros | ganho o fundo Luz de leitura e o título "Rato de Sebo"   |
        | 5          | livros | ganho o fundo Luz de leitura e o título "Rato de Sebo"   |
        | 2          | jogos  | nada se destranca                                       |
        | 3          | jogos  | ganho o fundo Fliperama e o título "Última Ficha"        |
        | 4          | jogos  | ganho o fundo Fliperama e o título "Última Ficha"        |

    Cenário: Passar do mínimo numa meta menor não basta
      Dado que a minha meta de filmes do ano pede 6
      Quando concluo o 12º filme do ano
      Então nada se destranca, porque vale quanto a meta pede

    Esquema do Cenário: Os itens de quests
      Dado que tenho <antes> quests completadas
      Quando completo mais uma, <tipo>
      Então <resultado>

      Exemplos:
        | antes | tipo          | resultado                  |
        | 0     | individual    | ganho a moldura Película   |
        | 0     | em conjunto   | ganho a moldura Película   |
        | 8     | individual    | nada se destranca          |
        | 9     | individual    | ganho o avatar Projetor    |
        | 9     | em conjunto   | ganho o avatar Projetor    |

    Cenário: A mesma quest não conta duas vezes
      Dado que tenho 9 quests completadas
      Quando desmarco uma obra de uma delas e a concluo de novo
      Então continuo com 9 quests completadas, e o avatar Projetor continua trancado

    Cenário: Um item não dá XP
      Quando ganho um item
      Então o meu XP é só o da ação que o destrancou

  Regra: o que ganhei é meu para sempre

    Esquema do Cenário: Desfazer não tira
      Dado que ganhei <item>
      Quando <desfeito>
      Então <item> continua meu, com o dia em que ganhei
      E, se eu cumprir a condição de novo, nada se repete

      Exemplos:
        | item                 | desfeito                                                    |
        | o fundo Locadora     | desmarco obras e volto ao nível 7                           |
        | o fundo Sala escura  | desmarco um filme, e a meta volta a ficar ativa             |
        | a moldura Película   | tiro uma obra do backlog, e a quest volta a ficar ativa     |

    Cenário: Um item em uso continua em uso
      Dado que o meu cartão usa o fundo Locadora
      Quando volto ao nível 7
      Então o cartão continua com ele

    Cenário: Quem já tinha direito
      Dado que já estou no nível 9 e completei uma quest antes de os itens existirem
      Quando os itens chegam
      Então o avatar Fita, a moldura Carretel, o fundo Locadora e a moldura Película já são meus

  Regra: "Editar perfil" mostra o que é meu e o que falta

    Esquema do Cenário: Um item trancado
      Dado que ainda não ganhei <item>
      Quando abro a parte dele em "Editar perfil"
      Então vejo o desenho apagado, um cadeado e "<falta>"
      E não consigo escolher o item
      E o leitor de tela diz o nome, que ele está trancado e o que falta

      Exemplos:
        | item                    | falta                                    |
        | o fundo Locadora        | Chegue ao nível 8                        |
        | o fundo Sala escura     | Complete uma meta de 12 filmes ou mais   |
        | o fundo Fliperama       | Complete uma meta de 3 jogos ou mais     |
        | a moldura Película      | Complete uma quest                       |
        | o avatar Projetor       | Complete 10 quests · 4 de 10             |

    Cenário: A ordem
      Quando abro uma parte de "Editar perfil"
      Então vejo primeiro os itens livres, depois os que ganhei e, por último, os trancados

    Cenário: Usar um item que ganhei
      Dado que ganhei o fundo Locadora
      Quando o escolho e salvo
      Então o meu cartão mostra o fundo, e os amigos também o veem no cartão deles

    Cenário: Nenhuma conquista na lista
      Quando abro "Editar perfil"
      Então nenhum item fala em conquistas

  Regra: o título é uma escolha

    Cenário: Sem escolha, o do nível
      Dado que estou no nível 16 e nunca escolhi um título
      Quando abro o meu cartão
      Então leio "Veterano", e ele muda sozinho quando o do nível mudar

    Cenário: Escolher um título
      Dado que ganhei "Rato de Sebo"
      Quando abro a parte "Título" de "Editar perfil", escolho "Rato de Sebo" e salvo
      Então o meu cartão mostra o nível 16 e "Rato de Sebo", e os amigos veem o mesmo

    Cenário: Voltar ao do nível
      Dado que uso o título "Rato de Sebo"
      Quando escolho "O do meu nível" e salvo
      Então o cartão volta a mostrar "Veterano"

    Cenário: O nível continua com o nome dele
      Dado que uso o título "Rato de Sebo"
      Quando subo de nível
      Então a comemoração, o "Seu nível" do Início e a atividade continuam com o título do nível

  Regra: o banco também garante os itens

    Esquema do Cenário: Sem usar a tela
      Quando tento, sem usar a tela, <tentativa>
      Então nada muda

      Exemplos:
        | tentativa                                       |
        | vestir um fundo, um avatar, uma moldura ou um título que não ganhei |
        | me dar um item                                  |
        | apagar ou mudar o dia de um item que ganhei     |
        | ler os itens de outra pessoa                    |

    Cenário: Os meus dados levam os itens
      Quando baixo os meus dados
      Então eles trazem os itens que ganhei, com o dia de cada um, e o título que uso

  # ---------- Parte 4 · Fatia 10: os avisos ----------

  Regra: ganhar um item aparece na hora

    Cenário: Junto da comemoração
      Quando concluo uma obra, chego ao nível 8 e ganho o fundo Locadora
      Então a comemoração do nível também diz "Novo no seu perfil: fundo Locadora", com o caminho para "Editar perfil"

    Cenário: Mais de um item na mesma ação
      Quando uma ação me dá o fundo Sala escura e o título "Primeira Fila"
      Então vejo uma linha só, com os dois

    Cenário: Um item que veio de um amigo
      Dado que falta a conclusão de um amigo para completarmos uma quest em conjunto
      Quando ele conclui, e eu ganho a moldura Película
      Então, na minha próxima visita ao Início, vejo "Novo no seu perfil: moldura Película", uma vez só

    Cenário: Quem já tinha direito
      Dado que ganhei 4 itens quando eles chegaram ao app
      Quando abro o Início pela primeira vez depois disso
      Então vejo "Você já ganhou 4 itens para o seu perfil", com o caminho para "Editar perfil"
      E, na visita seguinte, o aviso não aparece mais

    Cenário: Do aviso até os itens
      Quando sigo o caminho de um aviso
      Então "Editar perfil" abre na parte do item, com os novos marcados como "Novo"
      E as outras partes com um item novo têm uma marca na aba
      E, quando abro a janela de novo, os que já vi não são mais novos
