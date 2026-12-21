# language: pt
Funcionalidade: Diário privado da obra na conta (QL-04)
  Como pessoa que usa o Quest Log no celular e no computador
  Quero encontrar meus registros ao abrir a mesma obra nos dois aparelhos
  Para não perder as lembranças quando mudo de dispositivo

  Contexto:
    Dado que entrei com a mesma conta em dois navegadores independentes
    E que a obra está no meu backlog

  Esquema do Cenário: Retomar a mesma lembrança sem copiar dados do navegador
    Dado que na ficha de <obra> guardei uma <tipo> com texto, data e contexto no computador
    Quando abro a ficha no celular depois da confirmação
    Então vejo o mesmo registro completo uma única vez
    Quando edito o texto no celular e volto a abrir a ficha no computador
    Então vejo o texto atualizado
    Quando cancelo a exclusão do registro
    Então o registro continua disponível nos dois aparelhos
    Quando confirmo a exclusão e reabro a ficha no outro aparelho
    Então o registro não aparece mais

    Exemplos:
      | obra      | tipo     |
      | um filme  | Memória  |
      | uma série | Anotação |
      | um livro  | Citação  |
      | um jogo   | Memória  |

  Cenário: A mesma obra em duas contas
    Dado que outra pessoa tem a mesma obra no backlog
    Quando ela abre a ficha ou tenta acessar o registro diretamente
    Então ela não consegue ler, editar nem apagar minhas anotações
    E o registro não aparece em outra obra minha
    E o texto não aparece no perfil nem no card de compartilhamento

  Cenário: Não perder o texto se o pedido falhar
    Dado que estou escrevendo uma lembrança
    Quando a gravação falha
    Então o editor continua aberto com o que escrevi
    E não aparece confirmação de sucesso
    Quando a gravação é confirmada depois de tentar novamente
    Então encontro apenas uma cópia na ficha

  Cenário: Histórico da obra
    Dado que mudei o status da obra e registrei meu progresso no celular
    Quando reabro a ficha no computador
    Então o histórico mostra as atividades confirmadas com suas datas
    E consultar o histórico não gera uma segunda atividade
    E guardar uma anotação não altera meu progresso, XP ou conquistas

  Cenário: Preservar o que já estava no navegador
    Dado que guardei lembranças na versão anterior da ficha
    Quando abro a mesma obra na mesma conta e no navegador de origem
    Então consigo consultar essas lembranças
    E uma falha de sincronização não apaga a cópia local
    E nenhuma outra conta no mesmo aparelho tem acesso a elas pela ficha

  Cenário: Importação opcional por obra
    Dado que o navegador tem anotações que ainda não estão na conta
    Quando adio a importação
    Então posso consultar a cópia sem enviá-la
    Quando escolho importar na mesma conta e obra
    Então os registros e o histórico local entram uma vez, sem alterar sessões ou XP
    E a cópia só pode sair do aparelho depois de confirmada a gravação

  Cenário: Duas edições da mesma obra
    Dado que iniciei uma edição no celular
    Quando salvo outra alteração pelo computador e tento gravar a primeira
    Então recebo um aviso e continuo com meu texto
    E a alteração do computador permanece intacta

  Cenário: Preferências e dados da conta
    Quando escolho o formato do livro ou o local da sessão de um filme
    Então vejo minha escolha ao reabrir a obra em outro dispositivo
    E ao baixar meus dados encontro o diário junto ao título
    E excluir a obra ou a conta remove o diário sincronizado
