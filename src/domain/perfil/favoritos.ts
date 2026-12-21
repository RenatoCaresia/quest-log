import type { StatusDoItem } from "../backlog/status";

/** Quantas obras cabem na prateleira do Perfil (QL-13). */
export const LUGARES_DOS_FAVORITOS = 6;

/** O que uma obra do backlog precisa ter para entrar nos seis. */
export type ObraParaFavorito = { status: StatusDoItem; coracao: boolean };

/** As obras com o coração, em qualquer status, e as concluídas. */
export function podeSerFavorita(obra: ObraParaFavorito): boolean {
  return obra.coracao || obra.status === "concluido";
}

/** Uma obra do backlog, como a janela de escolher precisa. */
export type ObraDoBacklog = ObraParaFavorito & { id: string; titulo: string };

/**
 * O que dá para escolher, em dois grupos: primeiro as obras com o coração, depois as outras concluídas.
 * Ficam de fora as que já estão entre os seis. A procura ignora acentos e maiúsculas.
 */
export function opcoesDeFavorito<T extends ObraDoBacklog>(
  obras: T[],
  escolhidas: string[],
  termo: string,
): { comCoracao: T[]; concluidas: T[] } {
  const procurado = semAcento(termo.trim());
  const daqui = obras.filter(
    (obra) => podeSerFavorita(obra) && !escolhidas.includes(obra.id) && semAcento(obra.titulo).includes(procurado),
  );
  return { comCoracao: daqui.filter((obra) => obra.coracao), concluidas: daqui.filter((obra) => !obra.coracao) };
}

/** Sem acentos e em minúsculas, para "orbita" achar "Órbita". */
const semAcento = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Põe a obra no primeiro lugar vazio. */
export function escolher(favoritos: string[], id: string): string[] {
  if (favoritos.length >= LUGARES_DOS_FAVORITOS || favoritos.includes(id)) return favoritos;
  return [...favoritos, id];
}

/** Leva a obra para outro lugar, contado do zero; as outras andam um lugar. */
export function levar(favoritos: string[], id: string, para: number): string[] {
  if (!favoritos.includes(id) || para < 0 || para >= favoritos.length) return favoritos;
  const novos = tirar(favoritos, id);
  novos.splice(para, 0, id);
  return novos;
}

/** Tira a obra, e as que vinham depois andam um lugar. */
export function tirar(favoritos: string[], id: string): string[] {
  return favoritos.filter((cada) => cada !== id);
}

/** O botão do primeiro lugar vazio, ou nada com a prateleira cheia. */
export function conviteDosFavoritos(quantos: number): string | null {
  if (quantos >= LUGARES_DOS_FAVORITOS) return null;
  return quantos === 0 ? "Escolher o primeiro" : "Escolher mais um";
}

/** O que o leitor de tela ouve depois de levar uma obra: o lugar contado do zero vira "lugar 1". */
export function lugarDito(titulo: string, lugar: number, total: number): string {
  return `${titulo}: lugar ${lugar + 1} de ${total}.`;
}
