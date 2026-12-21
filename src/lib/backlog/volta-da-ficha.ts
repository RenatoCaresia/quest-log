// A volta da ficha ao mesmo ponto do Backlog (15/12/2026): o card de onde a pessoa saiu na mesma
// altura da tela, com o foco. Vale para o "← Backlog" e para o voltar do navegador; quem chega pela
// barra do app começa do alto.

/** De onde a pessoa saiu: o card, o lugar dele na lista e a altura em que ele estava na janela. */
export type SaidaDoBacklog = { id: string; posicao: number; altura: number };

// O voltar do navegador devolve a entrada do histórico de onde a pessoa saiu, e o ponto vai marcado
// nela. Ouvir o popstate não serve: o do Next vem antes, e o React redesenha a lista dentro dele.
const MARCA = "voltaDaFicha";

let saida: SaidaDoBacklog | null = null;
let voltando = false;

/** A do app. Só muda com cliques e na volta, no navegador: o servidor nunca a usa. */
export const voltaDaFicha = {
  /** Um card abriu a ficha dele. */
  sair(nova: SaidaDoBacklog) {
    saida = nova;
    voltando = false;
    window.history.replaceState({ ...window.history.state, [MARCA]: nova }, "");
  },
  /** O "← Backlog" da ficha, que abre uma entrada nova no histórico. */
  voltar() {
    voltando = true;
  },
  /** Se há um ponto para onde voltar. */
  temSaida: () => saida !== null,
  /** Se a estante foi desmontada, reabre o destaque antes de devolver o foco ao link. */
  obraDaVolta(): string | null {
    if (!saida) return null;
    return voltando || window.history.state?.[MARCA]?.id === saida.id ? saida.id : null;
  },
  /** O Backlog apareceu: o ponto da volta, uma vez só, ou null para quem veio de outro lugar. */
  chegar(): SaidaDoBacklog | null {
    const { [MARCA]: marcada, ...resto } = (window.history.state ?? {}) as Record<string, unknown>;
    if (marcada) window.history.replaceState(resto, "");
    const daqui = voltando ? saida : ((marcada as SaidaDoBacklog | undefined) ?? null);
    saida = null;
    voltando = false;
    return daqui;
  },
};
