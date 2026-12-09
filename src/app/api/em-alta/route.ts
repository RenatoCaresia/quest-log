import { NextResponse } from "next/server";
import { statusNoBacklog } from "@/lib/backlog/servidor";
import { fontesDoEmAlta } from "@/lib/busca/fontes/emAltaGuardado";
import { responderEmAlta } from "@/lib/busca/rota";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * O que está em alta na semana, para a busca vazia: /api/em-alta (QL-11).
 * As listas ficam guardadas no servidor (src/lib/busca/fontes/emAltaGuardado.ts); o que já
 * está no backlog é de cada pessoa e vem do banco a cada pedido.
 * As regras estão em src/lib/busca/rota.ts e docs/features/ql-11-em-alta.feature.
 */
export async function GET() {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  const { status, corpo } = await responderEmAlta({
    logado: Boolean(data?.claims),
    fontes: fontesDoEmAlta,
    statusNoBacklog: (ids) => statusNoBacklog(supabase, ids),
  });
  return NextResponse.json(corpo, { status });
}
