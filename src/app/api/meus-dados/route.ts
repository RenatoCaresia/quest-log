import { NextResponse } from "next/server";
import { FUSO_PADRAO } from "@/lib/conta/fuso";
import { imagemEmTexto } from "@/lib/conta/imagens";
import { montarMeusDados, nomeDoArquivo, type DadosDoBanco } from "@/lib/conta/meus-dados";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * O arquivo com tudo o que o app guarda de quem entrou (QL-12): GET /api/meus-dados. O banco só
 * devolve as linhas da própria conta, e nenhum cache guarda a resposta. As imagens próprias do cartão (QL-13)
 * vão dentro do arquivo, em texto.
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
  const caminhos = [banco.conta.imagem_do_avatar?.caminho, banco.conta.imagem_do_fundo?.caminho].filter((caminho): caminho is string => !!caminho);
  const imagens = new Map<string, string>();
  for (const caminho of caminhos) {
    const emTexto = await imagemEmTexto(supabase, caminho);
    if (emTexto) imagens.set(caminho, emTexto);
  }
  const arquivo = montarMeusDados({ email: quem.user.email, criadaEm: quem.user.created_at }, banco, relogio, imagens);
  const { data: publicacoes, error: erroPublicacoes } = await supabase.rpc("avaliacoes_ler", { pedido: { exportar: true } });
  if (erroPublicacoes) return NextResponse.json({ erro: "Não deu para baixar agora." }, { status: 500 });
  const completo = publicacoes && Object.values(publicacoes).some(Boolean) ? { ...arquivo, avaliacoesPublicas: publicacoes } : arquivo;
  return new NextResponse(JSON.stringify(completo, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${nomeDoArquivo(relogio)}"`,
      "cache-control": "private, no-store",
    },
  });
}
