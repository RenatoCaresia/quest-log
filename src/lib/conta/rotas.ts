export type SituacaoDaRota = { caminho: string; logado: boolean };

/** Para onde mandar a pessoa antes de abrir a página, ou null para seguir. */
export function destinoDaRota(_situacao: SituacaoDaRota): string | null {
  return null;
}
