/** O pedaço da resposta do supabase.auth.signUp() que importa para o cadastro. */
export type RespostaDoCadastro = {
  data: { user: { identities?: unknown[] | null } | null };
  error: { code?: string } | null;
};

export type ResultadoDoCadastro = "confirme-o-email" | "email-ja-tem-conta" | "erro";

export function resultadoDoCadastro(resposta: RespostaDoCadastro): ResultadoDoCadastro {
  if (resposta.error?.code === "user_already_exists") return "email-ja-tem-conta";
  if (resposta.error) return "erro";
  if (resposta.data.user?.identities?.length === 0) return "email-ja-tem-conta";
  return "confirme-o-email";
}
