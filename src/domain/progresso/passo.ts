// O próximo passo de uma obra em andamento, no Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 4).
import { chegouAoFim, type ProgressoDoItem } from "./progresso";
import { maisUmEpisodio, type Episodio } from "./serie";

export type PassoDaObra =
  /** Marcar o próximo episódio ali mesmo. */
  | { tipo: "episodio"; proximo: Episodio }
  /** Mudar a página ali mesmo. */
  | { tipo: "pagina" }
  /** O que falta termina a obra: a pergunta e a comemoração moram na ficha. */
  | { tipo: "terminar" }
  /** Não há o que marcar daqui: o filme, o jogo ou a série de que não se sabe o próximo. */
  | { tipo: "ficha" };

export function passoDaObra(progresso: ProgressoDoItem | null): PassoDaObra {
  if (progresso === null) return { tipo: "ficha" };
  if (progresso.midia === "livro") return { tipo: "pagina" };
  const semEpisodios = progresso.episodios.length === 0;
  if (semEpisodios && progresso.onde !== null) return { tipo: "ficha" };
  const proximo = maisUmEpisodio(progresso.onde, progresso.episodios);
  // Sem os episódios da fonte, não se sabe qual é o último: o primeiro se marca do mesmo jeito.
  if (proximo === null || (!semEpisodios && chegouAoFim({ ...progresso, onde: proximo }))) return { tipo: "terminar" };
  return { tipo: "episodio", proximo };
}

/** O que a página digitada no Perfil permite. */
export type EscolhaDaPagina = "igual" | "salvar" | "terminar" | "nao-existe";

export function escolhaDaPagina(digitada: string, livro: { pagina: number | null; totalDePaginas: number | null }): EscolhaDaPagina {
  void digitada;
  void livro;
  return "igual";
}
