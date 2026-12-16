import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tocadas: string[] = [];
const guardadas: string[] = [];
vi.mock("./motor", () => ({
  Motor: class {
    guardar = (nome: string) => guardadas.push(nome);
    nova = () => tocadas.push("nova");
    encaixe = () => tocadas.push("encaixe");
    frase = () => tocadas.push("frase");
    estrelas = (notas: unknown[]) => tocadas.push(`${notas.length} estrelas`);
  },
}));

/** O áudio de um navegador: começa parado, e só o `resume` o acorda. */
class AudioDeMentira {
  static criados: AudioDeMentira[] = [];
  state: string = "suspended";
  constructor() {
    AudioDeMentira.criados.push(this);
  }
  resume = vi.fn(async () => void (this.state = "running"));
  suspend = vi.fn(async () => void (this.state = "suspended"));
}

class WorkerDeMentira {
  static criados: WorkerDeMentira[] = [];
  onmessage: ((evento: { data: [string, Float32Array] }) => void) | null = null;
  postMessage = vi.fn();
  constructor() {
    WorkerDeMentira.criados.push(this);
  }
}

// A regra "ganhar XP comemora sempre" de docs/features/ql-04-concluir-e-avaliar.feature: o som
// acorda em cada toque, também no celular, que o para quando o app descansa ou chega uma ligação.
describe("o som", () => {
  let modulo: typeof import("./som");
  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", AudioDeMentira);
    vi.stubGlobal("Worker", WorkerDeMentira);
    AudioDeMentira.criados = [];
    WorkerDeMentira.criados = [];
    tocadas.length = 0;
    guardadas.length = 0;
    modulo = await import("./som");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("liberarOSom_PrimeiroToque_CriaEAcordaOAudio", () => {
    // Act
    modulo.liberarOSom();

    // Assert
    expect(AudioDeMentira.criados).toHaveLength(1);
    expect(AudioDeMentira.criados[0].resume).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["DepoisDoDescanso", "suspended"],
    ["DepoisDeUmaLigacaoNoIPhone", "interrupted"],
  ])("estrelas_%s_AcordaDeNovoETocam", (_cenario, estado) => {
    // Arrange
    modulo.som.estrelas(5);
    modulo.liberarOSom();
    const [audio] = AudioDeMentira.criados;
    audio.state = estado;
    audio.resume.mockClear();
    tocadas.length = 0;

    // Act
    modulo.som.estrelas(3);

    // Assert
    expect(audio.resume).toHaveBeenCalledTimes(1);
    expect(tocadas).toEqual(["3 estrelas"]);
    expect(AudioDeMentira.criados).toHaveLength(1);
  });

  it("som_SemNinguemLiberarAntes_TocaDoMesmoJeito", () => {
    // Act: a primeira coisa que a pessoa faz na tela já é uma nota
    modulo.som.estrelas(4);

    // Assert
    expect(AudioDeMentira.criados).toHaveLength(1);
    expect(tocadas).toEqual(["4 estrelas"]);
  });

  it("calcularAsNotas_AoAbrirAFicha_CalculaUmaVezSemMexerNoAudio", () => {
    // Act: o navegador avisa quando um site cria o áudio sem um toque
    modulo.calcularAsNotas();
    modulo.calcularAsNotas();

    // Assert
    expect(WorkerDeMentira.criados).toHaveLength(1);
    expect(AudioDeMentira.criados).toHaveLength(0);
  });

  it("calcularAsNotas_ProntasAntesEDepoisDoPrimeiroToque_TodasVaoParaOMotor", () => {
    // Arrange
    modulo.calcularAsNotas();
    const [worker] = WorkerDeMentira.criados;

    // Act: uma nota fica pronta antes de o áudio existir, e outra, depois
    worker.onmessage!({ data: ["Eb5", new Float32Array(1)] });
    modulo.liberarOSom();
    worker.onmessage!({ data: ["F5", new Float32Array(1)] });

    // Assert
    expect(guardadas).toEqual(["Eb5", "F5"]);
    expect(WorkerDeMentira.criados).toHaveLength(1);
  });

  it("som_Desligado_NaoCriaNemTocaNada", async () => {
    // Arrange
    const { escolherSom } = await import("./preferencia");
    escolherSom(false);

    // Act
    modulo.calcularAsNotas();
    modulo.liberarOSom();
    modulo.som.estrelas(5);

    // Assert
    expect(AudioDeMentira.criados).toHaveLength(0);
    expect(WorkerDeMentira.criados).toHaveLength(0);
    expect(tocadas).toEqual([]);
  });

  it("som_DezSegundosQuieto_OAudioDescansa", () => {
    // Arrange
    modulo.som.estrelas(5);
    const [audio] = AudioDeMentira.criados;

    // Act e Assert
    vi.advanceTimersByTime(9_999);
    expect(audio.suspend).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(audio.suspend).toHaveBeenCalledTimes(1);
  });
});
