// O que a tela do Perfil mostra dos números (QL-08): docs/features/ql-08-inicio-e-perfil.feature.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import { notaNaCapa } from "@/lib/busca/tela";
import { nomeDoLugar } from "@/lib/quests/tela-das-metas";
import type { NumerosDeQuemEntrou } from "./servidor";

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/** A ordem das mídias no Perfil, como nas metas: filmes, séries, livros e jogos. */
export const MIDIAS_DO_PERFIL: readonly Midia[] = ["filme", "serie", "livro", "jogo"];

/**
 * O cartão de uma mídia: "Filmes", o total no backlog, a legenda, a média ("3,8", que a tela
 * mostra com a estrela, ou null para "sem nota") e o que o leitor de tela ouve.
 */
export type CartaoDaMidia = { midia: Midia; nome: string; total: string; legenda: string; media: string | null; falado: string };

/** "Filmes: 20 no backlog, 15 concluídos, 6 em 2026, nota 3,8", e o mesmo em pedaços para a tela. */
export function cartoesDasMidias(numeros: Pick<NumerosDeQuemEntrou, "ano" | "midias">): CartaoDaMidia[] {
  return MIDIAS_DO_PERFIL.map((midia) => {
    const { noBacklog, concluidos, concluidosNoAno, media } = numeros.midias[midia];
    const nome = nomeDoLugar(midia);
    const legenda = `${numero(concluidos)} ${concluidos === 1 ? "concluído" : "concluídos"} · ${numero(concluidosNoAno)} em ${numeros.ano}`;
    const nota = media === null ? null : notaNaCapa(media);
    return {
      midia,
      nome,
      total: numero(noBacklog),
      legenda,
      media: nota,
      falado: `${nome}: ${numero(noBacklog)} no backlog, ${legenda.replace(" · ", ", ")}, ${nota === null ? "sem nota" : `nota ${nota}`}`,
    };
  });
}

const NOMES_DOS_STATUS: Record<StatusDoItem, string> = {
  quero: "Quero",
  em_andamento: "Em andamento",
  pausado: "Pausado",
  abandonado: "Abandonado",
  concluido: "Concluído",
};

/** A ordem dos status no Perfil, como no Gherkin: do que quero ao que concluí. */
const ORDEM_DOS_STATUS: readonly StatusDoItem[] = ["quero", "em_andamento", "pausado", "abandonado", "concluido"];

/** Cada status com o número de títulos nele, na ordem do Perfil. */
export function linhasDosStatus(status: NumerosDeQuemEntrou["status"]): { nome: string; total: string }[] {
  return ORDEM_DOS_STATUS.map((cada) => ({ nome: NOMES_DOS_STATUS[cada], total: numero(status[cada]) }));
}

/** Um cartão do progresso: "2.400 páginas lidas", com "1.830 em 2026" embaixo. */
export type CartaoDoProgresso = { total: string; nome: string; noAno: string };

/** As páginas lidas e os episódios vistos, desde sempre e no ano. */
export function cartoesDoProgresso(numeros: Pick<NumerosDeQuemEntrou, "ano" | "progresso">): CartaoDoProgresso[] {
  const { noAno, desdeSempre } = numeros.progresso;
  return [
    {
      total: numero(desdeSempre.paginas),
      nome: desdeSempre.paginas === 1 ? "página lida" : "páginas lidas",
      noAno: `${numero(noAno.paginas)} em ${numeros.ano}`,
    },
    {
      total: numero(desdeSempre.episodios),
      nome: desdeSempre.episodios === 1 ? "episódio visto" : "episódios vistos",
      noAno: `${numero(noAno.episodios)} em ${numeros.ano}`,
    },
  ];
}
