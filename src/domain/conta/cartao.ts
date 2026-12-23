import type { Avatar } from "./avatar";
import { biografiaParaGuardar } from "./biografia";
import { ENQUADRAMENTO_INICIAL, moverImagem, mudarZoom, type ImagemPropria } from "./imagem";
import { nomeParaGuardar } from "./nome";
import { usuarioParaGuardar } from "./usuario";
import type { Fundo, Moldura, Titulo } from "./vestir";

/**
 * O cartão de identidade como ele fica guardado (QL-13). Sem o e-mail nem o id da conta: um dia, outra
 * pessoa pode vê-lo.
 */
export type Cartao = {
  nome: string | null;
  usuario: string | null;
  biografia: string | null;
  /** Um desenho, a imagem própria ou, sem escolha, a inicial. */
  avatar: Avatar | "imagem" | null;
  fundo: Fundo | "imagem";
  moldura: Moldura;
  /** O título escolhido, no lugar do título do nível (fatia 9). */
  titulo: Titulo | null;
  /** As imagens próprias guardadas, que continuam entre as opções mesmo quando o cartão usa um desenho (fatia 3). */
  imagemDoAvatar: ImagemPropria | null;
  imagemDoFundo: ImagemPropria | null;
};

/** O cartão enquanto a pessoa mexe nele: os textos como estão nos campos. */
export type Rascunho = Omit<Cartao, "nome" | "usuario" | "biografia"> & { nome: string; usuario: string; biografia: string };

/** O que impede cada campo de ser salvo. */
export type Problemas = { nome?: "longo"; usuario?: "formato" | "reservado"; biografia?: "longa" };

/** O cartão inteiro, pronto para guardar, ou o que impede. Um campo com problema segura todos: nada é salvo pela metade. */
export function cartaoParaGuardar(rascunho: Rascunho): { cartao: Cartao; problemas?: undefined } | { cartao?: undefined; problemas: Problemas } {
  const nome = nomeParaGuardar(rascunho.nome);
  const usuario = usuarioParaGuardar(rascunho.usuario);
  const biografia = biografiaParaGuardar(rascunho.biografia);
  if (typeof nome === "object" && typeof usuario === "object" && typeof biografia === "object") {
    // Campo por campo: o que chega de fora não leva outra coluna junto.
    const { moldura, titulo } = rascunho;
    const imagemDoAvatar = imagemParaGuardar(rascunho.imagemDoAvatar);
    const imagemDoFundo = imagemParaGuardar(rascunho.imagemDoFundo);
    // "Imagem" sem a imagem guardada volta ao comum: a inicial no avatar, a fita virgem no fundo.
    const avatar = rascunho.avatar === "imagem" && !imagemDoAvatar ? null : rascunho.avatar;
    const fundo = rascunho.fundo === "imagem" && !imagemDoFundo ? "fita" : rascunho.fundo;
    return { cartao: { ...nome, ...usuario, ...biografia, avatar, fundo, moldura, titulo, imagemDoAvatar, imagemDoFundo } };
  }
  return {
    problemas: {
      ...(typeof nome === "string" && { nome }),
      ...(typeof usuario === "string" && { usuario }),
      ...(typeof biografia === "string" && { biografia }),
    },
  };
}

/** A imagem como ela fica guardada: o caminho e o enquadramento dentro dos limites. Um valor sem número volta ao inicial. */
function imagemParaGuardar(imagem: ImagemPropria | null): ImagemPropria | null {
  if (!imagem) return null;
  const numero = (valor: number, inicial: number) => (Number.isFinite(valor) ? valor : inicial);
  const { x, y, zoom } = ENQUADRAMENTO_INICIAL;
  const enquadramento = mudarZoom(moverImagem({ x: numero(imagem.x, x), y: numero(imagem.y, y), zoom: 1 }, 0, 0), numero(imagem.zoom, zoom));
  return { caminho: imagem.caminho, ...enquadramento };
}
