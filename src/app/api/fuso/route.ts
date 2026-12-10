import { NextResponse, type NextRequest } from "next/server";
import { responderFuso } from "@/lib/conta/fuso";
import { gravarFusoDaConta } from "@/lib/conta/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Guarda na conta o fuso do navegador de quem entrou: POST /api/fuso com { fuso } (QL-06).
 * É uma rota, e não uma Server Action, porque o app a chama sozinho ao abrir, e não a pessoa.
 * As regras estão em src/lib/conta/fuso.ts.
 */
export async function POST(request: NextRequest) {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  const { status, corpo } = await responderFuso({
    logado: Boolean(data?.claims),
    corpo: await request.json().catch(() => null),
    gravar: (fuso) => gravarFusoDaConta(supabase, fuso),
  });
  return NextResponse.json(corpo, { status });
}
