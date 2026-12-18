// A regra da rota /api/busca (QL-02): só quem entrou busca.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { buscar, type Fontes, type RespostaDaBusca } from "./buscar";
import { verEmAlta, type FontesDoEmAlta, type RespostaDoEmAlta } from "./emAlta";

export type PedidoDeBusca = {
  logado: boolean;
  /** O ?q= do endereço, ou null quando não veio. */
  termo: string | null;
  /** Uma função, e não as fontes prontas: sem login, nem as fontes são montadas. */
  fontes: () => Fontes;
  /** O status (QL-03) e o progresso, no backlog de quem buscou, de cada resultado que já está lá. */
  consultarBacklog?: (ids: string[]) => Promise<NoBacklogDaBusca>;
};

export type NoBacklogDaBusca = { noBacklog: Record<string, StatusDoItem>; progressos: Record<string, ProgressoDoItem> };

export type RespostaDaRota = { status: number; corpo: RespostaDaBusca | { erro: string } };

export async function responderBusca(pedido: PedidoDeBusca): Promise<RespostaDaRota> {
  if (!pedido.logado) return { status: 401, corpo: { erro: "Entre na sua conta para buscar." } };
  const resposta = await buscar(pedido.termo ?? "", pedido.fontes());
  if (!pedido.consultarBacklog || resposta.resultados.length === 0) return { status: 200, corpo: resposta };
  // Buscar vale mais que o selo: se o banco falhar, as capas só mostram "Adicionar". E, se
  // alguém adicionar o que já estava lá, a regra do banco avisa (ResultadoDeAdicionar "ja_estava").
  const ids = new Set(resposta.resultados.map(({ id }) => id));
  for (const { volumeGoogle } of resposta.resultados) {
    if (volumeGoogle) ids.add(`gb-${volumeGoogle}`);
  }
  const doBacklog = await pedido
    .consultarBacklog([...ids])
    .catch((): NoBacklogDaBusca => ({ noBacklog: {}, progressos: {} }));
  // Um vínculo novo não muda o endereço ou o progresso de um volume que já estava salvo.
  const resultados = resposta.resultados.map((livro) => {
    if (!livro.volumeGoogle || doBacklog.noBacklog[livro.id]) return livro;
    const id = `gb-${livro.volumeGoogle}`;
    return doBacklog.noBacklog[id] ? { ...livro, id, nota: null } : livro;
  });
  return { status: 200, corpo: { ...resposta, resultados, ...doBacklog } };
}

export type PedidoDoEmAlta = {
  logado: boolean;
  /** Uma função, e não as fontes prontas: sem login, nem as fontes são montadas. */
  fontes: () => FontesDoEmAlta;
  /** O status no backlog de quem abriu a busca, para cada id em alta que já está lá. */
  statusNoBacklog?: (ids: string[]) => Promise<Record<string, StatusDoItem>>;
};

export type RespostaDaRotaDoEmAlta = { status: number; corpo: RespostaDoEmAlta | { erro: string } };

/** A regra da rota /api/em-alta (QL-11): só quem entrou vê o que está em alta. */
export async function responderEmAlta(pedido: PedidoDoEmAlta): Promise<RespostaDaRotaDoEmAlta> {
  if (!pedido.logado) return { status: 401, corpo: { erro: "Entre na sua conta para ver o que está em alta." } };
  const resposta = await verEmAlta(pedido.fontes());
  if (!pedido.statusNoBacklog) return { status: 200, corpo: resposta };
  const ids = resposta.fileiras.flatMap((fileira) => fileira.resultados.map((resultado) => resultado.id));
  // Como na busca: se o banco falhar, as capas só mostram "Adicionar".
  const noBacklog = await pedido.statusNoBacklog(ids).catch(() => ({}));
  return { status: 200, corpo: { ...resposta, noBacklog } };
}
