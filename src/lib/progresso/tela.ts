// O que a tela escreve sobre o progresso (QL-10, docs/features/ql-10-progresso.feature).
import type { ProgressoDoItem } from "@/domain/progresso/progresso";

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

/** A barra em texto: "34%". */
export function textoDaBarra(porcento: number): string {
  return `${porcento}%`;
}

/** O número com o separador de milhar do português: 10.000. */
function numero(valor: number): string {
  return valor.toLocaleString("pt-BR");
}
