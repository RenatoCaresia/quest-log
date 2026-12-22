// A ordem do que está em andamento no Início (QL-08, o Início em lista, decidido em 14/12/2026).

/** Um item em andamento: o id e desde quando está em andamento (o início ou a retomada). */
export type ItemDaRetomada = { id: string; statusDesde: string };

/**
 * Os itens em andamento, do que foi começado, retomado ou avançado por último para o mais antigo.
 * `ultimosAvancos` traz, por id, quando o último progresso foi salvo.
 */
export function ordemDaRetomada<T extends ItemDaRetomada>(itens: readonly T[], ultimosAvancos: Readonly<Record<string, string>>): T[] {
  // O que vale é o mais recente entre o início (ou a retomada) e o último progresso salvo: um
  // progresso de antes de uma pausa não passa na frente da retomada.
  const quando = (item: T) => Math.max(Date.parse(item.statusDesde), Date.parse(ultimosAvancos[item.id] ?? item.statusDesde));
  // No mesmo instante, o id desempata: a ordem não depende de como o banco devolveu os itens.
  // Dois itens nunca têm o mesmo id no backlog de uma pessoa, e por isso não há o empate do id.
  return [...itens].sort((um, outro) => quando(outro) - quando(um) || (um.id < outro.id ? -1 : 1));
}

/**
 * Os itens na ordem em que a tela já os mostrava (QL-13): salvar um deles o levaria para o primeiro
 * lugar, debaixo do dedo da pessoa. Quem não estava na tela vai para o fim. null é a ordem do banco.
 */
export function naOrdemDeAntes<T extends { id: string }>(itens: readonly T[], antes: readonly string[] | null): T[] {
  if (antes === null) return [...itens];
  const lugar = ({ id }: T) => (antes.includes(id) ? antes.indexOf(id) : antes.length);
  return [...itens].sort((um, outro) => lugar(um) - lugar(outro));
}
