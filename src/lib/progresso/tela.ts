// O que a tela escreve sobre o progresso (QL-10, docs/features/ql-10-progresso.feature).
import type { StatusDoItem } from "@/domain/backlog/status";
import { progressoNoStatus, type ProgressoDoItem } from "@/domain/progresso/progresso";
import type { Episodio } from "@/domain/progresso/serie";
import { PAGINAS_NO_MAXIMO } from "@/domain/progresso/livro";

/** Onde a pessoa está: "Página 120 de 352", "Página 40" (sem o total) ou "T2 E5" (decidido em 08/12/2026). */
export function textoDoProgresso(progresso: ProgressoDoItem): string {
  if (progresso.midia === "serie") {
    if (progresso.onde === null) return "Nenhum episódio marcado";
    return textoDoEpisodio(progresso.onde);
  }
  if (progresso.pagina === null) return "Nenhuma página registrada";
  const pagina = `Página ${numero(progresso.pagina)}`;
  return progresso.totalDePaginas === null ? pagina : `${pagina} de ${numero(progresso.totalDePaginas)}`;
}

/** O episódio da série: "T2 E5". */
export function textoDoEpisodio({ temporada, episodio }: Episodio): string {
  return `T${temporada} E${episodio}`;
}

/**
 * O progresso que o card da lista do Backlog mostra, ou null: nos mesmos status da página do
 * item, e só depois do primeiro registro (decidido em 07/12/2026, no PR #104).
 */
export function progressoDoCard(item: { status: StatusDoItem; progresso: ProgressoDoItem | null }): ProgressoDoItem | null {
  const { progresso } = item;
  if (progresso === null || progressoNoStatus(item.status) === "escondido") return null;
  const registrado = progresso.midia === "livro" ? progresso.pagina !== null : progresso.onde !== null;
  return registrado ? progresso : null;
}

/** A barra em texto: "34%". */
export function textoDaBarra(porcento: number): string {
  return `${porcento}%`;
}

/**
 * A página depois de um atalho (−1, +1, +5…), sem passar da primeira nem da última. Com o campo
 * vazio ou com um número quebrado, o atalho soma na página salva.
 */
export function somarPaginas(digitada: string, soma: number, salva: number | null, total: number | null): number {
  const escrita = Number(digitada);
  const base = digitada.trim() !== "" && Number.isInteger(escrita) ? escrita : (salva ?? 0);
  return Math.min(total ?? PAGINAS_NO_MAXIMO, Math.max(1, base + soma));
}

/** Quanto a página do campo anda desde a salva: "+17 páginas desde a última vez". */
export function textoDoAvanco(avanco: number): string {
  const quantas = Math.abs(avanco);
  return `${avanco < 0 ? "−" : "+"}${numero(quantas)} ${quantas === 1 ? "página" : "páginas"} desde a última vez`;
}

/** O número com o separador de milhar do português: 10.000. */
function numero(valor: number): string {
  return valor.toLocaleString("pt-BR");
}
