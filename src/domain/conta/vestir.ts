export const FUNDOS = ["fita", "telhados"] as const;
export const MOLDURAS = ["simples", "quatro-cores"] as const;

export type Fundo = (typeof FUNDOS)[number];
export type Moldura = (typeof MOLDURAS)[number];

export function fundoDaConta(_valor: unknown): Fundo {
  return "telhados";
}

export function molduraDaConta(_valor: unknown): Moldura {
  return "quatro-cores";
}
