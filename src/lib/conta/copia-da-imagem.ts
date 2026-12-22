// A cópia menor de uma imagem própria (QL-13, fatia 3), feita no aparelho. Redesenhar a foto numa tela deixa
// para trás o que o arquivo guarda além dos pixels, como o lugar onde ela foi tirada: o original nunca sai do
// aparelho. Roda só no navegador.
import { medidasDaCopia, type LugarDaImagem } from "@/domain/conta/imagem";

/** A qualidade do JPG: o bastante para o cartão, com um arquivo pequeno. */
const QUALIDADE = 0.86;

/** A cópia em JPG, com até 512 px no avatar e 1600 px no fundo. Recusa um arquivo que não abre como imagem. */
export async function copiaDaImagem(arquivo: Blob, lugar: LugarDaImagem): Promise<Blob> {
  // O navegador já desvira a foto conforme o arquivo diz, antes de a orientação se perder com o resto.
  const mapa = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  try {
    const { largura, altura } = medidasDaCopia({ largura: mapa.width, altura: mapa.height }, lugar);
    const tela = document.createElement("canvas");
    tela.width = largura;
    tela.height = altura;
    const contexto = tela.getContext("2d");
    if (!contexto) throw new Error("sem tela para desenhar");
    // O JPG não tem transparência: o que era transparente fica com o escuro do cartão.
    contexto.fillStyle = "#0b0813";
    contexto.fillRect(0, 0, largura, altura);
    contexto.drawImage(mapa, 0, 0, largura, altura);
    return await new Promise((pronto, falhou) =>
      tela.toBlob((copia) => (copia ? pronto(copia) : falhou(new Error("sem cópia"))), "image/jpeg", QUALIDADE),
    );
  } finally {
    mapa.close();
  }
}
