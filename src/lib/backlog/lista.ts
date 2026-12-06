// A lista do Backlog (QL-03) e os itens com status, nota e favorito (QL-04).
import { textoDaNota } from "@/domain/backlog/nota";
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { detalheDaCapa, nomeDaMidia } from "@/lib/busca/tela";

/** Um item do backlog como o app usa. */
export type ItemDoBacklog = Omit<ResultadoDaBusca, "nota"> & {
  status: StatusDoItem;
  adicionadoEm: string;
  /** Desde quando está no status atual; para Concluído, a data da conclusão (QL-04). */
  statusDesde: string;
  /** A nota de quem usa, de 1 a 10 (cada ponto é meia estrela); só em item concluído. */
  nota: number | null;
  favorito: boolean;
};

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
  status_desde: string;
  nota: number | null;
  favorito: boolean;
};

/** As colunas que a lista pede ao banco. */
export const COLUNAS_DA_LISTA =
  "id_na_fonte, midia, titulo, titulo_original, ano, autoria, capa, status, adicionado_em, status_desde, nota, favorito";

export function itemDaLinha(linha: LinhaDoBacklog): ItemDoBacklog {
  return {
    id: linha.id_na_fonte,
    midia: linha.midia,
    titulo: linha.titulo,
    tituloOriginal: linha.titulo_original,
    ano: linha.ano,
    autoria: linha.autoria,
    capa: linha.capa,
    status: linha.status,
    adicionadoEm: linha.adicionado_em,
    statusDesde: linha.status_desde,
    nota: linha.nota,
    favorito: linha.favorito,
  };
}

/**
 * O nome de um item da lista para o leitor de tela: título, mídia, detalhe e status. Com o
 * texto do status que o card mostra ("Lendo · desde 12 de novembro"), lê o mesmo que se vê.
 */
export function rotuloDoItem(item: ItemDoBacklog, statusComData?: string): string {
  return [
    item.titulo,
    nomeDaMidia(item.midia),
    detalheDaCapa(item),
    statusComData ?? nomeDoStatus(item.status, item.midia),
    item.nota !== null ? `nota ${textoDaNota(item.nota)}` : "",
    item.favorito ? "favorito" : "",
  ]
    .filter(Boolean)
    .join(", ");
}
