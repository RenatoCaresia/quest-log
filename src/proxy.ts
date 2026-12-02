import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/sessao";

// O proxy (no Next 15 e antes, "middleware") roda antes de cada página.
export async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  // Não roda para arquivos estáticos: código do Next, otimização de imagens e imagens.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
