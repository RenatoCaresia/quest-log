import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { CardDeStory, nomeDoArquivo, TAMANHO_DO_CARD } from "@/lib/story/card";
import { dadosDoCard } from "@/lib/story/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * O card de story de um item concluído de quem entrou: /api/story/<id na fonte>, uma imagem de
 * 1080 × 1920 (QL-09, docs/features/ql-09-compartilhar.feature).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return new Response("Entre para gerar o card.", { status: 401 });

  const { id } = await params;
  const dados = await dadosDoCard(supabase, id);
  if (dados === "nao-achou") return new Response("Nenhum item concluído com esse id.", { status: 404 });
  if (dados === "falhou") return new Response("Não deu para gerar o card agora.", { status: 500 });

  try {
    const [regular, negrito, logo] = await Promise.all([
      readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-regular.woff")),
      readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-bold.woff")),
      readFile(join(process.cwd(), "public/logo.svg"), "base64"),
    ]);
    return new ImageResponse(<CardDeStory {...dados} logo={`data:image/svg+xml;base64,${logo}`} />, {
      ...TAMANHO_DO_CARD,
      fonts: [
        { name: "Adventor", data: regular, weight: 400, style: "normal" },
        { name: "Adventor", data: negrito, weight: 700, style: "normal" },
      ],
      headers: {
        "Content-Disposition": `inline; filename="${nomeDoArquivo(dados.titulo)}"`,
        // O card é de quem entrou: nada de guardar no caminho.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (erro) {
    console.error("[Story] não deu para desenhar o card", { mensagem: erro instanceof Error ? erro.message : String(erro) });
    return new Response("Não deu para gerar o card agora.", { status: 500 });
  }
}
