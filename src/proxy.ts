import type { NextRequest } from "next/server";
import { destinoDaRota } from "@/lib/conta/rotas";
import { atualizarSessao, redirecionarMantendoASessao } from "@/lib/supabase/sessao";

// O proxy (no Next 15 e antes, "middleware") roda antes de cada página:
// renova a sessão e decide se a pessoa pode abrir a página (S1-02).
export async function proxy(request: NextRequest) {
  const { resposta, logado } = await atualizarSessao(request);
  const destino = destinoDaRota({ caminho: request.nextUrl.pathname, logado });
  if (!destino) return resposta;
  return redirecionarMantendoASessao(new URL(destino, request.url), resposta);
}

export const config = {
  // Não roda para arquivos estáticos: código do Next, otimização de imagens e imagens.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
