import type { ComoAbrirASessao } from "./link-do-email";

/** O pedaço da resposta do supabase.auth.updateUser({ email }) que importa. */
export type RespostaDaTroca = { error: { code?: string } | null };

export type ResultadoDaTroca = "pedida" | "ja-tem-conta" | "invalido" | "muitos-pedidos" | "erro";

/** Traduz a resposta do Supabase ao pedir a troca do e-mail (QL-12). */
export function resultadoDaTroca({ error }: RespostaDaTroca): ResultadoDaTroca {
  switch (error?.code) {
    case undefined:
      return error ? "erro" : "pedida";
    case "email_exists":
      return "ja-tem-conta";
    case "email_address_invalid":
    case "validation_failed":
      return "invalido";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "muitos-pedidos";
    default:
      return "erro";
  }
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

export function desfechoDoLink({ como, mensagem, abriuSessao, erro }: AberturaDoLink): DesfechoDoLink {
  if (como === null) return mensagem && !erro ? "falta-um" : "invalido";
  // No link padrão, o Supabase só manda o código depois de trocar. Abrir em outro navegador não deixa
  // entrar, mas a troca já valeu.
  if (como.metodo === "codigo") return "trocado";
  if (erro) return "invalido";
  return abriuSessao ? "trocado" : "falta-um";
}

/** Para onde levar a pessoa depois de abrir o link, com ou sem a conta aberta neste navegador. */
export function destinoDoLink(desfecho: DesfechoDoLink, logado: boolean): string {
  if (logado) return `/perfil/conta?email=${desfecho}`;
  return desfecho === "invalido" ? "/entrar?link=invalido" : `/entrar?email=${desfecho}`;
}
