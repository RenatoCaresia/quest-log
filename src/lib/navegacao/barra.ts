// Regras da barra do app, em docs/features/s2-02-barra-do-app.feature.

/** As telas que têm lugar na barra: uma fita no celular, uma lombada ou o campo no computador. */
export type Tela = "inicio" | "backlog" | "busca" | "quests" | "perfil";

const TELAS: Tela[] = ["inicio", "backlog", "busca", "quests", "perfil"];

/** A tela da barra que corresponde ao endereço aberto, ou null fora do app. */
export function telaDaRota(caminho: string): Tela | null {
  return TELAS.find((tela) => caminho === `/${tela}` || caminho.startsWith(`/${tela}/`)) ?? null;
}

/**
 * A fita embaixo do dedo, de 0 (Início) a 4 (Perfil), quando ele arrasta pela barra.
 * As cinco fitas dividem a largura da barra em partes iguais.
 */
export function fitaEmbaixoDoDedo(x: number, largura: number): number {
  const fita = Math.floor(x / (largura / TELAS.length));
  return Math.min(TELAS.length - 1, Math.max(0, fita));
}
