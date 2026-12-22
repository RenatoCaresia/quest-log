// O filtro e quantas linhas do histórico ficam no endereço (QL-13, fatia 8): a ficha os leva e os devolve, e a
// pessoa volta ao mesmo filtro e ao mesmo ponto. Um valor que não existe vale como o começo.
import { FILTROS_DO_HISTORICO, LINHAS_NO_HISTORICO, type FiltroDoHistorico } from "@/domain/perfil/historico";

export type RecorteDoHistorico = { filtro: FiltroDoHistorico; quantas: number };

export function recorteDoEndereco(parametros: Pick<URLSearchParams, "get">): RecorteDoHistorico {
  const pedido = parametros.get("ver");
  const quantas = Number(parametros.get("linhas"));
  return {
    filtro: FILTROS_DO_HISTORICO.find((filtro) => filtro === pedido) ?? "tudo",
    quantas: Number.isInteger(quantas) && quantas > LINHAS_NO_HISTORICO ? quantas : LINHAS_NO_HISTORICO,
  };
}

/** Só o que não é o começo vai no endereço. */
function parametrosDoRecorte({ filtro, quantas }: RecorteDoHistorico): URLSearchParams {
  const parametros = new URLSearchParams();
  if (filtro !== "tudo") parametros.set("ver", filtro);
  if (quantas > LINHAS_NO_HISTORICO) parametros.set("linhas", String(quantas));
  return parametros;
}

export function enderecoDoHistorico(recorte: RecorteDoHistorico): string {
  const consulta = parametrosDoRecorte(recorte).toString();
  return consulta ? `/perfil/historico?${consulta}` : "/perfil/historico";
}

/** A ficha de uma obra aberta pelo histórico: o "← Histórico" devolve o recorte. */
export function fichaDoHistorico(id: string, recorte: RecorteDoHistorico): string {
  const parametros = parametrosDoRecorte(recorte);
  parametros.set("de", "historico");
  return `/backlog/${encodeURIComponent(id)}?${parametros}`;
}
