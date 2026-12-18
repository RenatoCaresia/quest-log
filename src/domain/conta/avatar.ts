/**
 * Os desenhos que a pessoa pode escolher no lugar da inicial (QL-12). São os do próprio app, e não uma
 * foto. Um desenho novo entra aqui e na regra contas_avatar_existe, no banco.
 */
export const AVATARES = ["claquete", "televisao", "controle", "livro", "coracao", "estrela"] as const;

export type Avatar = (typeof AVATARES)[number];

/** Se o que veio de fora é um dos desenhos. */
export function ehAvatar(valor: unknown): valor is Avatar {
  return (AVATARES as readonly unknown[]).includes(valor);
}
