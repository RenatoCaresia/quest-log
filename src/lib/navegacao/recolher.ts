// O tamanho da barra do celular ao rolar, em docs/features/s2-02-barra-do-app.feature: 0 é a barra
// inteira, e 1, a recolhida. A rolagem diz aonde ela vai, e uma mola a leva até lá.

/** Quantos px de rolagem levam a barra de um tamanho ao outro. */
export const CAMINHO_DE_RECOLHER = 72;

/**
 * Aonde a barra vai depois de a página rolar: descer recolhe e subir devolve, na mesma medida. Perto
 * do topo ela abre antes, para chegar inteira junto com a página.
 */
export function recolherComARolagem(recolhida: number, deslocou: number, posicao: number): number {
  const destino = Math.min(1, Math.max(0, recolhida + deslocou / CAMINHO_DE_RECOLHER));
  return deslocou > 0 ? destino : Math.min(destino, posicao / CAMINHO_DE_RECOLHER);
}

/** Quando a rolagem para no meio do caminho, a barra termina no tamanho mais perto. */
export function terminarDeRecolher(recolhida: number): number {
  return recolhida >= 0.5 ? 1 : 0;
}

/** Onde a barra está e com que velocidade ela muda, por segundo. */
export type Mola = { valor: number; velocidade: number };

/** Quanto maior, mais depressa a mola chega. Com 20, uns 300 ms de uma ponta à outra. */
const RIGIDEZ = 20;

/**
 * Um passo da mola até o destino. Ela sai devagar, não passa do ponto e continua da velocidade em que
 * está quando o destino muda no meio: por isso nem um arranco nem uma inversão dão tranco.
 */
export function seguirComMola({ valor, velocidade }: Mola, destino: number, segundos: number): Mola {
  const distancia = valor - destino;
  const impulso = velocidade + RIGIDEZ * distancia;
  const resto = Math.exp(-RIGIDEZ * segundos);
  const novaDistancia = (distancia + impulso * segundos) * resto;
  const novaVelocidade = (velocidade - RIGIDEZ * impulso * segundos) * resto;
  if (Math.abs(novaDistancia) < 0.002 && Math.abs(novaVelocidade) < 0.05) return { valor: destino, velocidade: 0 };
  return { valor: destino + novaDistancia, velocidade: novaVelocidade };
}
