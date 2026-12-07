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
    async esperar(): Promise<void> {},
    pendente(): boolean {
      return pendentes.size > 0;
    },
  };
}
