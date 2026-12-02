export type SituacaoDaRota = { caminho: string; logado: boolean };

// Regras em docs/features/s1-02-paginas-protegidas.feature.

/** Páginas de quem entrou: sem login, a pessoa vai para a tela de entrar. */
const PAGINAS_DO_APP = ["/inicio", "/backlog", "/quests", "/perfil"];

/** Páginas para quem ainda não entrou: com login, a pessoa vai direto para o Início. */
const PAGINAS_DE_FORA = ["/", "/entrar", "/criar-conta"];

function ePaginaDoApp(caminho: string) {
  return PAGINAS_DO_APP.some((pagina) => caminho === pagina || caminho.startsWith(`${pagina}/`));
}

/** Para onde mandar a pessoa antes de abrir a página, ou null para seguir. */
export function destinoDaRota({ caminho, logado }: SituacaoDaRota): string | null {
  if (logado) return PAGINAS_DE_FORA.includes(caminho) ? "/inicio" : null;
  return ePaginaDoApp(caminho) ? `/entrar?proximo=${encodeURIComponent(caminho)}` : null;
}

/** Para onde ir depois de entrar, a partir do ?proximo= da tela de entrar. */
export function destinoDepoisDeEntrar(proximo: string | null): string {
  if (proximo?.startsWith("/") && !proximo.startsWith("//")) return proximo;
  return "/inicio";
}
