import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configDoSupabase } from "./config";

/**
 * Cliente do Supabase para o servidor: Server Components, Server Actions e Route Handlers.
 * A sessão vem dos cookies da requisição. Para saber quem está logado, use
 * supabase.auth.getClaims(), que confere a assinatura do token; nunca getSession().
 */
export async function criarClienteDoServidor() {
  const { url, chavePublicavel } = configDoSupabase();
  const cookieStore = await cookies();

  return createServerClient(url, chavePublicavel, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesParaGravar) {
        try {
          cookiesParaGravar.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components não podem gravar cookies. Não tem problema:
          // o proxy (src/proxy.ts) renova a sessão antes de cada página.
        }
      },
    },
  });
}
