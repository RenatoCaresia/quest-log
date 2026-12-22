# language: pt
# Aprovado pelo Renato em 21/12/2026. A referência do visual é a proposta navegável, aprovada no mesmo dia.
# As decisões estão em docs/backlog/QL-13.md.
#
# Este arquivo tem só a parte 1, o cartão e os favoritos. Os cenários das outras partes entram antes de
# cada uma. O nível, o título e o XP seguem docs/regras-do-jogo.md.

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

  Regra: por enquanto, só aparecem os itens livres

    # Os itens que se desbloqueiam entram na parte 4, depois de a lista ser decidida.
    Esquema do Cenário: O que dá para escolher
      Quando abro a parte "<parte>" de "Editar perfil"
      Então posso escolher entre <itens>
      E nenhum item trancado aparece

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

    Cenário: Outra pessoa não abre a minha imagem
      Quando alguém sem a minha conta tenta abrir, trocar ou apagar a minha imagem
      Então não consegue

    Cenário: Os meus dados e a exclusão
      Dado que importei um avatar e um fundo
      Quando baixo os meus dados
      Então as duas imagens vêm junto
      E, quando excluo a conta, elas somem com o resto
