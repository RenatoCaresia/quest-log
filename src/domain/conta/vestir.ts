// O que veste o cartão de identidade (QL-13). Só os itens livres: os que se desbloqueiam entram depois de a
// lista ser decidida (docs/regras-do-jogo.md, "Decisões pendentes"). Um item novo entra aqui e no banco, em
// contas_fundo_existe ou contas_moldura_existe.

export const FUNDOS = ["fita", "telhados"] as const;
export const MOLDURAS = ["simples", "quatro-cores"] as const;

export type Fundo = (typeof FUNDOS)[number];
export type Moldura = (typeof MOLDURAS)[number];

/** O fundo do cartão: o que a pessoa escolheu ou, sem escolha, a fita virgem. */
export function fundoDaConta(valor: unknown): Fundo {
  return FUNDOS.find((fundo) => fundo === valor) ?? "fita";
}

/** A moldura do avatar: a que a pessoa escolheu ou, sem escolha, a simples. */
export function molduraDaConta(valor: unknown): Moldura {
  return MOLDURAS.find((moldura) => moldura === valor) ?? "simples";
}

export function tituloDaConta(_valor: unknown): string | null {
  return null;
}

export function tituloDoCartao(_titulo: string | null, _nivel: number): string {
  return "";
}
