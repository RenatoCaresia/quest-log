// O aviso na volta da ficha (docs/features/ql-04-concluir-e-avaliar.feature): "Matrix foi para
// Minha estante", uma vez só, no Backlog ou no Início. A ficha guarda a mudança de status na sessão do
// navegador, e a tela da volta a tira de lá. Assim, ele vale para o "← Backlog", o "← Início" e o
// voltar do navegador, e some ao recarregar.
import { SEM_FILTROS } from "@/domain/backlog/filtros";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import { consultaDosFiltros } from "./filtros-no-endereco";

const CHAVE = "quest-log:mudou-de-status";

/** O título que acabou de mudar de status na ficha. */
export type MudancaDeStatus = { titulo: string; status: StatusDoItem };

/** O que o aviso diz, e o link para onde o título foi. */
export type AvisoDaVolta = { texto: string; link: string; href: string };

/** Onde a mudança fica guardada: a sessão do navegador, ou outra no teste. */
export type Guarda = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** A sessão do navegador, ou null no servidor e quando o navegador a bloqueia. */
function sessaoDoNavegador(): Guarda | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Guarda a última mudança de status, no lugar de uma anterior. */
export function guardarMudanca(mudanca: MudancaDeStatus, guarda = sessaoDoNavegador()): void {
  try {
    guarda?.setItem(CHAVE, JSON.stringify(mudanca));
  } catch {
    // Sessão cheia ou bloqueada: fica sem o aviso, e nada quebra.
  }
}

/** A mudança guardada, que sai da sessão: o aviso aparece uma vez só. */
export function tirarMudanca(guarda = sessaoDoNavegador()): MudancaDeStatus | null {
  const mudanca = lerMudanca(guarda);
  try {
    guarda?.removeItem(CHAVE);
  } catch {
    // Sessão bloqueada: não havia o que tirar.
  }
  return mudanca;
}

function lerMudanca(guarda: Guarda | null): MudancaDeStatus | null {
  try {
    const texto = guarda?.getItem(CHAVE);
    if (!texto) return null;
    const valor: unknown = JSON.parse(texto);
    if (typeof valor !== "object" || valor === null) return null;
    const { titulo, status } = valor as Record<string, unknown>;
    return typeof titulo === "string" && STATUS.includes(status as StatusDoItem) ? { titulo, status: status as StatusDoItem } : null;
  } catch {
    // Um valor que não é JSON (outra versão do app, ou mexido à mão) vale como nenhum.
    return null;
  }
}

/** Para onde o título foi e o link que leva até lá, em cada status. */
const DESTINOS: Record<StatusDoItem, readonly [nome: string, link: string]> = {
  quero: ["a lista", "Ver na lista"],
  em_andamento: ["Em andamento", "Ver em andamento"],
  pausado: ["Pausados", "Ver nos pausados"],
  concluido: ["Minha estante", "Ver na estante"],
  abandonado: ["Abandonados", "Ver nos abandonados"],
};

/**
 * O aviso de uma mudança. Concluir avisa sempre. Os outros status, só quando a obra saiu do filtro
 * ligado no Backlog, para ninguém achar que ela sumiu (15/12/2026); sem filtro de status, e no
 * Início, não há aviso.
 */
export function avisoDaVolta({ titulo, status }: MudancaDeStatus, filtro: StatusDoItem | null): AvisoDaVolta | null {
  if (status !== "concluido" && (filtro === null || filtro === status)) return null;
  const [nome, link] = DESTINOS[status];
  return { texto: `${titulo} foi para ${nome}`, link, href: `/backlog${consultaDosFiltros({ ...SEM_FILTROS, status })}` };
}
