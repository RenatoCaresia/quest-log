/** O pedaço da resposta do supabase.auth.signUp() que importa para o cadastro. */
export type RespostaDoCadastro = {
  data: { user: { identities?: unknown[] | null } | null };
  error: { code?: string } | null;
};

export type ResultadoDoCadastro = "confirme-o-email" | "email-ja-tem-conta" | "erro";

/**
 * Traduz a resposta do Supabase ao criar a conta no que a tela vai mostrar.
 *
 * Com a confirmação de e-mail ligada, e-mail repetido não vem como erro: o Supabase
 * devolve um usuário falso, sem identidades, para não revelar quem tem conta.
 * Mesmo assim, avisamos "já tem conta", por decisão da QL-01 (docs/backlog/QL-01.md).
 */
export function resultadoDoCadastro({ data, error }: RespostaDoCadastro): ResultadoDoCadastro {
  if (error) return error.code === "user_already_exists" ? "email-ja-tem-conta" : "erro";
  if (data.user?.identities?.length === 0) return "email-ja-tem-conta";
  return "confirme-o-email";
}
