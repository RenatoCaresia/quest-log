import type { Enquadramento, LugarDaImagem } from "@/domain/conta/imagem";
import type { ImagemNaTela } from "./imagens";

/** A foto de outra pessoa como o banco manda: o enquadramento e a versão, que muda quando ela troca de foto. */
export type FotoDeOutro = Enquadramento & { versao: string };

/**
 * A foto de outra pessoa pronta para a tela (QL-13). O endereço é do app, com a chave pública da pessoa: não
 * leva o id da conta. A rota confere a cada pedido se quem está vendo ainda pode ver.
 */
export function fotoNaTela(chave: string, lugar: LugarDaImagem, foto: FotoDeOutro | null | undefined): ImagemNaTela | null {
  if (!foto) return null;
  const { versao, x, y, zoom } = foto;
  return { caminho: "", x, y, zoom, url: `/api/fotos/${encodeURIComponent(chave)}/${lugar}?v=${encodeURIComponent(versao)}` };
}
