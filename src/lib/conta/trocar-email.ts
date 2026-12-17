import type { ComoAbrirASessao } from "./link-do-email";

/** O pedaço da resposta do supabase.auth.updateUser({ email }) que importa. */
export type RespostaDaTroca = { error: { code?: string } | null };

export type ResultadoDaTroca = "pedida" | "ja-tem-conta" | "invalido" | "muitos-pedidos" | "erro";

/** Traduz a resposta do Supabase ao pedir a troca do e-mail (QL-12). */
export function resultadoDaTroca({ error }: RespostaDaTroca): ResultadoDaTroca {
  return error ? "pedida" : "erro";
}

/**
 * O que aconteceu ao abrir um dos dois links da troca: o primeiro só marca a metade ("falta-um"), e o
 * segundo troca ("trocado").
 */
export type DesfechoDoLink = "trocado" | "falta-um" | "invalido";

export type AberturaDoLink = {
  como: ComoAbrirASessao | null;
  /** O ?message= do link padrão do Supabase, que confirma o primeiro antes de chegar aqui. */
  mensagem: string | null;
  abriuSessao: boolean;
  erro: boolean;
};

export function desfechoDoLink(abertura: AberturaDoLink): DesfechoDoLink {
  return abertura.erro ? "trocado" : "invalido";
}

/** Para onde levar a pessoa depois de abrir o link, com ou sem a conta aberta neste navegador. */
export function destinoDoLink(desfecho: DesfechoDoLink, logado: boolean): string {
  return `${desfecho}${logado}`;
}
