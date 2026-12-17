import { NextResponse, type NextRequest } from "next/server";
import { comoAbrirASessao } from "@/lib/conta/link-do-email";
import { desfechoDoLink, destinoDoLink } from "@/lib/conta/trocar-email";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Um dos dois links da troca de e-mail (QL-12): o primeiro marca a metade, e o segundo troca. Aceita o
 * link do nosso modelo e o do modelo padrão do Supabase, como em src/lib/supabase/abrir-sessao-do-link.ts.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const como = comoAbrirASessao(searchParams);
  const supabase = await criarClienteDoServidor();

  let abriuSessao = false;
  let erro = searchParams.has("error");
  if (como) {
    const { data, error } =
      como.metodo === "token"
        ? await supabase.auth.verifyOtp({ type: "email_change", token_hash: como.tokenHash })
        : await supabase.auth.exchangeCodeForSession(como.codigo);
    abriuSessao = Boolean(data.session);
    erro = Boolean(error);
  }

  const desfecho = desfechoDoLink({ como, mensagem: searchParams.get("message"), abriuSessao, erro });
  const { data: quem } = await supabase.auth.getClaims();
  // Destinos fixos: o link nunca decide para onde a pessoa vai (evita redirecionamento aberto).
  return NextResponse.redirect(new URL(destinoDoLink(desfecho, Boolean(quem?.claims)), origin));
}
