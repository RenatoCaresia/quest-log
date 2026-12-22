# language: pt
Funcionalidade: Adicionar amigos pelo Início

  Cenário: Descobrir sem sair do feed
    Dado que estou na aba Amigos
    Quando toco em Adicionar amigos
    Então posso alternar entre Descobrir, Amigos e Pedidos
    E tenho acesso à privacidade e aos bloqueios

  Cenário: Organizar pedidos de amizade
    Quando recebo ou envio um pedido
    Então posso aceitar ou recusar os recebidos e cancelar os enviados
    E a amizade só começa após o aceite

  Cenário: Abrir um convite
    Quando abro um link ou leio o QR Code
    Então o Quest Log me pede para entrar se necessário
    E posso escolher enviar um pedido sem iniciar uma amizade automaticamente
