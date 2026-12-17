import { NextResponse, type NextRequest } from "next/server";
import { responderFuso } from "@/lib/conta/fuso";
import { gravarFusoDaConta } from "@/lib/conta/servidor";
import { sessaoEncerrada } from "@/lib/conta/sessao-encerrada";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Guarda na conta o fuso do navegador de quem entrou: POST /api/fuso com { fuso } (QL-06).
 * É uma rota, e não uma Server Action, porque o app a chama sozinho ao abrir, e não a pessoa.
 * As regras estão em src/lib/conta/fuso.ts.
 *
 * Como o app a chama toda vez que abre, é aqui que um aparelho descobre que a sessão dele acabou em
 * outro lugar (QL-12): a senha foi trocada, ou a conta foi excluída. O token assinado continua valendo
 * por até uma hora, então a pergunta vai ao Auth.
 */
export async function POST(request: NextRequest) {
  const supabase = await criarClienteDoServidor();
  const quem = await supabase.auth.getUser();
  const encerrada = sessaoEncerrada(quem);
  if (encerrada) await supabase.auth.signOut({ scope: "local" });
  // Numa falha de rede com o Auth, vale o token: quem entrou não sai da conta por isso.
  const logado = !encerrada && (quem.data.user !== null || Boolean((await supabase.auth.getClaims()).data?.claims));
  const { status, corpo } = await responderFuso({
    logado,
    corpo: await request.json().catch(() => null),
    gravar: (fuso) => gravarFusoDaConta(supabase, fuso),
  });
  return NextResponse.json(corpo, { status });
}
