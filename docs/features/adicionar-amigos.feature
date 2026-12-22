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

  Cenário: Buscar pelo nome ou parte do @
    Dado que as duas contas têm @ e não há bloqueio entre elas
    Quando busco pelo nome sem acento ou por parte do @
    Então vejo nome, @ e avatar padrão, sem imagens pessoais ou dados privados
    E nunca apareço na minha própria busca

  Cenário: Sugerir amizades em comum
    Dado que eu e outra conta temos uma amizade aceita com a mesma pessoa
    Quando abro Descobrir
    Então vejo a sugestão com o número de amigos em comum
    E ao abrir o cartão vejo quais dos meus amigos temos em comum
    Mas a sugestão desaparece se já houver um pedido ou amizade entre nós

  Cenário: Proteger o bloqueio
    Dado que uma das contas bloqueou a outra
    Então elas não se encontram na busca, sugestões, detalhes ou convite
