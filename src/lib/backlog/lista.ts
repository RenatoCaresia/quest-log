// A lista do Backlog (QL-03; os filtros e a mudança de status vêm na QL-04).
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

/** Um item do backlog como o app usa. */
export type ItemDoBacklog = Omit<ResultadoDaBusca, "nota"> & { status: StatusDoItem; adicionadoEm: string };

/** A linha como o banco devolve (o cliente do Supabase não tem os tipos do banco). */
export type LinhaDoBacklog = {
  id_na_fonte: string;
  midia: ResultadoDaBusca["midia"];
  titulo: string;
  titulo_original: string | null;
  ano: number | null;
  autoria: string | null;
  capa: string | null;
  status: StatusDoItem;
  adicionado_em: string;
};

/** As colunas que a lista pede ao banco. */
export const COLUNAS_DA_LISTA = "id_na_fonte, midia, titulo, titulo_original, ano, autoria, capa, status, adicionado_em";

export function itemDaLinha(_linha: LinhaDoBacklog): ItemDoBacklog {
  return { id: "", midia: "filme", titulo: "", tituloOriginal: null, ano: null, autoria: null, capa: null, status: "quero", adicionadoEm: "" };
}
