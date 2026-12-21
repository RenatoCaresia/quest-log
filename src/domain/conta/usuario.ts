/** O nome de usuário como ele fica guardado, ou o que impede. */
export type NomeDeUsuario = { usuario: string | null } | "formato" | "reservado";

export function usuarioParaGuardar(texto: string): NomeDeUsuario {
  return { usuario: texto };
}
