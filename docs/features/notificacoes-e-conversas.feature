# language: pt
Funcionalidade: Notificações e conversas em Amigos

  Cenário: Abrir o sino
    Dado que recebi pedidos, aceites, indicações, curtidas, comentários ou respostas
    Quando abro as notificações em Amigos
    Então vejo as interações agrupadas por atividade e tipo, com as mais novas primeiro
    E posso ver só as não lidas ou marcar todas as exibidas como lidas
    E o Início individual continua sem o sino

  Cenário: Responder ao comentário de um amigo
    Dado que um amigo comentou uma atividade minha
    Quando respondo ao comentário e marco um spoiler
    Então o amigo vê a resposta na mesma conversa sem o texto do spoiler na prévia
    E cada autor só pode excluir os próprios comentários
    E posso curtir e descurtir comentários de amigos

  Cenário: Mudar o status da obra
    Quando mudo o status de uma obra que já gerou uma conversa
    Então a atividade anterior sai do feed e a conversa permanece acessível aos participantes autorizados
    E uma amizade encerrada ou uma atividade privada não dá acesso à conversa antiga

  Cenário: Escolher os avisos
    Quando desativo um tipo de aviso ou silencio uma conversa
    Então o sino não sinaliza esses avisos
    E posso rever a conversa e reativar os avisos


  Cenário: Baixar os dados da minha conta
    Quando baixo meus dados
    Então recebo minhas preferências, leituras, conversas silenciadas, curtidas em comentários e os comentários que escrevi
    E a cópia não contém textos escritos por outras pessoas
