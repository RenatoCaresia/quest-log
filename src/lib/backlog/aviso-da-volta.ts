// O aviso na volta da ficha (docs/features/ql-04-concluir-e-avaliar.feature): "Matrix foi para
// Concluídos", uma vez só, no Backlog ou no Início. A ficha guarda o título concluído na sessão do
// navegador, e quem mostra o aviso o tira de lá. Assim, ele vale para o "← Backlog", o "← Início"
// e o voltar do navegador, e some ao recarregar.
import { consultaDosFiltros } from "./filtros-no-endereco";
import { SEM_FILTROS } from "@/domain/backlog/filtros";

const CHAVE = "quest-log:concluido-agora";

/** O título que acabou de ir para Concluídos. */
export type ConcluidoAgora = { id: string; titulo: string };

/** Onde o título fica guardado: a sessão do navegador, ou outra no teste. */
export type Guarda = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** A sessão do navegador, ou null no servidor e quando o navegador a bloqueia. */
function sessaoDoNavegador(): Guarda | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Guarda o título que acabou de ser concluído, no lugar de um anterior. */
export function guardarConcluido(concluido: ConcluidoAgora, guarda = sessaoDoNavegador()): void {
  try {
    guarda?.setItem(CHAVE, JSON.stringify(concluido));
  } catch {
    // Sessão cheia ou bloqueada: fica sem o aviso, e nada quebra.
  }
}

/** Esquece o título, se for ele o guardado: a conclusão foi desfeita antes da volta. */
export function esquecerConcluido(id: string, guarda = sessaoDoNavegador()): void {
  if (lerConcluido(guarda)?.id !== id) return;
  try {
    guarda?.removeItem(CHAVE);
  } catch {
    // Sessão bloqueada: não havia o que esquecer.
  }
}

/** O título guardado, que sai da sessão: o aviso aparece uma vez só. */
export function tirarConcluido(guarda = sessaoDoNavegador()): ConcluidoAgora | null {
  const concluido = lerConcluido(guarda);
  try {
    guarda?.removeItem(CHAVE);
  } catch {
    // Sessão bloqueada: não havia o que tirar.
  }
  return concluido;
}

function lerConcluido(guarda: Guarda | null): ConcluidoAgora | null {
  try {
    const texto = guarda?.getItem(CHAVE);
    if (!texto) return null;
    const valor: unknown = JSON.parse(texto);
    if (typeof valor !== "object" || valor === null) return null;
    const { id, titulo } = valor as Record<string, unknown>;
    return typeof id === "string" && typeof titulo === "string" ? { id, titulo } : null;
  } catch {
    // Um valor que não é JSON (outra versão do app, ou mexido à mão) vale como nenhum.
    return null;
  }
}

/** "Matrix foi para Concluídos". */
export function textoDoAvisoDaVolta(titulo: string): string {
  return `${titulo} foi para Concluídos`;
}

/** O Backlog filtrado por "Concluído": /backlog?status=concluido. */
export const ENDERECO_DOS_CONCLUIDOS = `/backlog${consultaDosFiltros({ ...SEM_FILTROS, status: "concluido" })}`;
