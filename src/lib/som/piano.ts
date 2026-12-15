// O piano elétrico da comemoração (QL-05, escolhido pelo Renato em 15/12/2026). Nenhum arquivo de
// áudio: cada nota é calculada aqui, como nos teclados dos anos 80, em que uma onda balança a outra
// (a síntese FM). São contas puras, que rodam num worker (piano.worker.ts).

/** Quantos pontos por segundo tem cada nota calculada. */
export const TAXA = 44_100;

const SEGUNDOS = 2.7;
const LETRAS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** O número da tecla no padrão MIDI: "A4" é 69, e "Eb3" é 51. */
export function teclaDaNota(nome: string): number {
  const partes = /^([A-G])([#b]?)(\d)$/.exec(nome);
  if (!partes) throw new RangeError(`Nota inválida: ${nome}. Use o nome e a oitava, como "Eb3".`);
  const [, letra, acidente, oitava] = partes;
  return 12 * (Number(oitava) + 1) + LETRAS[letra] + (acidente === "#" ? 1 : acidente === "b" ? -1 : 0);
}

/** A frequência de uma tecla, em hertz: a 69 (o lá central) é 440. */
export function frequenciaDaTecla(tecla: number): number {
  return 440 * 2 ** ((tecla - 69) / 12);
}

/** A onda de uma nota do piano elétrico, de −1 a 1, com o ataque e o fim suaves, sem estalos. */
export function notaDoPiano(nome: string): Float32Array<ArrayBuffer> {
  const tecla = teclaDaNota(nome);
  const frequencia = frequenciaDaTecla(tecla);
  const passo = (2 * Math.PI * frequencia) / TAXA;
  // O brilho da lâmina, 14 vezes mais agudo; nas notas altas, 7, para caber no que se ouve.
  const lamina = frequencia * 14 < 15_000 ? 14 : 7;
  // Quanto mais grave a nota, mais ela demora a se apagar.
  const duracao = 1.05 * 2 ** (-(tecla - 60) / 30);
  const onda = new Float32Array(Math.round(SEGUNDOS * TAXA));
  // São 119 mil pontos por nota: multiplicar o ponto anterior dá o mesmo que refazer a exponencial
  // e os dois senos em cada um, e num celular isso aparece.
  const [apagaCorpo, apagaBatida, apagaNota] = [0.8, 0.05, duracao].map((segundos) => Math.exp(-1 / (segundos * TAXA)));
  let [corpo, batida, nota] = [0.75, 0.3, 1];
  const doCorpo = seno(passo);
  const daLamina = seno(lamina * passo);
  for (let i = 0; i < onda.length; i++) {
    onda[i] = nota * Math.sin(passo * i + (corpo + 0.12) * doCorpo() + batida * daLamina());
    corpo *= apagaCorpo;
    batida *= apagaBatida;
    nota *= apagaNota;
  }
  return acabar(onda);
}

/** O seno de 0, 1, 2… passos, cada um a partir dos dois anteriores. */
function seno(passo: number): () => number {
  const dobro = 2 * Math.cos(passo);
  let anterior = Math.sin(-2 * passo);
  let atual = Math.sin(-passo);
  return () => {
    [anterior, atual] = [atual, dobro * atual - anterior];
    return atual;
  };
}

/** Suaviza as duas pontas (2 ms no ataque e 1 s no fim) e leva o pico a 1. */
function acabar(onda: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const ataque = Math.round(0.002 * TAXA);
  const fim = TAXA;
  for (let i = 0; i < ataque; i++) onda[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / ataque);
  for (let i = 0; i < fim; i++) onda[onda.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fim);
  const pico = onda.reduce((maior, ponto) => Math.max(maior, Math.abs(ponto)), 0);
  for (let i = 0; i < onda.length; i++) onda[i] /= pico;
  return onda;
}
