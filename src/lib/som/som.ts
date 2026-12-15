// O som da comemoração de concluir (QL-05). Ele é um enfeite: sem Web Audio, com o som desligado
// ou se algo falhar, a comemoração segue igual, em silêncio.
import { FRASES, NOTAS_DAS_FRASES } from "./frases";
import { Motor } from "./motor";
import { somLigado } from "./preferencia";

/** Depois deste tempo sem tocar, o áudio do aparelho descansa. */
const DESCANSO_MS = 10_000;
/** O intervalo entre as estrelas da nota, o mesmo da animação. */
export const INTERVALO_DAS_ESTRELAS_MS = 55;

let aparelho: { audio: AudioContext; motor: Motor } | null = null;
let descanso: ReturnType<typeof setTimeout> | undefined;

function falhou(erro: unknown): void {
  console.error("[Som] a comemoração segue sem som", erro);
}

/** Monta o áudio e calcula as notas, enquanto a pessoa lê a pergunta de concluir. */
export function prepararOSom(): void {
  if (aparelho || !somLigado() || typeof AudioContext === "undefined") return;
  try {
    const audio = new AudioContext();
    const motor = new Motor(audio);
    aparelho = { audio, motor };
    const worker = new Worker(new URL("./piano.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: [nome, onda] }: MessageEvent<[string, Float32Array<ArrayBuffer>]>) => motor.guardar(nome, onda);
    worker.postMessage(NOTAS_DAS_FRASES);
  } catch (erro) {
    falhou(erro);
  }
}

/**
 * Acorda o áudio. O navegador só deixa dentro de um toque ou de uma tecla, então quem chama é o
 * botão que confirma, antes de o servidor responder, e a escolha da nota.
 */
export function liberarOSom(): void {
  if (!somLigado()) return;
  prepararOSom();
  if (!aparelho) return;
  const { audio } = aparelho;
  if (audio.state !== "running") audio.resume().catch(falhou);
  clearTimeout(descanso);
  descanso = setTimeout(() => void audio.suspend().catch(() => {}), DESCANSO_MS);
}

function tocar(acao: (motor: Motor) => void): void {
  if (!aparelho || !somLigado()) return;
  try {
    liberarOSom();
    acao(aparelho.motor);
  } catch (erro) {
    falhou(erro);
  }
}

/** Os momentos da comemoração. `em` é daqui a quantos segundos. */
export const som = {
  /** Cala o que ainda toca, mesmo com o som acabando de ser desligado. */
  calar: () => aparelho?.motor.nova(),
  carimbo: (em = 0) =>
    tocar((motor) => {
      motor.encaixe(0.5, em);
      motor.frase(FRASES.carimbo, em);
    }),
  /** As quatro notas do eco do XP, uma por cor. */
  eco: (em = 0) => tocar((motor) => FRASES.eco.forEach((nota, i) => motor.frase([nota], em + i * 0.075))),
  /** Uma nota só, para mostrar que o som voltou. */
  aviso: () => tocar((motor) => motor.frase([FRASES.eco[2]])),
  nivel: (em = 0) => tocar((motor) => motor.frase(FRASES.nivel, em)),
  pouso: (em = 0) =>
    tocar((motor) => {
      motor.encaixe(0.5, em);
      motor.frase(FRASES.pouso, em);
    }),
  premio: (posicao: number, em = 0) =>
    tocar((motor) => {
      motor.encaixe(0.3, em);
      motor.frase(FRASES.premios[posicao % FRASES.premios.length], em);
    }),
  estrelas: (quantas: number) =>
    tocar((motor) => motor.estrelas(FRASES.estrelas.slice(0, quantas), INTERVALO_DAS_ESTRELAS_MS / 1000)),
};
