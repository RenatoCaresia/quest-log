import type { Avatar } from "./avatar";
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

export function cartaoParaGuardar(rascunho: Rascunho): { cartao: Cartao; problemas?: undefined } | { cartao?: undefined; problemas: Problemas } {
  return { cartao: rascunho };
}
