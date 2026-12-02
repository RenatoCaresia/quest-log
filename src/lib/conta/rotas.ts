export type SituacaoDaRota = { caminho: string; logado: boolean };

const PAGINAS_DO_APP = ["/inicio", "/backlog", "/quests", "/perfil"];

function ePaginaDoApp(caminho: string) {
  return PAGINAS_DO_APP.some((pagina) => caminho === pagina || caminho.startsWith(`${pagina}/`));
}

/** Para onde mandar a pessoa antes de abrir a página, ou null para seguir. */
export function destinoDaRota({ caminho, logado }: SituacaoDaRota): string | null {
  if (!logado && ePaginaDoApp(caminho)) return `/entrar?proximo=${encodeURIComponent(caminho)}`;
  return null;
}
