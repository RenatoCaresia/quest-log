// As gravações do backlog que ainda não voltaram do servidor. A busca mostra o item como
// adicionado na hora, antes de o servidor gravar; quem vai ao Backlog nesse meio-tempo
// encontraria a lista sem ele. Os links para o Backlog esperam a gravação voltar antes de ir.
// Sem React, para testar sem navegador.

export function criarGravacoes() {
  const pendentes = new Set<Promise<unknown>>();
  return {
    /** Acompanha um pedido ao servidor até ele voltar, com ou sem erro. */
    acompanhar<T>(pedido: Promise<T>): Promise<T> {
      pendentes.add(pedido);
      const sair = () => pendentes.delete(pedido);
      void pedido.then(sair, sair);
      return pedido;
    },
    /** Termina quando nenhuma gravação estiver a caminho, dizendo se deu certo. */
    async esperar(): Promise<boolean> {
      // Uma gravação pode começar enquanto outra termina (o Desfazer espera o adicionar).
      let deuCerto = true;
      while (pendentes.size > 0) {
        const respostas = await Promise.allSettled([...pendentes]);
        if (respostas.some(({ status }) => status === "rejected")) deuCerto = false;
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
