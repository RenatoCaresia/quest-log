import type { Avatar } from "./avatar";
import { biografiaParaGuardar } from "./biografia";
import { nomeParaGuardar } from "./nome";
import { usuarioParaGuardar } from "./usuario";
import type { Fundo, Moldura } from "./vestir";

/**
 * O cartão de identidade como ele fica guardado (QL-13). Sem o e-mail nem o id da conta: um dia, outra
 * pessoa pode vê-lo.
 */
export type Cartao = {
  nome: string | null;
  usuario: string | null;
  biografia: string | null;
  avatar: Avatar | null;
  fundo: Fundo;
  moldura: Moldura;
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
    const { avatar, fundo, moldura } = rascunho;
    return { cartao: { ...nome, ...usuario, ...biografia, avatar, fundo, moldura } };
  }
  return {
    problemas: {
      ...(typeof nome === "string" && { nome }),
      ...(typeof usuario === "string" && { usuario }),
      ...(typeof biografia === "string" && { biografia }),
    },
  };
}
