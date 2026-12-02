/** O pedaço da resposta do supabase.auth.signUp() que importa para o cadastro. */
export type RespostaDoCadastro = {
  data: { user: { identities?: unknown[] | null } | null };
  error: { code?: string } | null;
};

export type ResultadoDoCadastro = "confirme-o-email" | "email-ja-tem-conta" | "erro";

export function resultadoDoCadastro(_resposta: RespostaDoCadastro): ResultadoDoCadastro {
  return "confirme-o-email";
}
