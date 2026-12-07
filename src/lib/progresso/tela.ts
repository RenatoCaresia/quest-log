// O que a tela escreve sobre o progresso (QL-10, docs/features/ql-10-progresso.feature).
import type { StatusDoItem } from "@/domain/backlog/status";
import { progressoNoStatus, type ProgressoDoItem } from "@/domain/progresso/progresso";

/** Onde a pessoa está: "página 120 de 352", "página 40" (sem o total) ou "T2 · E5". */
export function textoDoProgresso(progresso: ProgressoDoItem): string {
  if (progresso.midia === "serie") {
    if (progresso.onde === null) return "Nenhum episódio marcado";
    return `T${progresso.onde.temporada} · E${progresso.onde.episodio}`;
  }
  if (progresso.pagina === null) return "Nenhuma página registrada";
  const pagina = `página ${numero(progresso.pagina)}`;
  return progresso.totalDePaginas === null ? pagina : `${pagina} de ${numero(progresso.totalDePaginas)}`;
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

/** O número com o separador de milhar do português: 10.000. */
function numero(valor: number): string {
  return valor.toLocaleString("pt-BR");
}
