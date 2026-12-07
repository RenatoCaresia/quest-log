// As gravações do backlog que ainda não voltaram do servidor.

export function criarGravacoes() {
  return {
    acompanhar<T>(pedido: Promise<T>): Promise<T> {
      return pedido;
    },
    pendente(): boolean {
      return false;
    },
  };
}
