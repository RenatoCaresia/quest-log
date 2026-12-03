// A regra da rota /api/busca (QL-02): só quem entrou busca.
import type { Fontes, RespostaDaBusca } from "./buscar";

export type PedidoDeBusca = {
  logado: boolean;
  /** O ?q= do endereço, ou null quando não veio. */
  termo: string | null;
  /** Uma função, e não as fontes prontas: sem login, nem as fontes são montadas. */
  fontes: () => Fontes;
};

export type RespostaDaRota = { status: number; corpo: RespostaDaBusca | { erro: string } };

export async function responderBusca(_pedido: PedidoDeBusca): Promise<RespostaDaRota> {
  return { status: 200, corpo: { resultados: [], foraDoAr: [] } };
}
