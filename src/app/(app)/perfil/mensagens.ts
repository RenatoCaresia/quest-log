import type { Problemas } from "@/domain/conta/cartao";
import { TAMANHO_MAXIMO_DA_BIOGRAFIA } from "@/domain/conta/biografia";
import { TAMANHO_MAXIMO_DO_NOME } from "@/domain/conta/nome";

// Os avisos de "Editar perfil", que a ação e a janela dividem (docs/features/ql-13-perfil.feature).
export const FORMATO_DO_USUARIO = "De 3 a 20 letras minúsculas, números ou _.";
export const USUARIO_EM_USO = "Este nome de usuário já tem dono.";
export const CARTAO_SALVO = "Perfil atualizado.";
export const ERRO_DO_CARTAO = "Não deu para salvar agora. Tente de novo.";

export type ErrosDoCartao = { [campo in keyof Problemas]?: string };

/** Os problemas de cada campo, por escrito. Um nome do app também "já tem dono". */
export function errosDoCartao({ nome, usuario, biografia }: Problemas): ErrosDoCartao {
  return {
    ...(nome && { nome: `O nome tem no máximo ${TAMANHO_MAXIMO_DO_NOME} caracteres.` }),
    ...(usuario && { usuario: usuario === "formato" ? FORMATO_DO_USUARIO : USUARIO_EM_USO }),
    ...(biografia && { biografia: `A biografia tem no máximo ${TAMANHO_MAXIMO_DA_BIOGRAFIA} caracteres.` }),
  };
}
