# language: pt
Funcionalidade: Avaliações públicas nas fichas das quatro mídias
  Cenário: Ler antes de adicionar
    Dado um filme, uma série, um jogo ou um livro
    Quando abro o endereço público sem sessão
    Então vejo a ficha, as avaliações, as respostas e as notas da comunidade
    Mas preciso entrar para publicar, curtir ou denunciar
    E não vejo o diário, a nota pessoal, o status nem o progresso de ninguém

  Cenário: Publicar e corrigir
    Quando publico uma opinião, uma nota de meia a cinco estrelas ou ambas
    Então minha avaliação aparece na obra e no meu cartão público com um link próprio
    E posso editar ou excluir minha publicação sem mexer no diário
    E nada do que já estava salvo vira uma publicação

  # Quem lê o quê, no editor e em Minha conta: docs/features/ql-12-minha-conta.feature (26/12/2026).
  Cenário: Descobrir avaliações
    Quando vejo todas, encontro primeiro minha avaliação e as dos amigos aceitos
    Então também posso filtrar por amigos, populares ou recentes
    E a distribuição pública é separada da nota da fonte externa

  Cenário: Conversar
    Quando abro uma avaliação posso curtir, comentar e responder
    Então posso revisar e excluir apenas o que escrevi
    E preciso tocar para revelar um spoiler, inclusive nas respostas
    E a denúncia oculta a mensagem para mim e fica registrada para moderação
    E o bloqueio impede a interação entre as contas autenticadas

  Cenário: Voltar do cadastro para a obra
    Dado que pedi para escrever uma avaliação antes de entrar
    Quando crio uma conta e confirmo o e-mail até em outro aparelho
    Então terminar ou pular o primeiro acesso me devolve à obra com o editor aberto
    E nada é publicado sem a minha confirmação
    E se vim de uma conversa ou de um perfil público volto ao mesmo lugar

  Cenário: Fechar o editor sem perder a avaliação
    Quando tento fechar com alterações pelo botão, pela área externa ou por Escape
    Então posso continuar escrevendo, guardar nesta aba ou descartar
    E ao reabrir na mesma aba e conta recupero texto, nota e spoiler desta obra
    E uma falha ao publicar mantém o rascunho
    Mas publicar com sucesso ou descartar limpa o rascunho
    E sair sem alterações não pede confirmação
