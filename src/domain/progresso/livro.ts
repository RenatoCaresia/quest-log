// O progresso de um livro (QL-10, docs/features/ql-10-progresso.feature): a página em que a
// pessoa está e o total de páginas da edição dela. O banco confere as mesmas regras
// (supabase/migrations/20261207190000_progresso.sql).

/** Até quantas páginas um livro tem (decidido em 07/12/2026). */
export const PAGINAS_NO_MAXIMO = 10_000;

/** A página vai de 1 ao total; sem o total, até o máximo. */
export function paginaValida(pagina: number, total: number | null): boolean {
  return Number.isInteger(pagina) && pagina >= 1 && pagina <= (total ?? PAGINAS_NO_MAXIMO);
}

/** O total vai de 1 a 10.000 e não fica menor que a página em que a pessoa está. */
export function totalValido(total: number, pagina: number | null): boolean {
  return paginaValida(total, null) && total >= (pagina ?? 1);
}
