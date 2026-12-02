import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { configDoSupabase } from "./config";

/**
 * Renova o token de quem está logado antes de cada página e grava os cookies novos.
 * É o que faz a sessão continuar até a pessoa sair (QL-01), sem pedir a senha de novo.
 * Devolve também se há alguém logado, para o proxy decidir para onde a pessoa vai.
 */
export async function atualizarSessao(request: NextRequest) {
  const { url, chavePublicavel } = configDoSupabase();
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(url, chavePublicavel, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGravar, cabecalhos) {
        cookiesParaGravar.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        cookiesParaGravar.forEach(({ name, value, options }) =>
          resposta.cookies.set(name, value, options),
        );
        // Cabeçalhos que impedem a Vercel (ou outro cache) de guardar uma resposta
        // com o cookie de alguém e entregá-la para outra pessoa.
        Object.entries(cabecalhos).forEach(([nome, valor]) => resposta.headers.set(nome, valor));
      },
    },
  });

  // Não coloque código entre createServerClient e getClaims(): é aqui que o token é renovado.
  const { data } = await supabase.auth.getClaims();

  // Devolva esta resposta como está. Uma resposta nova perderia os cookies da sessão;
  // para redirecionar, use redirecionarMantendoASessao.
  return { resposta, logado: Boolean(data?.claims) };
}

/** Redireciona sem perder os cookies renovados nem os cabeçalhos que impedem o cache. */
export function redirecionarMantendoASessao(destino: URL, resposta: NextResponse) {
  const redirecionamento = NextResponse.redirect(destino);
  resposta.cookies.getAll().forEach((cookie) => redirecionamento.cookies.set(cookie));
  for (const nome of ["cache-control", "expires", "pragma"]) {
    const valor = resposta.headers.get(nome);
    if (valor) redirecionamento.headers.set(nome, valor);
  }
  return redirecionamento;
}
