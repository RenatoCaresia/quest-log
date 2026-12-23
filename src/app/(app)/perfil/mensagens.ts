import type { Problemas } from "@/domain/conta/cartao";
import { TAMANHO_MAXIMO_DA_BIOGRAFIA } from "@/domain/conta/biografia";
import { TAMANHO_MAXIMO_DO_NOME } from "@/domain/conta/nome";

// Os avisos de "Editar perfil", que a ação e a janela dividem (docs/features/ql-13-perfil.feature).
export const FORMATO_DO_USUARIO = "De 3 a 20 letras minúsculas, números ou _.";
export const USUARIO_EM_USO = "Este nome de usuário já tem dono.";
export const CARTAO_SALVO = "Perfil atualizado.";
export const ERRO_DO_CARTAO = "Não deu para salvar agora. Tente de novo.";

/** No lugar dos itens que se ganham, se o servidor não respondeu (fatia 9). */
export const ERRO_AO_LER_OS_ITENS = "Não deu para abrir os itens que se ganham agora. Recarregue a página.";

export type ErrosDoCartao = { [campo in keyof Problemas]?: string };

/** Os problemas de cada campo, por escrito. Um nome do app também "já tem dono". */
export function errosDoCartao({ nome, usuario, biografia }: Problemas): ErrosDoCartao {
  return {
    ...(nome && { nome: `O nome tem no máximo ${TAMANHO_MAXIMO_DO_NOME} caracteres.` }),
    ...(usuario && { usuario: usuario === "formato" ? FORMATO_DO_USUARIO : USUARIO_EM_USO }),
    ...(biografia && { biografia: `A biografia tem no máximo ${TAMANHO_MAXIMO_DA_BIOGRAFIA} caracteres.` }),
  };
}

// Os favoritos do Perfil (QL-13, fatia 2).
export const ERRO_DOS_FAVORITOS = "Não deu para salvar os favoritos agora. Tente de novo.";
export const CONVITE_DOS_FAVORITOS = "Seis lugares para o que mais marcou você: filme, série, livro ou jogo.";
export const SEM_OBRAS_PARA_FAVORITO = "Seus favoritos saem das obras que você concluiu ou marcou com o coração.";

// As conquistas fixadas (QL-13, fatia 7). Só aparecem para quem já descobriu alguma.
export const ERRO_DAS_FIXADAS = "Não deu para salvar as fixadas agora. Tente de novo.";
export const ERRO_AO_LER_AS_FIXADAS = "Não deu para abrir as fixadas agora. Recarregue a página.";

/** O progresso registrado no Perfil (QL-13, fatia 4), quando a gravação nem chega ao servidor. */
export const ERRO_DO_PROGRESSO = "Não deu para salvar agora. Tente de novo.";

/** Quem vê as fotos (QL-13, 23/12/2026). */
export const FOTOS_SALVAS = "Escolha salva.";
export const ERRO_DE_QUEM_VE = "Não deu para salvar a escolha agora. Tente de novo.";

/** Os avisos da imagem própria (QL-13, fatia 3). */
export const IMAGEM_DE_OUTRO_TIPO = "Escolha uma imagem JPG, PNG ou WebP.";
export const IMAGEM_GRANDE = "A imagem passa de 5 MB. Escolha uma menor.";
export const IMAGEM_QUE_NAO_ABRE = "Não foi possível abrir esta imagem. Tente outra.";
export const ERRO_AO_ENVIAR_A_IMAGEM = "Não deu para enviar a imagem agora. Tente de novo.";
