import { BALDE_DAS_IMAGENS } from "@/lib/conta/balde-das-imagens";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

const CHAVE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/**
 * A foto do cartão de uma pessoa (QL-13): GET /api/fotos/<chave pública>/<avatar ou fundo>. Quem decide é o banco,
 * com a sessão de quem pede, tanto aqui (foto_do_perfil) quanto no Storage. O navegador guarda a foto, mas
 * pergunta de novo a cada vez (no-cache): quem perde o direito de ver deixa de ver ao recarregar.
 */
export async function GET(pedido: Request, { params }: { params: Promise<{ chave: string; lugar: string }> }) {
  const { chave, lugar } = await params;
  if (!CHAVE.test(chave) || (lugar !== "avatar" && lugar !== "fundo")) return semFoto(404);

  const supabase = await criarClienteDoServidor();
  const { data: caminho, error } = await supabase.rpc("foto_do_perfil", { chave, parte: lugar });
  if (error) {
    // Sem sessão, o banco nem deixa perguntar.
    if (error.code !== "42501") console.error("[Conta] não deu para saber se a foto pode ser vista", { codigo: error.code });
    return semFoto(error.code === "42501" ? 401 : 500);
  }
  if (typeof caminho !== "string") return semFoto(404);

  const versao = `"${caminho.split("/").pop()}"`;
  const cabecalhos = { "cache-control": "private, no-cache", etag: versao, vary: "Cookie" };
  if (pedido.headers.get("if-none-match")?.includes(versao)) return new Response(null, { status: 304, headers: cabecalhos });

  const { data: foto, error: erroDoStorage } = await supabase.storage.from(BALDE_DAS_IMAGENS).download(caminho);
  if (erroDoStorage || !foto) {
    console.error("[Conta] não deu para abrir a foto de uma pessoa", { mensagem: erroDoStorage?.message });
    return semFoto(404);
  }
  return new Response(foto, { headers: { ...cabecalhos, "content-type": "image/jpeg", "x-content-type-options": "nosniff" } });
}

function semFoto(status: number) {
  return new Response(null, { status, headers: { "cache-control": "private, no-store" } });
}
