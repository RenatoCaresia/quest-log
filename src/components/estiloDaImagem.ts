import type { CSSProperties } from "react";
import type { Enquadramento } from "@/domain/conta/imagem";

/** Mostra só o pedaço escolhido de uma imagem própria (QL-13): o ponto do centro e o zoom em volta dele. */
export function estiloDaImagem({ x, y, zoom }: Enquadramento): CSSProperties {
  return { objectPosition: `${x}% ${y}%`, transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` };
}
