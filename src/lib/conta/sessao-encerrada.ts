/** O pedaço da resposta do supabase.auth.getUser() que importa. */
export type RespostaDeQuemE = { error: { code?: string; name?: string } | null };

/**
 * Se a sessão deste aparelho acabou do lado do servidor: a senha foi trocada em outro aparelho, ou a
 * conta foi excluída (QL-12). Uma falha de rede não conta: quem está sem conexão continua na conta.
 */
export function sessaoEncerrada({ error }: RespostaDeQuemE): boolean {
  return error?.code === "session_not_found" || error?.code === "user_not_found" || error?.name === "AuthSessionMissingError";
}
