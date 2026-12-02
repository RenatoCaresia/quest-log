/** O pedaço da resposta do supabase.auth.signInWithPassword() que importa para entrar. */
export type RespostaDoLogin = {
  error: { code?: string } | null;
};

export type ResultadoDoLogin = "entrou" | "email-ou-senha-incorretos" | "email-nao-confirmado" | "erro";

export function resultadoDoLogin(resposta: RespostaDoLogin): ResultadoDoLogin {
  if (resposta.error) return "email-ou-senha-incorretos";
  return "entrou";
}
