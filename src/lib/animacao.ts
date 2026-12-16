// As ferramentas das animações feitas por código, como a comemoração de concluir (QL-05): esperar,
// contar e animar, sempre com um jeito de parar no meio quando a pessoa sai da tela.

/** Se a tela fica parada: a pessoa pediu menos movimento, ou o navegador não anima. */
export function semMovimento(): boolean {
  if (typeof Element === "undefined" || !("animate" in Element.prototype)) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** Espera um tempo; se o sinal parar antes, a promessa falha e o resto não acontece. */
export function espera(ms: number, sinal: AbortSignal): Promise<void> {
  return new Promise((seguir, parar) => {
    if (sinal.aborted) return parar(sinal.reason);
    const aoParar = () => {
      clearTimeout(relogio);
      parar(sinal.reason);
    };
    const relogio = setTimeout(() => {
      sinal.removeEventListener("abort", aoParar);
      seguir();
    }, ms);
    sinal.addEventListener("abort", aoParar, { once: true });
  });
}

/** Vai de um número a outro, rápido no começo e devagar no fim, avisando a cada quadro da tela. */
export function contar(de: number, ate: number, ms: number, sinal: AbortSignal, cada: (valor: number) => void): Promise<void> {
  return new Promise((seguir, parar) => {
    let comeco: number | null = null;
    const quadro = (agora: number) => {
      if (sinal.aborted) return parar(sinal.reason);
      comeco ??= agora;
      const parte = Math.min(1, (agora - comeco) / ms);
      cada(Math.round(de + (ate - de) * (1 - (1 - parte) ** 2.4)));
      if (parte < 1) requestAnimationFrame(quadro);
      else seguir();
    };
    requestAnimationFrame(quadro);
  });
}

/** Algo que acontece num instante de uma cena, em segundos. */
type NaHora = { em: number };

/**
 * Segue uma cena pelo relógio dela (o da música, na descoberta de uma conquista): a cada quadro da
 * tela, faz o que já passou da hora, na ordem, e diz em que instante está. Um quadro atrasado não
 * perde nada. Se o sinal parar antes do fim, o resto não acontece.
 */
export function seguir<T extends NaHora>(
  cena: { momentos: readonly T[]; fim: number },
  relogio: () => number,
  sinal: AbortSignal,
  cada: { momento: (momento: T) => void; quadro: (agora: number) => void },
): Promise<void> {
  return new Promise((acabou) => {
    let proximo = 0;
    const quadro = () => {
      if (sinal.aborted) return;
      const agora = relogio();
      while (proximo < cena.momentos.length && cena.momentos[proximo].em <= agora) cada.momento(cena.momentos[proximo++]);
      cada.quadro(Math.max(0, agora));
      if (agora >= cena.fim) acabou();
      else requestAnimationFrame(quadro);
    };
    if (sinal.aborted) return acabou();
    sinal.addEventListener("abort", () => acabou(), { once: true });
    quadro();
  });
}

/** Anima um elemento, a não ser que a tela fique parada. No fim, quem manda é o CSS dele. */
export function animar(elemento: Element | null | undefined, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
  if (!elemento || semMovimento()) return null;
  return elemento.animate(quadros, { fill: "backwards", easing: "cubic-bezier(.2,.8,.3,1)", ...opcoes });
}
