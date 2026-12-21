/** O maior nome de usuário (QL-13). O campo para aqui. */
export const TAMANHO_MAXIMO_DO_USUARIO = 20;

const FORMATO = /^[a-z0-9_]{3,20}$/;

/** Os nomes do próprio app, que ninguém pode usar. O banco tem a mesma lista, em contas_usuario_livre. */
export const RESERVADOS = ["astralyze", "questlog", "quest_log", "admin", "suporte", "ajuda", "perfil", "conta", "moderacao"] as const;

/** O nome de usuário como ele fica guardado, com null para ficar sem nenhum, ou o que impede. */
export type NomeDeUsuario = { usuario: string | null } | "formato" | "reservado";

/**
 * O que a pessoa digitou, pronto para guardar: sem os espaços das pontas e em minúsculas. Se ele já é de
 * outra pessoa, só o banco sabe.
 */
export function usuarioParaGuardar(texto: string): NomeDeUsuario {
  const usuario = texto.trim().toLowerCase();
  if (!usuario) return { usuario: null };
  if (!FORMATO.test(usuario)) return "formato";
  return (RESERVADOS as readonly string[]).includes(usuario) ? "reservado" : { usuario };
}
