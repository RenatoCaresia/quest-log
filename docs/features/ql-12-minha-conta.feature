# language: pt
# Aprovado pelo Renato em 17/12/2026. Vem do item 8 do documento de ajustes de UX (prioridade alta, pela
# LGPD). As decisões estão em docs/backlog/QL-12.md. A senha e o e-mail seguem as regras de
# docs/features/ql-01-conta.feature.
#
# Três ajustes feitos ao escrever o código, depois da aprovação, para o Renato conferir na prévia:
# a troca de e-mail pede o link dos dois e-mails, como o Supabase já protege; os outros aparelhos saem
# da conta quando o app abre de novo neles; e quem não descobriu nenhuma conquista não lê essa palavra.
#
# Desde 21/12/2026, o nome e o avatar saem de Minha conta e vão para o "Editar perfil" do cartão, no
# Perfil (docs/features/ql-13-perfil.feature). As regras do nome e do avatar continuam as mesmas; muda
# onde se mexe neles e que tudo grava junto, no "Salvar" da janela.

Funcionalidade: Minha conta
  Como dono dos meus dados
  Quero corrigir, baixar e apagar o que o Quest Log guarda de mim
  Para decidir o que fica com o app, sem pedir a ninguém

  Contexto:
    Dado que entrei com "ana@email.com"

  # ---------- Primeira fatia: e-mail, senha, baixar e excluir ----------

  Regra: a conta se acha pelo Perfil

    Cenário: Abrir a minha conta
      Quando abro o Perfil
      Então vejo "Minha conta" depois dos números, com o meu e-mail
      E, ao tocar, abro a página com o e-mail, a senha, os meus dados e, por último, "Excluir minha conta"

  Regra: o e-mail novo só vale depois de confirmado nos dois endereços

    Cenário: Pedir a troca
      Quando informo "ana.nova@email.com" e a minha senha de agora
      Então vejo que um link foi enviado para "ana.nova@email.com" e outro para "ana@email.com"
      E cada mensagem mostra "ana.nova@email.com" e a opção "Confirmar neste endereço" mesmo sem imagens
      E continuo entrando com "ana@email.com" até abrir os dois

    Cenário: Abrir só um dos links
      Dado que pedi a troca para "ana.nova@email.com"
      Quando abro o link de um dos e-mails
      Então vejo que falta abrir o do outro, e nada muda ainda

    Cenário: Confirmar a troca
      Dado que já abri o link de um dos e-mails
      Quando abro o do outro
      Então a minha conta passa a ser "ana.nova@email.com", com o mesmo backlog e o mesmo XP
      E "ana@email.com" não entra mais

    Esquema do Cenário: O que impede a troca
      Quando informo "<email>" e a senha <senha>
      Então nada muda, e vejo "<aviso>"

      Exemplos:
        | email              | senha  | aviso                           |
        | ana                | certa  | Esse e-mail não parece certo.   |
        | ana@email.com      | certa  | Esse já é o seu e-mail.         |
        | bruno@email.com    | certa  | Esse e-mail já tem conta.       |
        | ana.nova@email.com | errada | A senha de agora não confere.   |

  Regra: trocar a senha pede a de agora

    Esquema do Cenário: A senha nova segue a regra do cadastro
      Quando informo a senha de agora, certa, e uma nova de <tamanho> caracteres
      Então a senha <resultado>

      Exemplos:
        | tamanho | resultado |
        | 7       | não muda  |
        | 8       | muda      |
        | 9       | muda      |

    Cenário: Senha de agora errada
      Quando informo uma senha de agora errada
      Então a senha não muda, e vejo "A senha de agora não confere."

    Cenário: Os outros aparelhos saem
      Dado que estou com a conta aberta no celular e no computador
      Quando troco a senha pelo computador
      Então continuo no computador, e o celular pede para entrar quando o app abre de novo

  Regra: dá para baixar tudo o que o app guarda de mim

    Cenário: Baixar os meus dados
      Quando escolho "Baixar meus dados"
      Então recebo o arquivo "quest-log-meus-dados-2026-12-17.json"
      E ele tem o e-mail, o dia em que criei a conta, os títulos com o status, as datas, a nota, o favorito e o progresso, o XP, as quests, as metas e as conquistas que eu descobri

    Cenário: O arquivo não conta segredos nem dados de outra pessoa
      Dado que existem conquistas que ainda não descobri
      Quando baixo os meus dados
      Então o arquivo não fala nelas, nem em quantas são
      E só tem dados da minha conta

    Cenário: Quem não descobriu nenhuma conquista
      Dado que não descobri nenhuma conquista
      Quando baixo os meus dados
      Então a palavra "conquistas" não aparece no arquivo

    Cenário: Sem conexão
      Quando escolho "Baixar meus dados" sem conexão
      Então vejo "Não deu para baixar agora. Tente de novo."

  Regra: excluir a conta diz o que se perde e não acontece sem querer

    Cenário: O que se perde
      Dado que tenho 48 títulos, 3 quests, 2 metas e 71.500 XP
      Quando escolho "Excluir minha conta"
      Então leio que os 48 títulos, as notas, o progresso, as quests, as metas, as conquistas e os 71.500 XP somem para sempre
      E vejo "Baixar meus dados" antes de continuar
      # Sem nenhuma conquista descoberta, o aviso não fala nelas (docs/features/ql-06-conquistas.feature).

    Esquema do Cenário: A confirmação por escrito
      Dado que abri "Excluir minha conta" e informei a minha senha
      Quando escrevo "<texto>" na confirmação
      Então o botão "Excluir para sempre" fica <estado>

      Exemplos:
        | texto     | estado    |
        |           | desligado |
        | EXCLUI    | desligado |
        | EXCLUIR   | ligado    |
        | excluir   | ligado    |
        | EXCLUIR ! | desligado |

    Cenário: Desistir
      Dado que abri "Excluir minha conta"
      Quando escolho "Cancelar", aperto Esc ou toco fora
      Então nada é apagado, e o foco volta ao botão

    Cenário: Senha errada
      Quando confirmo a exclusão com a senha errada
      Então nada é apagado, e vejo "A senha de agora não confere."

    Cenário: Excluir
      Quando confirmo a exclusão com a senha certa
      Então vou para a tela de entrar e vejo "Sua conta foi excluída."
      E nenhum dado meu fica nas tabelas do app
      E os outros aparelhos que estavam com a conta aberta pedem para entrar quando o app abre de novo

    Cenário: Voltar depois de excluir
      Dado que excluí a conta de "ana@email.com"
      Quando me cadastro de novo com esse e-mail
      Então começo do zero, com a confirmação do e-mail e o primeiro acesso

    Cenário: A exclusão falhou
      Quando confirmo, e o banco não responde
      Então vejo "Não deu para excluir agora. Nada foi apagado."
      E tudo continua como estava

    Cenário: Ninguém exclui a conta de outra pessoa
      Quando alguém tenta excluir a conta da Ana sem ser a Ana
      Então nada é apagado

  # ---------- Quem vê o quê (26/12/2026, item 03 da revisão para o beta) ----------

  Regra: sei quem vê o quê, antes de publicar

    Cenário: Escrever uma avaliação
      Quando abro "Escrever avaliação"
      Então leio que qualquer pessoa, mesmo sem conta, lê a avaliação e vê o meu cartão
      E que os meus amigos veem as notas e as conclusões que deixei em Privacidade
      E que só eu leio o meu diário
      E "Publicar avaliação" continua na tela de um celular de 390 × 844, sem rolar

    Cenário: Ver o meu cartão antes de publicar
      Dado que comecei a escrever uma avaliação
      Quando toco em "Ver meu cartão"
      Então vejo o cartão como um visitante o recebe, sem a minha foto, o meu fundo próprio nem o título que escolhi
      E, ao fechar, volto para o que estava escrevendo

    Cenário: Conferir em Minha conta
      Quando abro Minha conta
      Então "Quem vê o quê" diz o que está aberto para qualquer pessoa, para os meus amigos e só para mim
      E a parte dos amigos acompanha o que escolhi em Privacidade, com o caminho para mudar
      E, sem nada publicado, leio que nada está aberto ainda

    Cenário: Achar e apagar o que publiquei
      Dado que publiquei avaliações e comentários
      Quando toco em "O que publiquei"
      Então vejo cada um com a obra, o tipo e o dia, do mais novo para o mais antigo
      E, ao tocar, abro a conversa na obra, onde edito ou excluo
      E, se eu excluir e voltar, a lista já está sem ela, com a janela fechada

  # ---------- Segunda fatia: nome e avatar (no cartão do Perfil desde 21/12/2026) ----------

  Regra: o nome é opcional

    Esquema do Cenário: O tamanho do nome
      Quando salvo um nome de <tamanho> caracteres, sem contar os espaços das pontas
      Então <resultado>

      Exemplos:
        | tamanho | resultado                                              |
        | 0       | fico sem nome, e o app usa a inicial do e-mail         |
        | 1       | o nome é salvo                                         |
        | 39      | o nome é salvo                                         |
        | 40      | o nome é salvo                                         |
        | 41      | nada muda, e vejo "O nome tem no máximo 40 caracteres." |

    Cenário: Onde o nome aparece
      Quando salvo o nome "Ana" no "Editar perfil"
      Então o cartão do Perfil mostra "Ana", e a barra do computador, a inicial "A"
      # Desde 22/12/2026, com os amigos e as avaliações públicas, outras pessoas também o veem: a regra
      # "sei quem vê o quê", abaixo, diz quem.

  Regra: o avatar é um desenho do app, e não uma foto

    Cenário: Escolher o avatar
      Quando escolho um dos desenhos no "Editar perfil"
      Então ele aparece na hora na prévia do cartão
      E, depois do "Salvar", no cartão e na barra do computador, no lugar da inicial

    Cenário: O avatar não foi salvo
      Dado que estou sem conexão
      Quando escolho um dos desenhos e toco em "Salvar"
      Então a janela continua aberta com o que escolhi, e vejo "Não deu para salvar agora. Tente de novo."

    Cenário: Voltar para a inicial
      Dado que escolhi um desenho
      Quando escolho "Inicial" e salvo
      Então o cartão e a barra voltam a mostrar a inicial
