import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { CardDeStory, nomeDoArquivo, TAMANHO_DO_CARD } from "@/lib/story/card";
import { LIMITE_DA_FRASE, normalizarFrase } from "@/lib/story/frase";
import { dadosDoCard } from "@/lib/story/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Contexto = { params: Promise<{ id: string }> };
const PRIVADO = { "cache-control": "private, no-store" };

export function GET(_request: Request, contexto: Contexto) {
  return gerar(contexto);
}

export function POST(request: Request, contexto: Contexto) {
  return gerar(contexto, request);
}

async function gerar({ params }: Contexto, request?: Request) {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return new Response("Entre para gerar o card.", { status: 401, headers: PRIVADO });

  let frase = "";
  if (request) {
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return new Response(null, { status: 415, headers: PRIVADO });
    }
    const corpo: unknown = await request.json().catch(() => null);
    if (!corpo || typeof corpo !== "object" || !("frase" in corpo) || typeof corpo.frase !== "string" || corpo.frase.length > LIMITE_DA_FRASE) {
      return new Response("Frase inválida.", { status: 400, headers: PRIVADO });
    }
    frase = normalizarFrase(corpo.frase);
  }

  const { id } = await params;
  const dados = await dadosDoCard(supabase, id);
  if (dados === "nao-achou") return new Response("Nenhum item concluído com esse id.", { status: 404, headers: PRIVADO });
  if (dados === "falhou") return new Response("Não deu para gerar o card agora.", { status: 500, headers: PRIVADO });

  try {
    const [regular, negrito, logo] = await Promise.all([
      readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-regular.woff")),
      readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-bold.woff")),
      readFile(join(process.cwd(), "public/logo.svg"), "base64"),
    ]);
    return new ImageResponse(<CardDeStory {...dados} frase={frase} logo={`data:image/svg+xml;base64,${logo}`} />, {
      ...TAMANHO_DO_CARD,
      fonts: [
        { name: "Adventor", data: regular, weight: 400, style: "normal" },
        { name: "Adventor", data: negrito, weight: 700, style: "normal" },
      ],
      headers: {
        "Content-Disposition": `inline; filename="${nomeDoArquivo(dados.titulo)}"`,
        ...PRIVADO,
      },
    });
  } catch {
    return new Response("Não deu para gerar o card agora.", { status: 500, headers: PRIVADO });
  }
}
