# language: pt
Funcionalidade: Fichas das obras
  Como pessoa que organiza o backlog
  Quero retomar uma obra e guardar minhas impressões na mesma tela

  Cenário: Abrir uma ficha salva
    Dado que abri pelo Início, Busca ou Backlog uma obra minha
    Então vejo a capa, o título, a mídia, o coração, a nota do público e a situação da obra
    E posso expandir os dados disponíveis no catálogo e abrir o trailer, se houver
    E a falha do catálogo não me impede de atualizar a obra

  Cenário: Dados próprios de cada mídia
    Dado que comecei uma obra
    Então no filme posso registrar o local da sessão
    E na série posso ver o progresso de cada temporada
    E no livro posso registrar o formato e ver quanto falta quando há dados suficientes
    E no jogo não há campanha, horas jogadas, dificuldade, plataforma pessoal nem missão

  Cenário: Diário privado neste navegador
    Dado que abri uma ficha na minha conta
    Quando guardo uma memória, uma citação ou uma anotação com data e contexto
    Então posso reler, editar e excluir com confirmação ao voltar no mesmo navegador
    E a ficha de outra obra ou conta não mostra o registro
    E o histórico reúne mudanças confirmadas e registros da obra
    E uma falha ao guardar não fecha o editor nem informa sucesso
    E o diário não muda XP, conquistas, progresso nem o card de compartilhamento
