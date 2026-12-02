import { comoAbrirASessao } from "@/lib/conta/link-do-email";
import { criarClienteDoServidor } from "./servidor";

/**
 * Abre a sessão a partir do link de um e-mail de conta e diz se deu certo.
 * Aceita os dois formatos de link:
 * - o dos nossos modelos (?token_hash=…&type=…), que funciona em qualquer aparelho;
 * - o do modelo padrão do Supabase (?code=…), que só funciona no navegador que pediu
 *   o e-mail. É o que staging e produção usam até termos um SMTP próprio.
 */
export async function abrirSessaoDoLink(parametros: URLSearchParams): Promise<boolean> {
  const como = comoAbrirASessao(parametros);
  if (!como) return false;

  const supabase = await criarClienteDoServidor();
  const { error } =
    como.metodo === "token"
      ? await supabase.auth.verifyOtp({ type: como.tipo, token_hash: como.tokenHash })
      : await supabase.auth.exchangeCodeForSession(como.codigo);
  return !error;
}
