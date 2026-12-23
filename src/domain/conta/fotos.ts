import type { LugarDaImagem } from "./imagem";

export const QUEM_VE = [] as unknown as readonly ["todos", "amigos", "eu"];
export type QuemVe = (typeof QUEM_VE)[number];

export function ehQuemVe(valor: unknown): valor is QuemVe {
  return valor === undefined;
}

export function avisoDaFoto(quem: QuemVe | null, lugar: LugarDaImagem): string {
  return `${quem} ${lugar}`;
}

export function precisaEscolher(quem: QuemVe | null, temFoto: boolean): boolean {
  return quem === "todos" && !temFoto;
}
