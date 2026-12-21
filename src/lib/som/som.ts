// O som da ficha (QL-05): as estrelas da nota e a comemoração de cada ganho de XP. Ele é um enfeite:
// sem Web Audio, com o som desligado ou se algo falhar, a tela segue igual, em silêncio.
import { NOTAS_DAS_DESCOBERTAS, type Musica } from "@/lib/conquistas/partitura";
import { NOTAS_DAS_RECOMPENSAS } from "@/lib/quests/partitura";
import { FRASES, NOTAS_DAS_FRASES } from "./frases";
import { Motor } from "./motor";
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
    // As de toda comemoração primeiro: as das quests e das metas (QL-07) e as das conquistas (QL-06)
    // só tocam de vez em quando.
    worker.postMessage([...new Set([...NOTAS_DAS_FRASES, ...NOTAS_DAS_RECOMPENSAS, ...NOTAS_DAS_DESCOBERTAS])]);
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
 * `dura` é quanto vai tocar, em segundos: o descanso conta a partir do fim.
 */
export function liberarOSom(dura = 0): void {
  if (!somLigado()) return;
  calcularAsNotas();
  montarOAudio();
  if (!aparelho) return;
  const { audio } = aparelho;
  if (audio.state !== "running") audio.resume().catch(falhou);
  clearTimeout(descanso);
  descanso = setTimeout(() => void audio.suspend().catch(() => {}), dura * 1000 + DESCANSO_MS);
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

/** Entre marcar as notas e a primeira tocar, para nenhuma chegar atrasada. */
const FOLGA = 0.08;

const segundosDaTela = () => performance.now() / 1000;

/**
 * Toca uma música inteira, marcada de uma vez (a partitura de uma descoberta, QL-06), e devolve o
 * relógio dela: a imagem segue o que se ouve, e não o contrário. Sem som, o relógio é o da tela, e a
 * cena é a mesma, em silêncio.
 */
async function tocarMusica({ notas, encaixes, puxadas, fim }: Musica & { fim: number }): Promise<Relogio> {
  try {
    if (somLigado()) liberarOSom(fim);
    if (somLigado() && aparelho) {
      const { audio, motor } = aparelho;
      // O navegador pode segurar o áudio, e a cena não espera por ele.
      if (audio.state !== "running") await Promise.race([audio.resume().catch(() => {}), new Promise((seguir) => setTimeout(seguir, 400))]);
      if (audio.state === "running") {
        const comeca = audio.currentTime + FOLGA;
        motor.frase(notas, FOLGA);
        for (const { volume, em } of encaixes) motor.encaixe(volume, em + FOLGA);
        for (const puxada of puxadas) motor.puxar(puxada.nomes, puxada.forca, puxada.fim + FOLGA, puxada.dura);
        return relogioDoAudio(audio, comeca);
      }
    }
  } catch (erro) {
    falhou(erro);
  }
  const comeca = segundosDaTela();
  return () => segundosDaTela() - comeca;
}

/** O relógio do que se ouve. Se o áudio parar no meio (uma ligação), o da tela segue dali. */
function relogioDoAudio(audio: AudioContext, comeca: number): Relogio {
  // Do computador até a caixa de som, o som demora um pouco; num fone sem fio, mais.
  const demora = Math.min(0.25, audio.outputLatency || audio.baseLatency || 0);
  let ultimo = 0;
  let parouEm: number | null = null;
  return () => {
    if (parouEm === null && audio.state === "running") ultimo = audio.currentTime - comeca - demora;
    else parouEm ??= segundosDaTela() - ultimo;
    return parouEm === null ? ultimo : segundosDaTela() - parouEm;
  };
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
  /** A cena de uma descoberta, do carimbo à última nota. */
  musica: tocarMusica,
  estrelas: (quantas: number) =>
    tocar((motor) => motor.estrelas(FRASES.estrelas.slice(0, quantas), INTERVALO_DAS_ESTRELAS_MS / 1000)),
};
