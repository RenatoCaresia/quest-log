# language: pt
Funcionalidade: Ganhar XP e subir de nível
  Como jogador do Quest Log
  Quero ganhar XP ao concluir e avaliar o que assisti, li e joguei
  Para sentir que estou progredindo

  # Os valores estão em docs/regras-do-jogo.md. Decidido com o Renato em 07/12/2026: o XP
  # vale também para o que já estava concluído e avaliado antes dele; tirar um item do
  # backlog estorna o XP dele; ao concluir pela lista de status, um aviso simples, sem som (a
  # comemoração de concluir pela ficha, de 15/12/2026, está em ql-04-concluir-e-avaliar.feature);
  # desmarcar a conclusão pede confirmação, com o XP que sai.
  # O XP aparece no chip do perfil, no computador. O Início e o Perfil chegam com a QL-08.

  Regra: concluir um item dá o XP da mídia dele

    Esquema do Cenário: XP de concluir, por mídia
      Dado um <midia> em "Em andamento"
      Quando concluo o <midia>
      Então ganho <xp> XP
      E vejo o aviso "+<xp> XP", que o leitor de tela também anuncia

      Exemplos:
        | midia | xp    |
        | filme | 500   |
        | série | 1.500 |
        | livro | 1.500 |
        | jogo  | 2.000 |

    Esquema do Cenário: Concluir dá XP vindo de qualquer status
      Dado um filme em "<status>"
      Quando concluo o filme
      Então ganho 500 XP

      Exemplos:
        | status       |
        | Quero        |
        | Em andamento |
        | Pausado      |
        | Abandonado   |

  Regra: a primeira nota de um item concluído dá 200 XP, e trocar a nota não dá mais

    Cenário: A primeira nota
      Dado um filme concluído, sem nota
      Quando dou 4 estrelas ao filme
      Então ganho 200 XP
      E vejo o aviso "+200 XP"

    Cenário: Trocar a nota
      Dado um filme concluído com nota 3 estrelas
      Quando troco a nota para 4 estrelas
      Então meu XP não muda
      E não aparece aviso de XP

  Regra: adicionar e mudar entre os outros status não dá nem tira XP

    Cenário: Adicionar ao backlog
      Quando adiciono um filme ao backlog
      Então meu XP não muda

    Esquema do Cenário: Mudar de status sem passar por Concluído
      Dado um filme em "<de>"
      Quando mudo o filme para "<para>"
      Então meu XP não muda

      Exemplos:
        | de           | para         |
        | Quero        | Em andamento |
        | Quero        | Abandonado   |
        | Em andamento | Quero        |
        | Em andamento | Pausado      |
        | Em andamento | Abandonado   |
        | Pausado      | Quero        |
        | Pausado      | Em andamento |
        | Pausado      | Abandonado   |
        | Abandonado   | Quero        |
        | Abandonado   | Em andamento |

  Regra: desmarcar a conclusão pede confirmação e estorna o XP da conclusão e o da nota

    Esquema do Cenário: A confirmação diz quanto XP sai
      Dado um <midia> concluído <nota>
      Quando escolho "Desmarcar conclusão"
      Então a pergunta diz "Desmarcar a conclusão tira <xp> XP."

      Exemplos:
        | midia | nota           | xp    |
        | filme | sem nota       | 500   |
        | filme | com 4 estrelas | 700   |
        | série | sem nota       | 1.500 |
        | jogo  | com 5 estrelas | 2.200 |

    Cenário: Confirmar
      Dado um filme concluído com nota 4 estrelas
      Quando desmarco a conclusão do filme e confirmo
      Então o filme volta para "Assistindo", sem nota
      E perco 700 XP
      E vejo o aviso "−700 XP"

    Cenário: Cancelar
      Dado um filme concluído com nota 4 estrelas
      Quando escolho "Desmarcar conclusão" e cancelo
      Então o filme continua concluído, com nota 4 estrelas
      E meu XP não muda

    Cenário: Concluir e avaliar de novo devolve o XP, sem contar em dobro
      Dado um filme concluído com nota 4 estrelas, que me deu 700 XP
      Quando desmarco a conclusão, concluo de novo e dou 3 estrelas
      Então, no total, o filme me deu 700 XP

    Cenário: Concluir de novo sem dar nota
      Dado um filme concluído com nota 4 estrelas, que me deu 700 XP
      Quando desmarco a conclusão e concluo de novo
      Então, no total, o filme me deu 500 XP

  Regra: tirar um item do backlog estorna o XP que ele ainda vale

    Cenário: Um item concluído e avaliado sai do backlog
      Dado um jogo concluído com nota 5 estrelas, que me deu 2.200 XP
      Quando o jogo sai do meu backlog
      Então perco 2.200 XP

    Cenário: Adicionar, concluir e tirar de novo e de novo não acumula XP
      Dado que adicionei e concluí um filme, e depois tirei ele do backlog, duas vezes
      Quando adiciono e concluo o filme uma terceira vez
      Então, no total, o filme me deu 500 XP

  Regra: o XP vale também para o que já estava concluído antes de ele existir

    Cenário: XP retroativo
      Dado que, antes de o XP existir, concluí um jogo, dei 5 estrelas a ele e concluí um filme
      Quando o XP passa a valer
      Então tenho 2.700 XP e estou no nível 2

  Regra: o nível acompanha o XP, para cima e para baixo

    Esquema do Cenário: Subir de nível ao concluir
      Dado que tenho <antes> XP
      Quando concluo um filme
      Então fico com <depois> XP, no nível <nivel>
      E o aviso diz "+500 XP"<subiu>

      Exemplos:
        | antes | depois | nivel | subiu                           |
        | 499   | 999    | 1     |                                 |
        | 500   | 1.000  | 2     | e "Você chegou ao nível 2"      |
        | 501   | 1.001  | 2     | e "Você chegou ao nível 2"      |
        | 2.500 | 3.000  | 3     | e "Você chegou ao nível 3"      |

    Cenário: Voltar de nível ao desmarcar
      Dado que tenho 1.100 XP, no nível 2, com um filme concluído sem nota
      Quando desmarco a conclusão do filme e confirmo
      Então fico com 600 XP, no nível 1
      E o aviso diz "−500 XP" e "Você voltou ao nível 1"

    Cenário: O chip do perfil mostra o XP e o nível
      Dado que tenho 1.100 XP
      Quando abro o app no computador
      Então o chip do perfil mostra "Nível 2" e "1.100 XP"

  Regra: o banco garante o XP, e não só a tela

    Cenário: O XP só muda pelo que acontece no backlog
      Quando tento gravar XP direto, sem concluir nem avaliar nada
      Então a gravação é recusada

    Cenário: Cada um vê só o próprio XP
      Dado que a Ana tem 500 XP
      Quando o Bruno consulta o XP
      Então ele não vê o XP da Ana

    Cenário: A mudança e o XP são gravados juntos
      Dado um filme em "Em andamento"
      Quando a conclusão do filme falha ao ser gravada
      Então o filme continua em "Em andamento"
      E meu XP não muda

  Regra: o XP total para chegar ao nível n é 500 · n · (n − 1), sem nível máximo

    Esquema do Cenário: Nível de acordo com o XP total
      Dado que tenho <xp> de XP
      Quando consulto meu nível
      Então meu nível é <nivel>

      Exemplos: Sem XP
        | xp | nivel |
        | 0  | 1     |

      Exemplos: Limite do nível 2
        | xp   | nivel |
        | 999  | 1     |
        | 1000 | 2     |
        | 1001 | 2     |

      Exemplos: Limite do nível 3
        | xp   | nivel |
        | 2999 | 2     |
        | 3000 | 3     |
        | 3001 | 3     |

      Exemplos: Limite do nível 5
        | xp    | nivel |
        | 9999  | 4     |
        | 10000 | 5     |
        | 10001 | 5     |

      Exemplos: Sem nível máximo
        | xp     | nivel |
        | 190000 | 20    |
        | 990000 | 45    |

  Regra: XP negativo é um erro, porque o XP total nunca fica abaixo de zero

    Cenário: XP negativo é recusado
      Dado que o XP informado é -1
      Quando o nível é calculado
      Então o cálculo é recusado com um erro de XP inválido
