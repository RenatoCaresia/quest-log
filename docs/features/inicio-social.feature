# language: pt
Funcionalidade: Atividade dos amigos no Início
  # Regras aprovadas por Renato em 21/12/2026. A estreia é só em testes.
  Cenário: Usar o app sozinho
    Quando abro o Início
    Então vejo "Meu início" sem o resumo do Perfil
    E não há convite, notificação ou painel social vazio

  Cenário: Uma amizade depende do aceite
    Dado que encontrei outra pessoa pelo @usuário
    Quando envio um pedido
    Então nenhum de nós vê as atividades do outro até o aceite
    E depois do aceite só aparecem as novas atividades compartilhadas
    E nem o e-mail, nem o diário, nem as páginas ou episódios exatos aparecem

  Cenário: Ver uma obra no feed
    Dado que um amigo compartilhou uma atividade nova
    Quando abro Amigos no celular
    Então só a fita Início permanece ativa e posso filtrar a lista
    E posso adicionar a obra ao meu backlog com o status escolhido
    E o comentário com spoiler só aparece ao tocar em "Mostrar spoiler"

  Cenário: Escolher a visibilidade
    Quando escolho "Só eu"
    Então meus amigos deixam de ver as minhas atividades
    E o que fiz em privado não aparece quando volto a compartilhar

  Cenário: Indicação entre amigos
    Quando indico uma obra para um amigo
    Então só ele recebe a mensagem
    E ele pode dispensar a indicação ou adicionar a obra

  Cenário: Encerrar o contato
    Quando bloqueio uma pessoa
    Então a amizade termina e nenhum de nós pode interagir com o outro
    E desbloquear não restaura a amizade
