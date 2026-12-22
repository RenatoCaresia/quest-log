# language: pt
Funcionalidade: Quests em conjunto

  Cenário: Começar em grupo
    Dado que tenho até duas quests em conjunto em andamento ou reservadas
    Quando convido de um a cinco amigos para uma quest de 1 a 90 dias
    Então cada pessoa escolhe participar
    E só quem criou pode iniciar depois de pelo menos um aceite
    E o grupo é fechado no início, sem alterar as vagas individuais

  Cenário: Cumprir o objetivo
    Quando uma pessoa conclui uma obra pela primeira vez dentro do prazo
    Então a cooperativa soma as contribuições até a meta
    E na mesma obra cada integrante precisa concluí-la
    E cada pessoa ganha metade do XP base das próprias contribuições só quando o grupo termina
    E sair antes da conclusão retira as contribuições sem penalidade
    E desfazer uma conclusão ajusta o bônus da quest

  Cenário: Respeitar a privacidade
    Então a conversa só abre para quem aceitou, com spoiler oculto e opção de silenciar
    E itens privados, progresso exato e diário não são compartilhados
    E a comemoração só aparece no feed com o consentimento de todos
    E bloqueios impedem contato pelo grupo
