// As gravações do backlog que ainda não voltaram do servidor.

export function criarGravacoes() {
  const pendentes = new Set<Promise<unknown>>();
  return {
    acompanhar<T>(pedido: Promise<T>): Promise<T> {
      pendentes.add(pedido);
      const sair = () => pendentes.delete(pedido);
      void pedido.then(sair, sair);
      return pedido;
    },
    async esperar(): Promise<void> {
      // Uma gravação pode começar enquanto outra termina (o Desfazer espera o adicionar).
      while (pendentes.size > 0) await Promise.allSettled([...pendentes]);
    },
    pendente(): boolean {
      return pendentes.size > 0;
    },
  };
}

type Gravacoes = ReturnType<typeof criarGravacoes>;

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

export function esperarGravarAntesDeIr(evento: CliqueNoLink, gravacoes: Gravacoes): void {
  if (!gravacoes.pendente() || evento.defaultPrevented || evento.button !== 0) return;
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  const link = evento.currentTarget;
  void gravacoes.esperar().then(() => link.click());
}
