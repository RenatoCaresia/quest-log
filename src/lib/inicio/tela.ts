// O que o Início escreve (QL-08, docs/features/ql-08-inicio-e-perfil.feature).
import { barraDoProgresso, type ProgressoDoItem } from "@/domain/progresso/progresso";
import { maisUmEpisodio } from "@/domain/progresso/serie";
import { textoDoEpisodio, textoDoProgresso } from "@/lib/progresso/tela";

/** Quantos títulos em andamento o Início mostra (decidido em 08/12/2026). */
export const EM_ANDAMENTO_NO_INICIO = 4;

/** Uma linha do card: "Último visto" é o rótulo e "T1 E3" o texto. Sem rótulo, só o texto. */
export type LinhaDoCard = { rotulo: string | null; texto: string };

/** Onde a pessoa parou, em destaque no card, e a barra; null em filme e jogo, que não têm progresso. */
export type RetomadaNoCard = { linhas: LinhaDoCard[]; barra: number | null };

/**
 * O ponto de retomada do card do Início: "Último visto · T1 E3" e "Próximo · T1 E4" na série,
 * "Página 120 de 605" no livro. A barra só aparece depois do primeiro registro, e só quando o
 * total é conhecido.
 */
export function retomadaNoCard(progresso: ProgressoDoItem | null): RetomadaNoCard | null {
  if (progresso === null) return null;
  if (progresso.midia === "livro") {
    const barra = progresso.pagina === null ? null : barraDoProgresso(progresso);
    return { linhas: [{ rotulo: null, texto: textoDoProgresso(progresso) }], barra };
  }

  const { onde, episodios } = progresso;
  const linhas: LinhaDoCard[] = [
    onde === null ? { rotulo: null, texto: "Nenhum episódio marcado" } : { rotulo: "Último visto", texto: textoDoEpisodio(onde) },
  ];
  // Sem os episódios do TMDB, o próximo só é conhecido antes do primeiro: o T1 E1.
  if (episodios.length > 0 || onde === null) {
    const proximo = maisUmEpisodio(onde, episodios);
    linhas.push(proximo ? { rotulo: "Próximo", texto: textoDoEpisodio(proximo) } : { rotulo: null, texto: "Você viu o último episódio" });
  }
  return { linhas, barra: onde === null ? null : barraDoProgresso(progresso) };
}

/** A linha como se vê: "Último visto · T1 E3". */
export function linhaQueSeVe({ rotulo, texto }: LinhaDoCard): string {
  return rotulo ? `${rotulo} · ${texto}` : texto;
}

/** A linha como o leitor de tela lê: "Último visto: T1 E3". */
export function linhaQueSeOuve({ rotulo, texto }: LinhaDoCard): string {
  return rotulo ? `${rotulo}: ${texto}` : texto;
}

/** O nome do card para o leitor de tela: o título, onde parou e o status com a data. */
export function rotuloDoCardDoInicio(titulo: string, progresso: ProgressoDoItem | null, statusComData: string): string {
  const linhas = retomadaNoCard(progresso)?.linhas ?? [];
  return [titulo, ...linhas.map(linhaQueSeOuve), statusComData].join(", ");
}
