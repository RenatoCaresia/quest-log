import type { LugarDaImagem } from "./imagem";

// Quem vê as fotos do cartão (QL-13): docs/features/ql-13-perfil.feature, 23/12/2026. Os valores também estão no
// banco, em supabase/migrations/20261223210000_fotos_para_os_outros.sql, que é quem decide.

export const QUEM_VE = ["todos", "amigos", "eu"] as const;
export type QuemVe = (typeof QUEM_VE)[number];
export const NOMES_DE_QUEM_VE: Record<QuemVe, string> = { todos: "Todo mundo", amigos: "Só amigos", eu: "Só eu" };

export function ehQuemVe(valor: unknown): valor is QuemVe {
  return QUEM_VE.some((opcao) => opcao === valor);
}

/** Quem pode ver uma foto em uso. Sem escolha (null), só a pessoa. O fundo aparece só no cartão, que é dos amigos. */
export function avisoDaFoto(quem: QuemVe | null, lugar: LugarDaImagem): string {
  if (quem === "todos" && lugar === "avatar") return "Quem tem conta no Quest Log pode ver esta foto.";
  return quem === null || quem === "eu" ? "Só você vê esta foto." : "Seus amigos podem ver esta foto.";
}

/** Quem importou uma foto quando ninguém mais a via escolhe antes de ela aparecer para alguém. */
export function precisaEscolher(quem: QuemVe | null, temFoto: boolean): boolean {
  return quem === null && temFoto;
}
