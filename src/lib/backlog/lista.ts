// A lista do Backlog (QL-03) e os itens com status, nota e favorito (QL-04).
import { textoDaNota } from "@/domain/backlog/nota";
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { detalheDaCapa, nomeDaMidia } from "@/lib/busca/tela";
import { linhaQueSeOuve, retomadaNoCard, type LinhaDoCard } from "@/lib/inicio/tela";
import { progressoDoCard } from "@/lib/progresso/tela";

/** Um item do backlog como o app usa. */
export type ItemDoBacklog = Omit<ResultadoDaBusca, "nota"> & {
  status: StatusDoItem;
  adicionadoEm: string;
  /** Quando o status atual foi registrado no app (QL-04). */
  statusDesde: string;
  /** O dia que a pessoa disse ("2024-03-03"); null é o do registro. */
  dataDoStatus: string | null;
  /** A nota de quem usa, de 1 a 10 (cada ponto é meia estrela); só em item concluído. */
  nota: number | null;
  favorito: boolean;
  /** A página do livro ou o episódio da série (QL-10); null em filme e jogo, que não têm progresso. */
  progresso: ProgressoDoItem | null;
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
  data_do_status: string | null;
  nota: number | null;
  favorito: boolean;
  pagina: number | null;
  total_de_paginas: number | null;
  temporada: number | null;
  episodio: number | null;
  episodios_por_temporada: number[] | null;
};

/** As colunas que a lista pede ao banco. */
export const COLUNAS_DA_LISTA =
  "id_na_fonte, midia, titulo, titulo_original, ano, autoria, capa, status, adicionado_em, status_desde, data_do_status, nota, favorito, pagina, total_de_paginas, temporada, episodio, episodios_por_temporada";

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
    dataDoStatus: linha.data_do_status,
    nota: linha.nota,
    favorito: linha.favorito,
    progresso: progressoDaLinha(linha),
  };
}

/** O progresso do livro ou da série. A série sem os episódios do TMDB fica com a lista vazia. */
function progressoDaLinha(linha: LinhaDoBacklog): ProgressoDoItem | null {
  if (linha.midia === "livro") return { midia: "livro", pagina: linha.pagina, totalDePaginas: linha.total_de_paginas };
  if (linha.midia !== "serie") return null;
  const onde =
    linha.temporada !== null && linha.episodio !== null ? { temporada: linha.temporada, episodio: linha.episodio } : null;
  return { midia: "serie", onde, episodios: linha.episodios_por_temporada ?? [] };
}

/**
 * O nome de um item da lista para o leitor de tela: título, mídia, detalhe, status e o
 * progresso que o card mostra (QL-10). Com o texto do status que o card mostra ("Lendo ·
 * desde 12 de novembro"), lê o mesmo que se vê.
 */
export function rotuloDoItem(item: ItemDoBacklog, statusComData?: string): string {
  return [
    item.titulo,
    nomeDaMidia(item.midia),
    detalheDaCapa(item),
    statusComData ?? nomeDoStatus(item.status, item.midia),
    progressoNoRotulo(item),
    item.nota !== null ? `nota ${textoDaNota(item.nota)}` : "",
    item.favorito ? "favorito" : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** O progresso que o card mostra, para o leitor de tela ouvir o mesmo (QL-10). */
function progressoNoRotulo(item: ItemDoBacklog): string {
  const linha = linhaDoProgressoNoCard(item);
  return linha ? linhaQueSeOuve(linha) : "";
}

/**
 * A linha de progresso do card (QL-10), ou null quando o card não mostra o progresso. O livro
 * diz a página; a série diz o que ver agora, como a última linha do card do Início:
 * "Próximo · T2 E6", "Você viu o último episódio" ou, sem os episódios da fonte, "Último
 * visto · T2 E5" (decidido em 09/12/2026).
 */
export function linhaDoProgressoNoCard(item: Pick<ItemDoBacklog, "status" | "progresso">): LinhaDoCard | null {
  const linhas = retomadaNoCard(progressoDoCard(item))?.linhas;
  return linhas ? linhas[linhas.length - 1] : null;
}
