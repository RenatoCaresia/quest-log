export type SituacaoDaRota = { caminho: string; logado: boolean };

/** Para onde mandar a pessoa antes de abrir a página, ou null para seguir. */
export function destinoDaRota({ caminho, logado }: SituacaoDaRota): string | null {
  if (!logado) return `/entrar?proximo=${encodeURIComponent(caminho)}`;
  return null;
}
