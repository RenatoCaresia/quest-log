/** O pedaço da resposta do supabase.auth.signInWithPassword() que importa para entrar. */
export type RespostaDoLogin = {
  error: { code?: string } | null;
};

export type ResultadoDoLogin = "entrou" | "email-ou-senha-incorretos" | "email-nao-confirmado" | "erro";

/**
 * Traduz a resposta do Supabase ao entrar no que a tela vai mostrar.
 * O erro de credenciais é genérico de propósito (QL-01): a tela não diz se o
 * e-mail existe, para ninguém descobrir quem usa o app testando endereços.
 */
export function resultadoDoLogin({ error }: RespostaDoLogin): ResultadoDoLogin {
  if (!error) return "entrou";
  switch (error.code) {
    case "invalid_credentials":
      return "email-ou-senha-incorretos";
    case "email_not_confirmed":
      return "email-nao-confirmado";
    default:
      return "erro";
  }
}
