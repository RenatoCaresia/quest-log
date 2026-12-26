# language: pt
Funcionalidade: Compartilhar uma conclusão (QL-09)
  Como pessoa que terminou uma obra
  Quero conferir e enviar a imagem da minha conclusão

  Cenário: A ação acompanha a conclusão
    Dado que concluí um filme, série, jogo ou livro agora ou em outro dia
    Então vejo "Compartilhar" junto à nota, depois da comemoração quando houver
    E nenhum menu abre sozinho
    Quando desmarco a conclusão
    Então a ação desaparece

  # Pedido do Renato em 25/12/2026: compartilhar continua como estava, sem dois botões na mesma ficha.
  Cenário: Um "Compartilhar" só na ficha concluída
    Quando abro "Compartilhar"
    Então vejo a imagem com as ações dela e, ao lado de "Salvar imagem", o link da ficha
    E com o dedo, "Enviar link" abre o menu do aparelho, e com o mouse, "Copiar link" copia na hora
    E se o navegador não deixar copiar, a janela mostra o endereço
    E as avaliações não repetem o "Compartilhar ficha"

  Cenário: A obra que ainda não concluí
    Então o "Compartilhar ficha" continua embaixo das avaliações, com o link público

  Cenário: A imagem é privada e reflete a última nota gravada
    Quando toco em "Compartilhar" enquanto a nota está sendo gravada
    Então vejo "Preparando imagem…" até a gravação e a geração terminarem
    E a prévia mostra o PNG inteiro de 1080 × 1920 com logo, capa, título e nota em estrelas
    E a meia estrela acende apenas pela metade
    E sem nota não há estrelas e sem capa há uma substituição
    E não há selo, nome, anotações, XP, nível, conquista ou link
    E só quem entrou e concluiu o item pode obter a imagem

  # Pedido do Renato em 23/12/2026.
  Cenário: A capa do card é a maior que a fonte tem
    Dado que concluí uma obra, salva hoje ou há muito tempo
    Quando a imagem é gerada
    Então a capa do card vem na versão maior da fonte, com a mesma proporção e o mesmo enquadramento
    E as outras telas continuam com a versão leve
    Quando a versão maior falha ou demora
    Então o card usa a capa salva
    E, sem nenhuma das duas, há uma substituição

  Cenário: A frase é opcional e vale só para esta prévia
    Dado que a capa tem 500 px de largura e moldura clara
    Quando escrevo uma frase de até 80 caracteres
    Então a capa passa a 460 px e minha frase ocupa até duas linhas
    E a logo de 310 px, as estrelas de 86 px e o neon são preservados
    Quando apago a frase ou deixo apenas espaços
    Então volto à arte original
    E ao fechar ou trocar de obra a frase é descartada

  Cenário: O aparelho aceita compartilhar o arquivo
    Dado que o navegador aceita o PNG real em qualquer largura
    Quando toco em "Compartilhar com…"
    Então o menu do aparelho recebe somente o arquivo que vi na prévia
    E cancelar não gera aviso nem download
    E se o menu falhar posso tentar de novo ou salvar a imagem

  Cenário: O aparelho não compartilha arquivos
    Então posso usar "Copiar imagem" apenas quando há suporte a PNG
    E "Salvar imagem" está disponível em qualquer aparelho com a prévia pronta
    E o download só começa ao escolher essa ação

  Cenário: A imagem falhou ou demorou
    Quando não é possível preparar a imagem
    Então vejo "Não foi possível preparar a imagem." e "Tentar novamente"
    E uma resposta atrasada não substitui a prévia atual nem reabre o diálogo
    E posso fechar com Escape e voltar ao botão de origem

  # Pedido do Renato em 26/12/2026: todo link de obra chegava como "Avaliações · Quest Log", sem imagem.
  Regra: o link diz qual é a obra
    Cenário: Mandar o link de uma obra
      Quando mando o link de "Interestelar" numa conversa
      Então a prévia mostra "Interestelar (2014)", que é um filme, e a imagem com a capa

    Cenário: Mandar o link de uma avaliação
      Então a prévia é a mesma da obra, sem o texto, a nota nem o nome de quem escreveu
      E uma avaliação com spoiler ou apagada não aparece nela

    Cenário: Obra sem capa
      Então a imagem mostra a letra da obra no lugar da capa

    Cenário: A fonte não responde
      Então a prévia mostra só o Quest Log, e a imagem é refeita logo depois
