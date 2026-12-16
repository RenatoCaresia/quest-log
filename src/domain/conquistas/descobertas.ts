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

/**
 * As descobertas na ordem da coleção: da mais recente à mais antiga. As da mesma ação têm o mesmo
 * instante e ficam como na cena: a mais rara primeiro e, na mesma raridade, a de maior XP. O id só
 * desempata o resto, para a ordem nunca mudar sozinha.
 */
export function daMaisRecente<T extends DescobertaNaColecao>(descobertas: readonly T[]): T[] {
  return [...descobertas].sort(
    (a, b) =>
      Date.parse(b.em) - Date.parse(a.em) ||
      RARIDADES.indexOf(b.raridade) - RARIDADES.indexOf(a.raridade) ||
      b.xp - a.xp ||
      a.id.localeCompare(b.id),
  );
}

/** Quantas descobertas há de cada raridade, contando as que não têm nenhuma. */
export function contarPorRaridade(descobertas: readonly Pick<DescobertaNaColecao, "raridade">[]): Record<Raridade, number> {
  const contagem = { incomum: 0, rara: 0, epica: 0, lendaria: 0 };
  for (const { raridade } of descobertas) contagem[raridade]++;
  return contagem;
}

/** Só as descobertas de uma raridade; todas, sem nenhuma escolhida. */
export function daRaridade<T extends Pick<DescobertaNaColecao, "raridade">>(descobertas: readonly T[], raridade: Raridade | null): T[] {
  return descobertas.filter((descoberta) => raridade === null || descoberta.raridade === raridade);
}
