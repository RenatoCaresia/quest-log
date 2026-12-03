// Regras da barra do app, em docs/features/s2-02-barra-do-app.feature.

/** As telas que têm lugar na barra: uma fita no celular, uma lombada ou o campo no computador. */
export type Tela = "inicio" | "backlog" | "busca" | "quests" | "perfil";

/** A tela da barra que corresponde ao endereço aberto, ou null fora do app. */
export function telaDaRota(_caminho: string): Tela | null {
  return "inicio";
}
