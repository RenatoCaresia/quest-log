// Regras da barra do app, em docs/features/s2-02-barra-do-app.feature.

/** As telas que têm lugar na barra: uma fita no celular, uma tecla ou o campo no computador. */
export type Tela = "inicio" | "backlog" | "busca" | "quests" | "perfil";

/** As telas na ordem das fitas do celular, da esquerda para a direita. */
export const TELAS: readonly Tela[] = ["inicio", "backlog", "busca", "quests", "perfil"];

/** A tela da barra que corresponde ao endereço aberto, ou null fora do app. */
export function telaDaRota(caminho: string): Tela | null {
  return TELAS.find((tela) => caminho === `/${tela}` || caminho.startsWith(`/${tela}/`)) ?? null;
}

/**
 * A fita embaixo do dedo, de 0 (Início) a 4 (Perfil), quando ele arrasta pela barra.
 * As cinco fitas dividem a largura da barra em partes iguais.
 */
/** As fitas do celular, da esquerda para a direita. Desde 14/12/2026, a Busca é a linha em cima delas. */
export const FITAS: readonly Tela[] = TELAS;

export function fitaEmbaixoDoDedo(x: number, largura: number): number {
  const fita = Math.floor(x / (largura / TELAS.length));
  return Math.min(TELAS.length - 1, Math.max(0, fita));
}

/** A partir de quantos px o dedo deixa de tocar e passa a arrastar (o valor do protótipo aprovado). */
export const LIMITE_DO_ARRASTO = 8;

/** Se o movimento do dedo, para qualquer lado, já conta como arrastar em vez de tocar. */
export function virouArrasto(deslocamento: number): boolean {
  return Math.abs(deslocamento) >= LIMITE_DO_ARRASTO;
}

/** As telas que são teclas na barra do computador. A Busca é o campo, e o Perfil fica no canto. */
export const TECLAS: readonly Tela[] = ["inicio", "backlog", "quests"];

/** A tecla que a pessoa acabou de apertar no computador, e em que endereço ela estava. */
export type TeclaApertada = { tela: Tela; caminho: string };

/**
 * A tecla que fica travada embaixo na barra do computador. A que acabou de ser apertada
 * trava na hora, sem esperar a tela nova carregar; assim que o endereço muda (pelo aperto
 * ou pelo Voltar do navegador), quem manda é o endereço.
 */
export function teclaTravada(caminho: string, apertada: TeclaApertada | null): Tela | null {
  if (apertada && apertada.caminho === caminho) return apertada.tela;
  const tela = telaDaRota(caminho);
  return tela !== null && TECLAS.includes(tela) ? tela : null;
}
