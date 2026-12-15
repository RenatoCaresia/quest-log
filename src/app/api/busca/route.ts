import { NextResponse, type NextRequest } from "next/server";
import { consultarBacklogDaBusca } from "@/lib/backlog/servidor";
import { fontesDaBusca } from "@/lib/busca/fontes/servidor";
import { responderBusca } from "@/lib/busca/rota";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * A busca nas três APIs, chamada pela tela enquanto a pessoa digita: /api/busca?q=duna
 * As chaves das APIs ficam aqui, no servidor; o navegador só recebe os resultados.
 * As regras estão em src/lib/busca/rota.ts e docs/features/ql-02-busca.feature.
 */
export async function GET(request: NextRequest) {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  const { status, corpo } = await responderBusca({
    logado: Boolean(data?.claims),
    termo: request.nextUrl.searchParams.get("q"),
    fontes: fontesDaBusca,
    // O que já está no backlog de quem buscou, para o selo (QL-03) e a prévia do computador.
    consultarBacklog: (ids) => consultarBacklogDaBusca(supabase, ids),
  });
  return NextResponse.json(corpo, { status });
}
