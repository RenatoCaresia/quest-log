// O que está em alta na busca vazia (QL-11, docs/features/ql-11-em-alta.feature).
import type { StatusDoItem } from "@/domain/backlog/status";
import type { FonteDoEmAlta, Midia, ResultadoDaBusca } from "./resultado";

export type FontesDoEmAlta = { filmes: FonteDoEmAlta; series: FonteDoEmAlta; jogos: FonteDoEmAlta; livros: FonteDoEmAlta };

/** Uma fileira do "Em alta": os títulos de uma mídia, na ordem da fonte. */
export type FileiraDoEmAlta = { midia: Midia; resultados: ResultadoDaBusca[] };

export type RespostaDoEmAlta = {
  /** Filmes, séries, jogos e livros, nesta ordem; a mídia sem nenhum título não tem fileira. */
  fileiras: FileiraDoEmAlta[];
  /** As mídias cuja fonte falhou ou demorou demais, para o aviso no lugar da fileira. */
  foraDoAr: Midia[];
  /** O que já está no backlog de quem abriu a busca, pelo id do resultado (a rota preenche). */
  noBacklog?: Record<string, StatusDoItem>;
};

/** Pede as quatro mídias em paralelo; uma fonte que falha não derruba as outras. */
export async function verEmAlta(fontes: FontesDoEmAlta): Promise<RespostaDoEmAlta> {
  // allSettled, e não all: uma fonte que falha não pode derrubar as outras.
  const respostas = await Promise.allSettled([fontes.filmes(), fontes.series(), fontes.jogos(), fontes.livros()]);
  return {
    fileiras: MIDIAS.flatMap((midia, posicao) => {
      const resposta = respostas[posicao];
      const temTitulos = resposta.status === "fulfilled" && resposta.value.length > 0;
      return temTitulos ? [{ midia, resultados: resposta.value }] : [];
    }),
    foraDoAr: MIDIAS.filter((_, posicao) => respostas[posicao].status === "rejected"),
  };
}

/** Na mesma ordem dos pedidos e das fileiras: filmes, séries, jogos e livros. */
const MIDIAS: readonly Midia[] = ["filme", "serie", "jogo", "livro"];
