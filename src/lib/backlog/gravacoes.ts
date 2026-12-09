// As gravações do backlog que ainda não voltaram do servidor. A busca mostra o item como
// adicionado na hora, antes de o servidor gravar; quem vai ao Backlog nesse meio-tempo
// encontraria a lista sem ele. Os links para o Backlog esperam a gravação voltar antes de ir.
// Sem React, para testar sem navegador.

export function criarGravacoes() {
  // Cada gravação a caminho, com o que diz se a resposta dela é uma falha.
  const pendentes = new Map<Promise<unknown>, (resposta: unknown) => boolean>();
  return {
    /**
     * Acompanha um pedido ao servidor até ele voltar, com ou sem erro. O pedido que o servidor
     * recusa é uma falha; `falhou` diz quais respostas também são (a Server Action com `erro`).
     */
    acompanhar<T>(pedido: Promise<T>, falhou: (resposta: T) => boolean = () => false): Promise<T> {
      pendentes.set(pedido, falhou as (resposta: unknown) => boolean);
      const sair = () => pendentes.delete(pedido);
      void pedido.then(sair, sair);
      return pedido;
    },
    /** Termina quando nenhuma gravação estiver a caminho, dizendo se deu certo. */
    async esperar(): Promise<boolean> {
      // Uma gravação pode começar enquanto outra termina (o Desfazer espera o adicionar).
      let deuCerto = true;
      while (pendentes.size > 0) {
        const lote = [...pendentes];
        const respostas = await Promise.allSettled(lote.map(([pedido]) => pedido));
        const algumaFalhou = respostas.some(
          (resposta, posicao) => resposta.status === "rejected" || lote[posicao][1](resposta.value),
        );
        if (algumaFalhou) deuCerto = false;
      }
      return deuCerto;
    },
    pendente(): boolean {
      return pendentes.size > 0;
    },
  };
}

type Gravacoes = ReturnType<typeof criarGravacoes>;

/** As gravações desta aba do navegador: o adicionar e o desfazer da busca, em qualquer tela. */
export const gravacoesDoBacklog: Gravacoes = criarGravacoes();

/** O que o clique num link precisa ter; o MouseEvent do React tem tudo isso. */
export type CliqueNoLink = {
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  preventDefault: () => void;
  currentTarget: { click: () => void };
};

/**
 * O onClick de um link que leva ao Backlog. Com uma gravação a caminho, segura o clique, espera
 * a gravação voltar e clica de novo: aí não há mais nada pendente, e o Link navega como sempre.
 * O que abre outra aba ou janela (Ctrl, Cmd, Shift, Alt, o botão do meio) segue na hora.
 */
export function esperarGravarAntesDeIr(evento: CliqueNoLink, gravacoes: Gravacoes = gravacoesDoBacklog): void {
  if (!gravacoes.pendente() || evento.defaultPrevented || evento.button !== 0) return;
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  const link = evento.currentTarget;
  void gravacoes.esperar().then(() => link.click());
}

/**
 * Uma gravação da ficha (o status, o progresso, o concluir e a nota): o corpo devolve se deu
 * certo. A volta da ficha espera por ela e, se falhar, fica (P3, ql-04-concluir-e-avaliar.feature).
 */
export function gravarNaFicha(corpo: () => Promise<boolean>, gravacoes: Gravacoes = gravacoesDoBacklog): Promise<boolean> {
  return gravacoes.acompanhar(corpo(), (deuCerto) => !deuCerto);
}
