/** A ficha de um título do backlog. Ela sabe que a pessoa veio da Busca, e volta para ela. */
export function enderecoDaFicha(id: string): string {
  return `/backlog/${id}?de=busca`;
}

/** A página de um título que não está no backlog, dentro do app (24/12/2026). */
export function enderecoDaMidia(id: string): string {
  return `/busca/${id}`;
}
