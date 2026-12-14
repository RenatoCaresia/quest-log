/** Menos que isso coberto é a barra de endereço do navegador encolhendo, e não o teclado. */
const MINIMO_DO_TECLADO = 150;

/**
 * Quantos px do fim da janela o teclado do celular cobre, ou 0 se ele está fechado. A janela é
 * window.innerHeight; a área visível é a altura e o topo de window.visualViewport.
 */
export function alturaDoTeclado(janela: number, visivel: number, topoVisivel: number): number {
  const coberto = janela - visivel - topoVisivel;
  return coberto >= MINIMO_DO_TECLADO ? coberto : 0;
}
