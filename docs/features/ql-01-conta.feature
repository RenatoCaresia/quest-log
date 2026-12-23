# language: pt
# Critérios da QL-01, escritos com o Renato em 01/12/2026.

Funcionalidade: Criar conta e entrar
  Como uma pessoa que quer organizar o que vê, joga e lê
  Quero criar uma conta com e-mail e senha
  Para que meu backlog fique salvo em qualquer dispositivo

  Regra: a senha tem no mínimo 8 caracteres, no cadastro e na senha nova

    Esquema do Cenário: Tamanho da senha no cadastro
      Dado que ainda não tenho conta
      Quando me cadastro com uma senha de <tamanho> caracteres
      Então o cadastro é <resultado>

      Exemplos:
        | tamanho | resultado |
        | 7       | recusado  |
        | 8       | aceito    |
        | 9       | aceito    |

  Regra: o primeiro acesso exige confirmar o e-mail

    Cenário: Cadastro pede a confirmação do e-mail
      Dado que ainda não tenho conta
      Quando me cadastro com um e-mail e uma senha válidos
      Então recebo um e-mail de confirmação
      E mesmo sem imagens leio "Sua estante começa aqui." e posso escolher "Confirmar e entrar"
      E vejo um aviso para abrir o link que enviamos

    Cenário: Abrir o link de confirmação já entra no app
      Dado que me cadastrei e recebi o e-mail de confirmação
      Quando abro o link do e-mail
      Então entro no app sem digitar a senha de novo

    Cenário: Entrar sem ter confirmado o e-mail
      Dado que me cadastrei, mas não confirmei o e-mail
      Quando tento entrar
      Então vejo um aviso pedindo para confirmar o e-mail
      E posso pedir um novo e-mail de confirmação

  Regra: Entrar e Criar conta ficam no mesmo lugar da tela

    Cenário: Trocar de aba
      Dado que estou em "Entrar", no computador ou no celular
      Quando toco em "Criar conta"
      Então o cartão, os campos e o botão continuam exatamente no mesmo lugar

    Cenário: O formulário à vista no celular
      Quando abro "Entrar" ou "Criar conta" num celular
      Então vejo o formulário inteiro, com o botão, sem arrastar a tela
      E a apresentação do Quest Log vem depois dele

  Regra: um e-mail tem uma conta só

    Cenário: Cadastro com um e-mail que já tem conta
      Dado que já existe uma conta com o e-mail "renato@email.com"
      Quando tento me cadastrar com esse e-mail
      Então vejo um aviso de que esse e-mail já tem conta
      E posso ir direto para a tela de entrar

  Regra: quem entrou continua logado até sair

    Cenário: Voltar ao app outro dia
      Dado que já entrei no app
      Quando volto ao app outro dia
      Então continuo logado

    Cenário: Sair do app
      Dado que estou logado
      Quando saio do app
      Então volto para a tela de entrar
      E as páginas de dentro do app não abrem mais

  Regra: o erro de login não revela se o e-mail existe

    Esquema do Cenário: Mesma mensagem para e-mail errado e senha errada
      Dado que existe uma conta confirmada com o e-mail "renato@email.com"
      Quando tento entrar com o e-mail "<email>" e uma senha errada
      Então vejo a mensagem "E-mail ou senha incorretos."

      Exemplos:
        | email             |
        | renato@email.com  |
        | ninguem@email.com |

  Regra: quem esqueceu a senha cria uma nova pelo e-mail

    Cenário: Pedir para recuperar a senha
      Dado que tenho uma conta confirmada
      Quando peço para recuperar a senha
      Então recebo um e-mail com um link para criar uma senha nova
      E mesmo sem imagens leio o mínimo de 8 caracteres e posso escolher "Criar nova senha"

    Cenário: Criar uma senha nova pelo link
      Dado que recebi o e-mail de recuperação
      Quando abro o link e crio uma senha nova válida
      Então entro no app
      E a senha antiga não funciona mais

  # S2-01, decidido com o Renato em 05/12/2026. Quem já concluiu um item também não vê
  # o pedido (decidido em 09/12/2026, depois da revisão integrada).
  Regra: o primeiro acesso pode ser pulado e deixa de aparecer ao registrar 3 obras ou uma conclusão

    Esquema do Cenário: Quando o primeiro acesso aparece
      Dado que entrei na minha conta
      E tenho <itens> itens no backlog, <concluidos> deles concluídos
      E <pulei> o primeiro acesso
      Quando vou para o Início
      Então <resultado>

      Exemplos:
        | itens | concluidos | pulei     | resultado                                 |
        | 0     | 0          | não pulei | vejo a primeira locação com estante vazia |
        | 2     | 0          | não pulei | vejo a primeira locação com 2 na estante   |
        | 3     | 0          | não pulei | vejo o Início                             |
        | 4     | 0          | não pulei | vejo o Início                             |
        | 0     | 0          | pulei     | vejo o Início, com um convite para buscar |
        | 1     | 1          | não pulei | vejo o Início                             |
        | 2     | 1          | não pulei | vejo o Início                             |
        | 2     | 2          | não pulei | vejo o Início                             |

    Cenário: Concluir o primeiro item antes de completar os 3
      Dado que tenho 2 itens no backlog, nenhum concluído, e não pulei o primeiro acesso
      Quando concluo um deles pela ficha
      E vou para o Início
      Então vejo o Início, e não o primeiro acesso

    Cenário: Desmarcar a única conclusão traz o pedido de volta
      Dado que tenho 2 itens no backlog, 1 deles concluído, e não pulei o primeiro acesso
      Quando desmarco a conclusão
      E vou para o Início
      Então vejo a primeira locação com 2 na estante

    Cenário: Adicionar os 3 itens
      Dado que estou no primeiro acesso, sem nenhum item
      Quando busco e adiciono 3 títulos
      Então o contador mostra "3 na estante"
      E posso continuar até o Balconista

    Cenário: Pular o primeiro acesso
      Dado que estou no primeiro acesso
      Quando escolho "Agora não"
      Então vou para o Início
      E o primeiro acesso não aparece mais, nem nas próximas entradas

    Cenário: Sair no meio e voltar depois
      Dado que adicionei 2 itens no primeiro acesso e saí do app
      Quando entro de novo
      Então vejo a primeira locação com 2 na estante

  Regra: A primeira locação é opcional

    Cenário: Montar a estante pela primeira vez
      Dado que confirmei minha conta sem obras
      Quando escolho "Começar", meu avatar e um @ disponível
      Então vejo as capas em alta e posso procurar e filtrar as quatro mídias
      E cada escolha confirmada fica no meu backlog, mesmo se eu sair agora
      E posso continuar com qualquer quantidade de obras

    Cenário: Chegar pelo convite e confirmar o e-mail em outra janela
      Dado que abri um convite de amizade sem uma sessão
      Quando crio uma conta e confirmo meu e-mail
      Então posso ver o convite depois de escolher um nome de usuário, mesmo sem adicionar obras
      E posso escolher "Seguir sem convite" para ir direto ao Início
      E ver o convite não envia um pedido nem aceita uma amizade

  Regra: O Balconista encerra a primeira locação uma única vez

    Cenário: Pedir uma indicação da minha lista
      Dado que guardei obras na primeira locação
      Quando continuo com pelo menos uma obra em "Na lista"
      Então vejo "O que combina com hoje?" com mídia, tempo e clima opcionais
      E sem filtros qualquer obra em "Na lista" pode sair
      E posso pedir outra sem repetir até esgotar a seleção ou ajustar os filtros
      E sem combinações posso limpar os filtros

    Cenário: Começar uma indicação
      Quando escolho "Começar" na indicação
      Então só aquela obra passa para "Em andamento" antes de ir ao Início
      E nas próximas entradas o Balconista não volta

    Cenário: Pular a indicação
      Quando pulo nas perguntas ou no resultado
      Então nenhuma obra muda e o Balconista não volta
      E se escolhi ver um convite ainda posso revisá-lo

    Cenário: Sem obras para indicar
      Quando sigo com a estante vazia ou sem obras em "Na lista"
      Então prossigo sem passar pelo Balconista
