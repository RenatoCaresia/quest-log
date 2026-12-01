/**
 * Regra da QL-01: a senha tem no mínimo 8 caracteres, no cadastro e na senha nova.
 * O mesmo número vai na dica do formulário e na configuração do Supabase Auth.
 */
export const TAMANHO_MINIMO_DA_SENHA = 8;

export function senhaValida(senha: string): boolean {
  return senha.length >= TAMANHO_MINIMO_DA_SENHA;
}
