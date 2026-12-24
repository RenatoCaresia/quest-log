import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tocadas: string[] = [];
const guardadas: string[] = [];
vi.mock("./motor", () => ({
  Motor: class {
    guardar = (nome: string) => guardadas.push(nome);
    nova = () => tocadas.push("nova");
    encaixe = () => tocadas.push("encaixe");
    frase = (notas: { nome: string }[], em = 0) => tocadas.push(notas.length > 0 && em > 0 ? `${notas.length} notas em ${em}` : "frase");
    puxar = (nomes: string[], _forca: number, fim: number) => tocadas.push(`${nomes.join(" ")} ao contrário até ${fim.toFixed(2)}`);
    estrelas = (notas: unknown[]) => tocadas.push(`${notas.length} estrelas`);
  },
}));

/** O áudio de um navegador: começa parado, e só o `resume` o acorda. */
class AudioDeMentira {
  static criados: AudioDeMentira[] = [];
  state: string = "suspended";
  currentTime = 3;
  outputLatency = 0.02;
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

  // Até 24/12/2026 havia um botão para desligar, e a escolha ficava no aparelho. Sem o botão, quem tinha
  // desligado não teria como voltar atrás.
  it("liberarOSom_QuemTinhaDesligadoNoBotaoAntigo_VoltaAOuvir", () => {
    // Arrange
    vi.stubGlobal("localStorage", { getItem: () => "desligado", setItem: () => {} });

    // Act
    modulo.som.estrelas(5);

    // Assert
    expect(AudioDeMentira.criados).toHaveLength(1);
    expect(tocadas).toEqual(["5 estrelas"]);
  });

  // A cena da descoberta (QL-06): tudo é marcado de uma vez, e a imagem segue o que se ouve.
  const MUSICA = {
    notas: [{ nome: "Eb3", forca: 0.4, em: 0 }, { nome: "G4", forca: 0.4, em: 2 }],
    encaixes: [{ em: 1, volume: 0.5 }],
    puxadas: [{ nomes: ["Bb3", "F4"], forca: 0.4, fim: 2, dura: 1 }],
    fim: 6,
  };

  it("musica_ComOAudioAcordado_MarcaTudoESegueORelogioDele", async () => {
    // Act
    const relogio = await modulo.som.musica(MUSICA);

    // Assert: com 80 ms de folga, para nenhuma nota chegar atrasada
    expect(tocadas).toEqual(["2 notas em 0.08", "encaixe", "Bb3 F4 ao contrário até 2.08"]);
    const [audio] = AudioDeMentira.criados;
    expect(relogio()).toBeCloseTo(-0.1);
    audio.currentTime += 1.5;
    expect(relogio()).toBeCloseTo(1.4);
  });

  it("musica_OAudioParaNoMeio_AImagemSegueSozinha", async () => {
    // Arrange: uma ligação chega a 1,4 s do começo
    const relogio = await modulo.som.musica(MUSICA);
    const [audio] = AudioDeMentira.criados;
    audio.currentTime += 1.5;
    relogio();
    audio.state = "interrupted";

    // Act
    const [antes] = [relogio()];
    vi.advanceTimersByTime(500);

    // Assert: nem trava nem dá um salto
    expect(antes).toBeCloseTo(1.4);
    expect(relogio()).toBeCloseTo(1.9);
  });

  it("musica_OAudioNaoAcorda_AImagemNaoEsperaParaSempre", async () => {
    // Arrange: o navegador segura o áudio, porque ninguém tocou na tela
    vi.stubGlobal("AudioContext", class extends AudioDeMentira {
      resume = vi.fn(() => new Promise<undefined>(() => {}));
    });

    // Act
    const pedido = modulo.som.musica(MUSICA);
    await vi.advanceTimersByTimeAsync(400);
    const relogio = await pedido;
    vi.advanceTimersByTime(1000);

    // Assert: a cena passa inteira, em silêncio
    expect(tocadas).toEqual([]);
    expect(relogio()).toBeCloseTo(1);
  });

  it("musica_SemWebAudio_SoORelogio", async () => {
    // Arrange
    vi.stubGlobal("AudioContext", undefined);

    // Act
    const relogio = await modulo.som.musica(MUSICA);
    vi.advanceTimersByTime(2500);

    // Assert
    expect(AudioDeMentira.criados).toHaveLength(0);
    expect(tocadas).toEqual([]);
    expect(relogio()).toBeCloseTo(2.5);
  });

  it("musica_MaisLongaQueODescanso_OAudioSoDescansaDepoisDela", async () => {
    // Act
    await modulo.som.musica({ ...MUSICA, fim: 6 });
    const [audio] = AudioDeMentira.criados;

    // Assert: os dez segundos quietos contam a partir do fim
    vi.advanceTimersByTime(15_999);
    expect(audio.suspend).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(audio.suspend).toHaveBeenCalledTimes(1);
  });

  it("calcularAsNotas_DepoisDasDeSempre_AsDasDescobertas", async () => {
    // Arrange
    const { NOTAS_DAS_FRASES } = await import("./frases");

    // Act
    modulo.calcularAsNotas();

    // Assert: as de toda comemoração primeiro, e nenhuma duas vezes
    const [pedidas] = WorkerDeMentira.criados[0].postMessage.mock.calls[0] as [string[]];
    expect(pedidas.slice(0, NOTAS_DAS_FRASES.length)).toEqual(NOTAS_DAS_FRASES);
    expect(pedidas).toContain("D7");
    expect(new Set(pedidas).size).toBe(pedidas.length);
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
