import { ehItemAGanhar, type ItemAGanhar } from "./itens";

/**
 * Os desenhos livres, que a pessoa pode escolher no lugar da inicial desde o começo (QL-12). São os do próprio app,
 * e não uma foto. Um desenho novo entra aqui e na regra contas_avatar_existe, no banco.
 */
export const AVATARES = ["claquete", "televisao", "controle", "livro", "coracao", "estrela"] as const;

export type AvatarLivre = (typeof AVATARES)[number];
/** Um desenho livre ou um que se ganha (QL-13). */
export type Avatar = AvatarLivre | ItemAGanhar<"avatar">;

/** Se o que veio de fora é um dos desenhos. */
export function ehAvatar(valor: unknown): valor is Avatar {
  return ehItemAGanhar("avatar", valor) || (AVATARES as readonly unknown[]).includes(valor);
}
