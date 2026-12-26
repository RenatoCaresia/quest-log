import { ImageResponse } from "next/og";
import { capaDoCard } from "@/lib/story/capa";
import { pecasDaImagem } from "@/lib/story/pecas";
import { doCatalogo, midiaDe } from "./catalogo";
import { ImagemDoLink, TAMANHO_DA_IMAGEM } from "./ImagemDoLink";

export const alt = "A capa e o título da obra no Quest Log";
export const size = TAMANHO_DA_IMAGEM;
export const contentType = "image/png";

/** A que saiu inteira vale um dia na rede da hospedagem. A que saiu sem algo que existe é refeita logo. */
const INTEIRA = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const PELA_METADE = "public, max-age=60";

/** A prévia do link (QL-09), só com o que o catálogo público diz: nada de quem abriu nem de quem mandou. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!midiaDe(id)) return new Response(null, { status: 404 });
  const [obra, { logo, fonts }] = await Promise.all([doCatalogo(id), pecasDaImagem()]);
  const capa = await capaDoCard(obra?.capa ?? null);
  const inteira = obra && (capa || !obra.capa);
  return new ImageResponse(<ImagemDoLink obra={obra} capa={capa} logo={logo} />, {
    ...size,
    fonts,
    headers: { "Cache-Control": inteira ? INTEIRA : PELA_METADE },
  });
}
