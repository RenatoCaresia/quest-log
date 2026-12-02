# language: pt
Funcionalidade: Páginas de quem entrou
  Como pessoa com conta no Quest Log
  Quero que as minhas páginas só abram para mim
  Para que ninguém veja o meu backlog sem entrar

  Regra: a página de apresentação é pública

    Cenário: Abrir a apresentação sem ter entrado
      Dado que não entrei no Quest Log
      Quando abro a página de apresentação
      Então vejo a apresentação do Quest Log

    Cenário: Abrir a apresentação já tendo entrado
      Dado que entrei no Quest Log
      Quando abro a página de apresentação
      Então vou para o Início

  Regra: quem não entrou é levado para a tela de entrar

    Esquema do Cenário: Abrir uma página do app sem ter entrado
      Dado que não entrei no Quest Log
      Quando abro a página "<página>"
      Então vou para a tela de entrar

      Exemplos:
        | página  |
        | Início  |
        | Backlog |
        | Quests  |
        | Busca   |
        | Perfil  |

    Cenário: Voltar para a página que eu queria depois de entrar
      Dado que não entrei e tentei abrir o Backlog
      Quando entro com e-mail e senha
      Então vou direto para o Backlog

  Regra: quem já entrou não vê as telas de conta

    Esquema do Cenário: Abrir uma tela de conta já tendo entrado
      Dado que entrei no Quest Log
      Quando abro a tela "<tela>"
      Então vou para o Início

      Exemplos:
        | tela        |
        | Entrar      |
        | Criar conta |

  Regra: quem entrou vê a barra do app

    Cenário: Ver a barra depois de entrar
      Dado que entrei no Quest Log
      Quando abro o Início
      Então vejo a barra com Início, Backlog, Quests, a busca, o meu nível e o meu perfil
