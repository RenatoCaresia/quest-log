// O som da ficha (QL-05): as estrelas da nota e a comemoração de cada ganho de XP. Ele é um enfeite:
// sem Web Audio, com o som desligado ou se algo falhar, a tela segue igual, em silêncio.
import { FRASES, NOTAS_DAS_FRASES } from "./frases";
import { Motor } from "./motor";
import type { Musica } from "@/lib/conquistas/partitura";
import { somLigado } from "./preferencia";

/** Depois deste tempo sem tocar, o áudio do aparelho descansa. */
const DESCANSO_MS = 10_000;
/** O intervalo entre as estrelas da nota, o mesmo da animação. */
export const INTERVALO_DAS_ESTRELAS_MS = 55;

let aparelho: { audio: AudioContext; motor: Motor } | null = null;
let descanso: ReturnType<typeof setTimeout> | undefined;
/** As notas que ficaram prontas antes do primeiro toque, quando ainda não há áudio. */
const prontas = new Map<string, Float32Array<ArrayBuffer>>();
let calculando = false;

function falhou(erro: unknown): void {
  console.error("[Som] a comemoração segue sem som", erro);
}

/**
 * Calcula as notas num worker, uma vez só, assim que a tela pode vir a tocar: ao abrir a ficha de um
 * concluído, a lista de status ou a pergunta de concluir. Não mexe no áudio do aparelho, que o
 * navegador só libera num toque.
 */
export function calcularAsNotas(): void {
  if (calculando || !somLigado() || typeof Worker === "undefined") return;
  calculando = true;
  try {
    const worker = new Worker(new URL("./piano.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: [nome, onda] }: MessageEvent<[string, Float32Array<ArrayBuffer>]>) => {
      if (aparelho) aparelho.motor.guardar(nome, onda);
      else prontas.set(nome, onda);
    };
    worker.postMessage(NOTAS_DAS_FRASES);
  } catch (erro) {
    falhou(erro);
  }
}

function montarOAudio(): void {
  if (aparelho || typeof AudioContext === "undefined") return;
  try {
    const audio = new AudioContext();
    const motor = new Motor(audio);
    for (const [nome, onda] of prontas) motor.guardar(nome, onda);
    prontas.clear();
    aparelho = { audio, motor };
  } catch (erro) {
    falhou(erro);
  }
}

/**
 * Acorda o áudio, que começa parado, descansa depois de um tempo quieto e, no iPhone, também para
 * quando chega uma ligação ou a pessoa troca de app. O navegador só deixa acordar dentro de um toque
 * ou de uma tecla: toda ação que pode dar XP chama isto no toque, antes de o servidor responder.
 */
export function liberarOSom(): void {
  if (!somLigado()) return;
  calcularAsNotas();
  montarOAudio();
  if (!aparelho) return;
  const { audio } = aparelho;
  if (audio.state !== "running") audio.resume().catch(falhou);
  clearTimeout(descanso);
  descanso = setTimeout(() => void audio.suspend().catch(() => {}), DESCANSO_MS);
}

function tocar(acao: (motor: Motor) => void): void {
  if (!somLigado()) return;
  try {
    liberarOSom();
    if (aparelho) acao(aparelho.motor);
  } catch (erro) {
    falhou(erro);
  }
}

/** Em que segundo da música a pessoa está. */
export type Relogio = () => number;

async function tocarMusica(musica: Musica & { fim: number }): Promise<Relogio> {
  void musica;
  return () => 0;
}

/** Os momentos da comemoração e as estrelas. `em` é daqui a quantos segundos. */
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
  musica: tocarMusica,
  estrelas: (quantas: number) =>
    tocar((motor) => motor.estrelas(FRASES.estrelas.slice(0, quantas), INTERVALO_DAS_ESTRELAS_MS / 1000)),
};
