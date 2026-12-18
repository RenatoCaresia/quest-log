import { NextResponse } from "next/server";
import { FUSO_PADRAO } from "@/lib/conta/fuso";
import { montarMeusDados, nomeDoArquivo, type DadosDoBanco } from "@/lib/conta/meus-dados";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * O arquivo com tudo o que o app guarda de quem entrou (QL-12): GET /api/meus-dados. O banco só
 * devolve as linhas da própria conta, e nenhum cache guarda a resposta.
 */
export async function GET() {
  const supabase = await criarClienteDoServidor();
  const { data: quem } = await supabase.auth.getUser();
  if (!quem.user?.email) return NextResponse.json({ erro: "Entre na sua conta para baixar os seus dados." }, { status: 401 });

  const { data, error } = await supabase.rpc("meus_dados");
  if (error) {
    console.error("[Conta] não deu para montar a cópia dos dados", { codigo: error.code });
    return NextResponse.json({ erro: "Não deu para baixar agora." }, { status: 500 });
  }
  const banco = data as DadosDoBanco;
  const relogio = { agora: new Date(), fuso: banco.conta.fuso ?? FUSO_PADRAO };
  const arquivo = montarMeusDados({ email: quem.user.email, criadaEm: quem.user.created_at }, banco, relogio);
  return new NextResponse(JSON.stringify(arquivo, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${nomeDoArquivo(relogio)}"`,
      "cache-control": "private, no-store",
    },
  });
}
