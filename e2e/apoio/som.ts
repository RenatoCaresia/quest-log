import type { Page } from "@playwright/test";

type Escuta = { notas: number; pico: number; estado: string };

/**
 * Escuta o que o app toca de verdade: além de contar as notas pedidas, mede o som que chega à
 * saída do aparelho. Uma nota pedida com o áudio ainda bloqueado pelo navegador conta, mas não
 * tem pico. Chame antes de abrir a página.
 */
export async function escutarOApp(page: Page) {
  await page.addInitScript(() => {
    const escuta: Escuta = { notas: 0, pico: 0, estado: "nenhum" };
    Object.assign(window, { escuta });
    const tocar = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...quando) {
      escuta.notas++;
      return tocar.apply(this, quando);
    };
    const ligar = AudioNode.prototype.connect as (...partes: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, ...partes: unknown[]) {
      if (partes[0] instanceof AudioDestinationNode) {
        const medidor = this.context.createAnalyser();
        const pontos = new Float32Array(medidor.fftSize);
        ligar.call(this, medidor);
        setInterval(() => {
          escuta.estado = this.context.state;
          medidor.getFloatTimeDomainData(pontos);
          for (const ponto of pontos) escuta.pico = Math.max(escuta.pico, Math.abs(ponto));
        }, 20);
      }
      return ligar.apply(this, partes);
    } as typeof AudioNode.prototype.connect;
  });
  return {
    /** O que tocou desde o último `zerar`. */
    ouvido: () => page.evaluate(() => ({ ...(window as unknown as { escuta: Escuta }).escuta })),
    zerar: () =>
      page.evaluate(() => {
        Object.assign((window as unknown as { escuta: Escuta }).escuta, { notas: 0, pico: 0 });
      }),
  };
}
