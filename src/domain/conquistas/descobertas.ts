// As conquistas que a pessoa descobriu (QL-06, docs/features/ql-06-conquistas.feature, regra "o
// Perfil guarda só o que eu descobri"). Aqui só entra o que já foi descoberto: as condições, e
// quantas conquistas existem, ficam no banco, e a tela nunca as recebe.

/** As raridades, na ordem em que o Perfil as mostra: da mais comum à mais rara. */
export const RARIDADES = ["incomum", "rara", "epica", "lendaria"] as const;

export type Raridade = (typeof RARIDADES)[number];

/** O que as regras olham em cada descoberta. */
export type DescobertaNaColecao = {
  id: string;
  raridade: Raridade;
  xp: number;
  /** Quando foi descoberta (ISO 8601). */
  em: string;
};

/** As descobertas na ordem da coleção. */
export function daMaisRecente<T extends DescobertaNaColecao>(descobertas: readonly T[]): T[] {
  return [...descobertas].sort((a, b) => Date.parse(b.em) - Date.parse(a.em));
}
