// O progresso de um item do backlog (QL-10, docs/features/ql-10-progresso.feature): só livros
// (página) e séries (temporada e episódio) têm. O progresso não dá XP (docs/regras-do-jogo.md).
import type { StatusDoItem } from "@/domain/backlog/status";
import { episodiosVistos, maisUmEpisodio, type Episodio, type EpisodiosPorTemporada } from "./serie";

/** O progresso de um livro ou de uma série, como o banco guarda. */
export type ProgressoDoItem =
  | { midia: "livro"; pagina: number | null; totalDePaginas: number | null }
  | { midia: "serie"; onde: Episodio | null; episodios: EpisodiosPorTemporada };

/**
 * A barra de progresso, de 0 a 100, sempre para baixo: 351 de 352 páginas ainda não é 100%.
 * null quando não há barra, num livro sem o total.
 */
export function barraDoProgresso(progresso: ProgressoDoItem): number | null {
  if (progresso.midia === "livro") {
    if (progresso.totalDePaginas === null) return null;
    return porcentagem(progresso.pagina ?? 0, progresso.totalDePaginas);
  }
  const todos = progresso.episodios.reduce((soma, quantos) => soma + quantos, 0);
  return porcentagem(episodiosVistos(progresso.onde, progresso.episodios), todos);
}

function porcentagem(feito: number, total: number): number {
  return Math.floor((feito * 100) / total);
}

/**
 * Chegou à última página ou ao último episódio: a tela sugere "Terminou? Marcar como
 * concluído", e só a pessoa conclui. Um livro sem o total não tem fim conhecido.
 */
export function chegouAoFim(progresso: ProgressoDoItem): boolean {
  if (progresso.midia === "livro") return progresso.pagina !== null && progresso.pagina === progresso.totalDePaginas;
  return progresso.onde !== null && maisUmEpisodio(progresso.onde, progresso.episodios) === null;
}

/**
 * O que o progresso faz em cada status: em andamento, muda; pausado ou abandonado, só mostra
 * onde parou; em Quero e em Concluído, não aparece (decidido em 07/12/2026).
 */
export function progressoNoStatus(status: StatusDoItem): "muda" | "so_mostra" | "escondido" {
  if (status === "em_andamento") return "muda";
  if (status === "pausado" || status === "abandonado") return "so_mostra";
  return "escondido";
}

/**
 * Quanto uma mudança no item avança (ou volta) nas páginas lidas ou nos episódios vistos do
 * ano. null é fora do backlog: tirar o item desconta tudo o que ele tinha. O banco grava o
 * mesmo número, num gatilho (supabase/migrations/…_progresso.sql).
 */
export function avancoDoProgresso(antes: ProgressoDoItem | null, depois: ProgressoDoItem | null): number {
  return feito(depois) - feito(antes);
}

/** As páginas lidas ou os episódios vistos até agora. */
function feito(progresso: ProgressoDoItem | null): number {
  if (progresso === null) return 0;
  if (progresso.midia === "livro") return progresso.pagina ?? 0;
  return episodiosVistos(progresso.onde, progresso.episodios);
}
