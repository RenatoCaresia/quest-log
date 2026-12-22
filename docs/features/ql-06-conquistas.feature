# language: pt
# Critérios das conquistas secretas, aprovados pelo Renato em 16/12/2026. Substituem os das dez
# conquistas de 10/12/2026, que continuam no histórico do Git. O que já vale no app, etapa por etapa,
# está em docs/sprints/sprint-7.md.
#
# O catálogo verdadeiro é privado e nunca entra neste repositório. Aqui e nos testes, tudo é
# inventado: as obras, as conquistas, as datas e as combinações. O catálogo de teste:
#
#   | conquista       | raridade | XP    | condição                                                              |
#   | Luz Acesa       | Incomum  | 500   | ver qualquer filme em 12 de agosto                                    |
#   | Dois Faróis     | Incomum  | 1.000 | os filmes Farol de Zinco e Farol de Sal                               |
#   | Três Portas     | Rara     | 1.500 | o filme Porta Norte, o livro Porta Sul e o jogo Porta Leste           |
#   | Maré Cheia      | Épica    | 2.500 | o livro Maré e o filme Maré                                           |
#   | O Último Farol  | Lendária | 5.000 | a temporada 2 da série Ilha de Vidro, o livro Vidro e o filme Céu de Vidro |

Funcionalidade: Descobrir conquistas secretas
  Como pessoa que acompanha o que vê, joga e lê
  Quero ser surpreendida por conquistas que eu não sabia que existiam
  Para que descobrir um segredo seja um dos momentos mais especiais do Quest Log

  Contexto:
    Dado que entrei no Quest Log

  Regra: nada conta que existe um segredo antes da descoberta

    Cenário: Sem nenhuma descoberta, a seção não existe
      Dado que ainda não descobri nenhuma conquista
      Quando abro o Perfil
      Então não vejo a seção Conquistas, nem um espaço vazio, um zero ou um cadeado no lugar

    Cenário: Nem quem olha por dentro encontra uma pista
      Dado que descobri só Dois Faróis
      Quando olho o HTML, as respostas do servidor e os arquivos do app
      Então não há nome, frase, condição, código nem quantidade das outras conquistas
      E a descoberta que recebo não traz um número que conte quantas existem

    Cenário: Faltar pouco não aparece
      Dado que concluí o filme Porta Norte e o livro Porta Sul
      Quando abro a ficha, o Perfil, a Busca ou o Início
      Então nada diz que falta um jogo

  Regra: as dez conquistas antigas saem, e o XP delas fica

    Esquema do Cenário: As ações antigas não dão mais conquista
      Dado uma conta nova
      Quando <ação>
      Então ganho só <ganho>, sem nenhuma conquista

      Exemplos:
        | ação                                  | ganho                              |
        | concluo o meu primeiro filme          | os 500 XP do filme                 |
        | dou nota ao 10º item                  | os 200 XP da nota                  |
        | abandono um item pela primeira vez    | nada: abandonar não dá XP          |
        | completo a minha primeira side quest  | o XP do item e a recompensa dela   |

    Cenário: Quem já tinha conquistas antigas não perde nada
      Dado que eu tinha duas conquistas antigas, com 1.000 XP, e 4.200 XP no total
      Quando as conquistas secretas chegam
      Então continuo com 4.200 XP e no mesmo nível
      E as antigas não aparecem no Perfil, não contam como descobertas e não dão XP de novo

  Regra: a raridade diz quanto vale, e cada conquista se descobre uma vez só

    Esquema do Cenário: O XP de cada conquista
      Quando descubro <conquista>
      Então ela aparece como <raridade>, com <xp>

      Exemplos:
        | conquista      | raridade | xp        |
        | Luz Acesa      | Incomum  | +500 XP   |
        | Dois Faróis    | Incomum  | +1.000 XP |
        | Três Portas    | Rara     | +1.500 XP |
        | Maré Cheia     | Épica    | +2.500 XP |
        | O Último Farol | Lendária | +5.000 XP |

    Esquema do Cenário: Repetir não dá de novo
      Dado que descobri Dois Faróis, com 1.000 XP
      Quando <repetição>
      Então continuo com uma descoberta de Dois Faróis e 1.000 XP por ela

      Exemplos:
        | repetição                                                    |
        | desmarco Farol de Sal e concluo de novo                      |
        | tiro Farol de Sal do backlog, adiciono e concluo de novo     |
        | a mesma gravação chega duas vezes, ou de duas abas ao mesmo tempo |
        | recarrego a ficha                                            |
        | o histórico é conferido outra vez                            |

    Cenário: A descoberta fica como foi
      Dado que descobri Dois Faróis em 3 de março, com 1.000 XP
      Quando tiro os dois filmes do backlog, ou o catálogo muda o valor dela
      Então ela continua no Perfil, de 3 de março, com 1.000 XP e os dois filmes que a explicam
      E saem só os 500 XP de cada filme tirado

    Cenário: Ou entra tudo, ou nada
      Dado que o banco falha ao gravar o XP de uma descoberta
      Quando concluo o filme que a completaria
      Então nem a descoberta nem o XP dela ficam gravados pela metade

    Cenário: Ninguém escolhe o próprio prêmio
      Dado que chamo o servidor por fora do app
      Quando peço uma conquista, um valor ou a conta de outra pessoa
      Então o banco recusa, e nada muda em conta nenhuma

  Regra: uma combinação pede todas as obras, em qualquer ordem e sem prazo

    Cenário: A última obra completa a combinação
      Dado que concluí o livro Porta Sul em janeiro e o jogo Porta Leste em maio
      Quando concluo o filme Porta Norte em dezembro
      Então descubro Três Portas, com a data de hoje

    Esquema do Cenário: O que não completa
      Dado que já concluí Farol de Zinco
      Quando <ação>
      Então não descubro Dois Faróis

      Exemplos:
        | ação                                                      |
        | adiciono Farol de Sal ao backlog                          |
        | começo, pauso ou abandono Farol de Sal                    |
        | marco Farol de Sal como favorito                          |
        | concluo outro filme com o título parecido                 |
        | concluo outra edição de Farol de Zinco                    |
        | outra pessoa conclui Farol de Sal na conta dela           |

    Cenário: Uma edição equivalente vale pela obra
      Dado que o livro Porta Sul tem duas edições reconhecidas no catálogo
      Quando concluo qualquer uma delas, com as outras duas portas concluídas
      Então descubro Três Portas
      E o detalhe mostra a edição que eu li

    # Decidido pelo Renato em 16/12/2026.
    Cenário: Um volume único vale pelo livro
      Dado que existe um volume único com Porta Sul inteiro
      Quando concluo o volume único, com as outras duas portas concluídas
      Então descubro Três Portas

    # O app já guarda a temporada e o episódio (QL-10); uma temporada termina quando o
    # progresso passa do último episódio dela, ou quando a série é concluída.
    Esquema do Cenário: Uma temporada conta sem a série inteira
      Dado que concluí o livro Vidro e o filme Céu de Vidro
      E que a temporada 2 de Ilha de Vidro tem 8 episódios
      Quando <progresso>
      Então <resultado>

      Exemplos:
        | progresso                    | resultado                |
        | chego ao T2 E7               | nada acontece            |
        | chego ao T2 E8               | descubro O Último Farol  |
        | chego ao T3 E1               | descubro O Último Farol  |
        | concluo a série              | descubro O Último Farol  |

    Cenário: A última obra chega depois da temporada
      Dado que terminei a temporada 2 de Ilha de Vidro e concluí o livro Vidro
      Quando concluo o filme Céu de Vidro
      Então descubro O Último Farol

    Cenário: Voltar o progresso desfaz a temporada, e não a descoberta
      Dado que estou em T2 E8 de Ilha de Vidro, sem O Último Farol
      Quando desfaço e volto para T2 E7
      Então a temporada 2 deixa de contar, até eu terminar de novo
      Mas, se ela já tinha descoberto O Último Farol, a conquista continua comigo

    Cenário: O detalhe diz qual temporada
      Dado que descobri O Último Farol pela temporada 2 de Ilha de Vidro
      Quando toco em "Como desbloqueei?"
      Então vejo "Ilha de Vidro · Temporada 2", Vidro e Céu de Vidro

  Regra: uma data vale no meu fuso, pelo dia em que registrei

    Esquema do Cenário: O dia local, no limite
      Dado que o meu fuso é o de São Paulo
      Quando concluo um filme em <instante>
      Então <resultado>

      Exemplos:
        | instante                  | resultado                             |
        | 12/08 às 02h59 UTC        | nada acontece: aqui ainda é dia 11    |
        | 12/08 às 03h00 UTC        | descubro Luz Acesa                    |
        | 13/08 às 02h59 UTC        | descubro Luz Acesa: aqui ainda é dia 12 |
        | 13/08 às 03h00 UTC        | nada acontece: aqui já é dia 13       |

    Cenário: Mudar de fuso não reescreve o passado
      Dado que concluí um filme em 13/08 às 03h00 UTC, já dia 13 em São Paulo
      Quando viajo, e o meu fuso passa a ser um em que ainda era dia 12
      Então não descubro Luz Acesa por aquele filme

    Cenário: Desmarcar e concluir de novo não cria outra sessão
      Dado que concluí Farol de Sal em maio
      Quando desmarco e concluo de novo em 12 de agosto
      Então não descubro Luz Acesa

    # Decidido pelo Renato em 17/12/2026: vale a primeira vez que a temporada terminou.
    # A Noite do Vidro, só nestes cenários: terminar a temporada 2 de Ilha de Vidro em 12 de agosto.
    Esquema do Cenário: Uma temporada no dia certo
      Dado que <antes>
      Quando chego ao último episódio da temporada 2 em 12 de agosto
      Então <resultado>

      Exemplos:
        | antes                                                           | resultado                    |
        | nunca terminei a temporada 2                                    | descubro A Noite do Vidro    |
        | terminei a temporada 2 em maio, e hoje voltei um episódio       | nada acontece                |
        | marquei sem querer em 11 de agosto e desfiz no mesmo dia        | descubro A Noite do Vidro    |
        | marquei sem querer em 11 de agosto e só desfiz hoje             | nada acontece                |

    Cenário: A série inteira também vale pela temporada
      Quando concluo Ilha de Vidro, ou toco em "Assisti de novo", em 12 de agosto
      Então descubro A Noite do Vidro

    Cenário: Uma temporada não é a série
      Dado que existe uma conquista por ver qualquer série em 12 de agosto
      Quando termino uma temporada nesse dia, sem concluir a série
      Então não descubro essa conquista

  # Novo no app. Hoje não dá para dizer que a pessoa viu de novo.
  Regra: "Assisti de novo" registra uma nova sessão

    Esquema do Cenário: O botão de cada mídia
      Dado um item concluído, da mídia <mídia>
      Então a ficha oferece "<botão>"

      Exemplos:
        | mídia | botão            |
        | filme | Assisti de novo  |
        | série | Assisti de novo  |
        | livro | Li de novo       |
        | jogo  | Joguei de novo   |

    Cenário: Rever na data certa descobre
      Dado que concluí Farol de Sal em maio e ainda não descobri Luz Acesa
      Quando toco em "Assisti de novo" em 12 de agosto
      Então descubro Luz Acesa, com +500 XP
      E não ganho de novo os 500 XP do filme, nem os 200 XP da nota

    Cenário: Rever num dia comum
      Quando toco em "Assisti de novo" num dia sem nada de especial
      Então vejo que a sessão de hoje foi registrada, com "Desfazer", sem XP e sem comemoração

    Cenário: Desfazer a sessão
      Dado que acabei de registrar a sessão de hoje
      Quando toco em "Desfazer"
      Então ela deixa de existir, e posso registrar de novo

    # Decidido pelo Renato em 16/12/2026.
    Esquema do Cenário: A mesma obra conta uma vez por dia
      Dado que <antes>
      Quando toco em "Assisti de novo" em 12 de agosto
      Então <resultado>

      Exemplos:
        | antes                                           | resultado                                    |
        | concluí Farol de Sal em 11 de agosto            | a sessão de hoje entra                       |
        | concluí Farol de Sal hoje, 12 de agosto         | vejo que a sessão de hoje já está registrada |
        | já toquei em "Assisti de novo" hoje             | vejo que a sessão de hoje já está registrada |
        | toquei em "Assisti de novo" em 11 de agosto     | a sessão de hoje entra                       |

    Cenário: Rever não mexe no resto
      Dado que tenho uma quest e uma meta de filmes ativas
      Quando toco em "Assisti de novo"
      Então nenhuma das duas avança, e a data da conclusão continua a mesma

  Regra: concluir, subir de nível e descobrir são uma cena só

    Cenário: Sem descoberta, nada muda
      Quando concluo um filme que não completa segredo nenhum
      Então a comemoração é a de hoje, com o mesmo som e os mesmos tempos

    Cenário: A cena completa
      Dado que tenho 115.000 XP, no nível 15, e só falta Céu de Vidro para O Último Farol
      Quando concluo Céu de Vidro
      Então o selo do filme bate com o som de hoje, e vejo "+500 XP"
      E a barra passa por 115.500, enche em 120.000, e o nível 16 aparece no meio do caminho
      E a barra para em 120.500, com "500 de 16.000 XP" no nível 16
      E a estrela dourada se revela junto com o fim da música
      E a telinha mostra "+5.000 XP" na conquista e "+5.500 XP no total", uma vez só

    Cenário: O último episódio conclui a série e descobre
      Dado que o último episódio da série também termina a temporada que falta para O Último Farol
      Quando confirmo que terminei a série
      Então vejo uma cena só, com o XP da série e o da conquista

    Cenário: Só a temporada descobre
      Dado que falta a temporada 2 de Ilha de Vidro para O Último Farol, e a série continua
      Quando marco o último episódio da temporada 2
      Então a ficha comemora só o XP da conquista, e a série continua em andamento
      E o "Desfazer" do episódio continua ali

    Cenário: Uma música, do começo ao fim
      Quando uma ação me faz concluir, subir de nível e descobrir
      Então o som do nível e o da conquista são partes da mesma frase, no mesmo tom
      E nenhuma melodia toca por cima de outra, e nenhuma é cortada no meio
      E o som comum de prêmio não toca para a conquista

    Cenário: Vários níveis de uma vez
      Dado que a descoberta me leva do nível 2 ao nível 4
      Quando a barra enche
      Então ela passa pelo limite de cada nível, e o tema do nível toca inteiro uma vez só

    Cenário: As quests e as metas vêm antes
      Dado que a conclusão também completa uma quest e uma meta
      Então a barra soma a conclusão, a quest, a meta e, por último, a conquista
      E cada quest e cada meta tem a cena e a música dela antes da conquista (ql-07-quests-e-metas.feature)

    Cenário: O XP é só o desta ação
      Dado que, em outra aba, ganhei 2.000 XP no mesmo instante
      Quando concluo um filme nesta aba
      Então a comemoração desta aba mostra só o que a conclusão daqui deu

    Cenário: A nota dada no meio da cena
      Dado que a cena ainda está acontecendo
      Quando dou a primeira nota
      Então a nota fica gravada, e os 200 XP entram na barra quando a cena termina
      E, se a nota também descobrir algo, a cena continua dali, sem repetir a conclusão

    Esquema do Cenário: Toda ação que grava pode descobrir
      Dado que falta só esta ação para uma conquista
      Quando <ação>
      Então a descoberta aparece e toca do mesmo jeito

      Exemplos:
        | ação                                          |
        | concluo pelo botão da ficha                   |
        | concluo pelas opções de status                |
        | concluo na pergunta do fim do progresso       |
        | dou a primeira nota                           |
        | termino uma temporada pelo progresso          |
        | toco em "Assisti de novo"                     |

  Regra: quanto mais rara, maior a revelação

    # Um som para cada raridade, e a mesma telinha para todas. A estrela tem sempre uma cor
    # só, a da raridade, e o desenho fino, em curvas lisas (Renato, 16/12/2026).
    Esquema do Cenário: A revelação de cada raridade
      Quando descubro uma conquista <raridade>
      Então ela se revela na telinha, no centro, com <destaque>
      E ouço <som>

      Exemplos:
        | raridade | destaque                                                            | som                                 |
        | Incomum  | uma estrela verde, com um pulso curto                               | uma frase curta                     |
        | Rara     | uma estrela azul maior, que acende a cada nota, e uma luz que passa | uma frase curta, só dela            |
        | Épica    | a estrela roxa, um brilho e poucas partículas                       | a composição da Épica               |
        | Lendária | o brilho que cresce e um anel dourado, uma vez só                   | a composição mais marcante de todas |

    Cenário: A telinha da conquista
      Dado que descobri Dois Faróis
      Então a telinha mostra "Conquista desbloqueada", a estrela, a raridade com o XP, o nome, a frase, "Como desbloqueei?" e "Continuar"
      E ela fecha no "Continuar", no X, no Escape ou com um toque fora
      E o segundo toque de quem tocou duas vezes em concluir não a fecha
      E o foco volta para a ficha, onde a primeira nota me espera

    Cenário: Várias de uma vez, uma comemoração só
      Dado que estou em 12 de agosto e só falta Farol de Sal para Dois Faróis
      Quando concluo Farol de Sal
      Então ganho 2.000 XP: 500 do filme, 500 de Luz Acesa e 1.000 de Dois Faróis
      E vejo uma telinha só, com "2 conquistas desbloqueadas" e "+1.500 XP"
      E ela mostra as duas, cada uma com o nome, o XP e a frase, e "Como desbloqueei?" abre as combinações

    Cenário: A mais rara conduz
      Dado que uma ação descobre uma Incomum, uma Rara e uma Lendária
      Então a cena, as cores e o som são os da Lendária
      E a telinha diz que foram 3 conquistas, com a soma do XP e o caminho para ver cada uma

    Cenário: O empate tem sempre a mesma ordem
      Dado que uma ação descobre duas conquistas Épicas
      Então a de maior XP conduz e, no mesmo XP, a ordem do catálogo, que nunca muda sozinha

  Regra: a cena nunca prende ninguém

    Esquema do Cenário: Interromper
      Dado que a cena de O Último Farol está no meio
      Quando <interrupção>
      Então o som que faltava não toca, e a descoberta e o XP continuam gravados
      E voltar à ficha ou ao Perfil mostra tudo pronto, sem tocar nem comemorar de novo

      Exemplos:
        | interrupção                           |
        | fecho a telinha                       |
        | saio da ficha                         |
        | troco de aplicativo                   |

    Cenário: Com o som desligado
      Dado que desliguei o som neste aparelho
      Quando descubro uma conquista
      Então vejo a mesma revelação, em silêncio

    Cenário: Com o movimento reduzido
      Dado que o meu aparelho pede menos movimento
      Quando concluo, subo de nível e descubro O Último Farol
      Então a barra, o nível e a telinha já aparecem prontos, sem partículas, anel nem luz
      E o som toca, como eu escolhi neste aparelho

    Cenário: O leitor de tela
      Quando descubro uma conquista
      Então o leitor de tela ouve de uma vez o XP da ação, o nível novo, o nome, a raridade e o XP da conquista
      E a raridade está sempre escrita, além da cor

  Regra: o Perfil guarda só o que eu descobri

    Cenário: Depois da primeira descoberta
      Dado que descobri Dois Faróis
      Quando abro o Perfil
      # O lugar, as fixadas e o resumo mudaram em 22/12/2026 (ql-13-perfil.feature, fatia 7).
      Então a seção Conquistas mostra a quantidade que descobri e "Sala de troféus"
      E vejo as quatro raridades, nesta ordem: 1 Incomum, 0 Rara, 0 Épica e 0 Lendária
      E vejo as mais recentes, até três, com o nome, a raridade e o XP, que abrem o detalhe

    Cenário: A coleção
      Dado que descobri 4 conquistas
      Quando toco em "Sala de troféus"
      Então vejo as 4, da mais recente à mais antiga, com o nome, a data, a raridade e o XP
      E nada diz que existem outras

    Cenário: Filtrar por raridade
      Dado que descobri 2 Incomuns e nenhuma Épica
      Quando toco em Incomum no Perfil
      Então a coleção abre só com as 2 Incomuns
      E tocar de novo em Incomum, ou em "Mostrar todas", volta às outras
      E tocar em Épica mostra "Nenhuma Épica descoberta até agora"

    Cenário: Rever uma descoberta
      Quando abro Três Portas na coleção
      Então vejo a frase, a data, o XP e as três obras que eu concluí
      E a revelação não se repete, nem o som
      E voltar me deixa no mesmo ponto da lista

  Regra: o que eu já tinha visto também conta

    # Antes de valer em produção, o Renato vê quanto XP isso dá a cada conta, numa simulação.
    Cenário: As descobertas do meu histórico
      Dado que, antes das conquistas secretas, eu já tinha concluído Farol de Zinco em 2 de novembro e Farol de Sal em 3 de dezembro
      Quando entro no Quest Log
      Então tenho Dois Faróis, com a data de 3 de dezembro e +1.000 XP
      E o Início mostra "Você já tinha 1 conquista" e "+1.000 XP", com "Ver conquistas", em silêncio
      E esse aviso aparece uma vez só

    Cenário: Um histórico com várias
      Dado que o meu histórico completa 3 conquistas
      Quando entro no Quest Log
      Então vejo um aviso só, com "Você já tinha 3 conquistas" e a soma do XP, sem uma fila de janelas

    Cenário: Uma conquista ainda não ativada
      Dado que uma conquista do catálogo está em avaliação
      Quando cumpro a condição dela
      Então nada acontece, e nada conta que ela existe
      E, quando ela for ativada, o meu histórico conta
