// Toca as notas do piano elétrico (piano.ts) pela Web Audio: cada nota com a sua força e o seu
// lugar entre os dois lados, o tremolo do teclado, o balanço de uma fita e o eco de uma sala.
import { notaDoPiano, TAXA, teclaDaNota } from "./piano";
import type { NotaDaFrase } from "./frases";

/** Um pouco mais baixo que no protótipo, pedido do Renato em 15/12/2026 (−2 dB). */
const VOLUME = 0.8;
const VOLUME_DA_NOTA = 0.7;
const BRILHO = 5_000;
const SALA = 0.22;

/** Um sorteio que dá sempre os mesmos números, para o chiado e a sala soarem sempre iguais. */
function sorteio(semente: number): () => number {
  let s = semente;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Rodada = { direto: GainNode; envio: GainNode; balanco: GainNode; ondas: OscillatorNode[] };

export class Motor {
  private readonly saida: GainNode;
  private readonly sala: ConvolverNode;
  private readonly chiado: AudioBuffer;
  private readonly notas = new Map<string, AudioBuffer>();
  private rodada: Rodada;
  private estrelasPorVir: { fonte: AudioBufferSourceNode; em: number }[] = [];

  constructor(private readonly audio: BaseAudioContext) {
    const acaso = sorteio(7);
    const volume = audio.createGain();
    volume.gain.value = VOLUME;
    volume.connect(audio.destination);
    // Segura os momentos em que muitas notas soam juntas, para o som nunca estourar.
    const compressor = audio.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 3;
    compressor.connect(volume);
    this.saida = audio.createGain();
    this.saida.gain.value = 0.55;
    this.saida.connect(compressor);

    this.chiado = audio.createBuffer(1, TAXA, TAXA);
    const ruido = this.chiado.getChannelData(0);
    for (let i = 0; i < ruido.length; i++) ruido[i] = acaso() * 2 - 1;

    // A sala: um ruído que se apaga e escurece. O navegador só a aceita na taxa do aparelho, que em
    // muitos é de 48 kHz, e não na das notas.
    const taxa = audio.sampleRate;
    const eco = audio.createBuffer(2, Math.round(2.3 * taxa), taxa);
    for (const canal of [0, 1]) {
      const pontos = eco.getChannelData(canal);
      let filtrado = 0;
      for (let i = 0; i < pontos.length; i++) {
        const t = i / taxa;
        const ponto = t < 0.016 ? 0 : (acaso() * 2 - 1) * Math.exp(-t / 0.42);
        filtrado += (0.62 * Math.exp(-t / 0.9) + 0.08) * (ponto - filtrado);
        pontos[i] = filtrado;
      }
    }
    this.sala = audio.createConvolver();
    this.sala.buffer = eco;
    this.sala.connect(this.saida);
    this.rodada = this.comecarRodada();
  }

  /** Guarda uma nota já calculada pelo worker. */
  guardar(nome: string, onda: Float32Array<ArrayBuffer>): void {
    if (this.notas.has(nome)) return;
    const nota = this.audio.createBuffer(1, onda.length, TAXA);
    nota.copyToChannel(onda, 0);
    this.notas.set(nome, nota);
  }

  /** Uma rodada nova: o que ainda soa da anterior se apaga, em vez de misturar. */
  nova(): void {
    const { direto, envio, ondas } = this.rodada;
    const agora = this.audio.currentTime;
    for (const { gain } of [direto, envio]) {
      gain.cancelScheduledValues(agora);
      gain.setValueAtTime(gain.value, agora);
      gain.linearRampToValueAtTime(0, agora + 0.07);
    }
    for (const onda of ondas) onda.stop(agora + 0.1);
    this.estrelasPorVir = [];
    this.rodada = this.comecarRodada();
  }

  private comecarRodada(): Rodada {
    const { audio } = this;
    const agora = audio.currentTime;
    const direto = audio.createGain();
    direto.gain.value = 0.87;
    direto.connect(this.saida);
    const envio = audio.createGain();
    envio.gain.value = SALA;
    envio.connect(this.sala);
    const balanco = audio.createGain();
    balanco.gain.value = 0.35;
    const onda = (frequencia: number, quanto: number, destino: AudioNode | AudioParam) => {
      const oscilador = audio.createOscillator();
      const ganho = audio.createGain();
      oscilador.frequency.value = frequencia;
      ganho.gain.value = quanto;
      oscilador.connect(ganho);
      if (destino instanceof AudioParam) ganho.connect(destino);
      else ganho.connect(destino);
      oscilador.start(agora);
      return oscilador;
    };
    // A fita puxa de leve a afinação, para os dois lados; e o tremolo é o do teclado.
    const ondas = [onda(0.8, 0.0022, balanco), onda(6.1, 0.0009, balanco), onda(4.6, 0.13, direto.gain)];
    return { direto, envio, balanco, ondas };
  }

  /** Toca uma frase, a partir de daqui a `em` segundos. */
  frase(notas: readonly NotaDaFrase[], em = 0): void {
    for (const nota of notas) this.nota(nota, em);
  }

  /** Uma nota por estrela acesa. Escolher outra nota no meio corta as que ainda não tocaram. */
  estrelas(notas: readonly NotaDaFrase[], intervalo: number): void {
    const agora = this.audio.currentTime;
    for (const { fonte, em } of this.estrelasPorVir) if (em > agora) fonte.stop();
    this.estrelasPorVir = notas.map((nota, i) => ({ fonte: this.nota(nota, i * intervalo), em: agora + i * intervalo }));
  }

  private nota({ nome, forca, em, ate }: NotaDaFrase, daqui: number): AudioBufferSourceNode {
    const { audio } = this;
    const { fonte, filtro, ganho } = this.tecla(nome, this.onda(nome));
    // Tocar de leve também escurece a nota, como num piano.
    filtro.Q.value = 0.4;
    filtro.frequency.value = BRILHO * (0.45 + forca);
    ganho.gain.value = forca ** 1.5 * VOLUME_DA_NOTA;
    const inicio = audio.currentTime + daqui;
    fonte.start(inicio + em);
    // Soltar a tecla apaga a nota em uns 150 ms, sem corte.
    if (ate !== undefined) ganho.gain.setTargetAtTime(0, inicio + ate, 0.055);
    return fonte;
  }

  /** A fita puxada ao contrário: as notas crescem do silêncio e somem no instante `fim`. */
  puxar(nomes: readonly string[], forca: number, fim: number, dura: number): void {
    const { audio } = this;
    const inicio = audio.currentTime + fim - dura;
    for (const nome of nomes) {
      const inteira = this.onda(nome).getChannelData(0);
      const pontos = Math.round(dura * TAXA);
      const virada = audio.createBuffer(1, pontos, TAXA);
      const onda = virada.getChannelData(0);
      // Vai até 4 ms antes do ataque: o estalo dele fica para o acorde que chega em seguida.
      const ataque = Math.round(0.004 * TAXA);
      for (let i = 0; i < pontos; i++) onda[i] = inteira[pontos - 1 - i + ataque] * Math.min(1, i / (0.25 * pontos)) ** 1.6;
      const { fonte, filtro, ganho } = this.tecla(nome, virada);
      filtro.Q.value = 0.5;
      filtro.frequency.setValueAtTime(380, inicio);
      filtro.frequency.exponentialRampToValueAtTime(3_400, inicio + dura);
      const volume = forca ** 1.5 * VOLUME_DA_NOTA;
      ganho.gain.setValueAtTime(volume, inicio);
      ganho.gain.setValueAtTime(volume, inicio + dura - 0.03);
      ganho.gain.linearRampToValueAtTime(0, inicio + dura);
      fonte.start(inicio);
    }
  }

  /** A onda de uma nota. O worker costuma chegar antes; se não chegou, ela é calculada agora. */
  private onda(nome: string): AudioBuffer {
    if (!this.notas.has(nome)) this.guardar(nome, notaDoPiano(nome));
    return this.notas.get(nome)!;
  }

  /** O caminho de uma nota até a saída: a afinação da fita, o filtro, o volume e o lugar dela entre os dois lados. */
  private tecla(nome: string, onda: AudioBuffer) {
    const { audio } = this;
    const fonte = audio.createBufferSource();
    fonte.buffer = onda;
    this.rodada.balanco.connect(fonte.playbackRate);
    const filtro = audio.createBiquadFilter();
    filtro.type = "lowpass";
    const ganho = audio.createGain();
    const lado = audio.createStereoPanner();
    lado.pan.value = Math.max(-0.4, Math.min(0.4, (teclaDaNota(nome) - 69) / 48));
    fonte.connect(filtro).connect(ganho).connect(lado);
    lado.connect(this.rodada.direto);
    lado.connect(this.rodada.envio);
    return { fonte, filtro, ganho };
  }

  /** A fita encaixando no videocassete: o estalo do plástico e a batida. */
  encaixe(volume: number, em = 0): void {
    this.ruido(em, 0.035, 2_400, 0.5 * volume);
    this.ruido(em + 0.05, 0.06, 900, 0.4 * volume);
    const { audio } = this;
    const inicio = audio.currentTime + em + 0.045;
    const oscilador = audio.createOscillator();
    const ganho = audio.createGain();
    oscilador.frequency.setValueAtTime(150, inicio);
    oscilador.frequency.exponentialRampToValueAtTime(58, inicio + 0.14);
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(0.5 * volume, inicio + 0.008);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.14);
    oscilador.connect(ganho).connect(this.rodada.direto);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.16);
  }

  private ruido(em: number, dura: number, frequencia: number, volume: number): void {
    const { audio } = this;
    const inicio = audio.currentTime + em;
    const fonte = audio.createBufferSource();
    fonte.buffer = this.chiado;
    const filtro = audio.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = 1.1;
    filtro.frequency.value = frequencia;
    const ganho = audio.createGain();
    ganho.gain.setValueAtTime(volume, inicio);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
    fonte.connect(filtro).connect(ganho).connect(this.rodada.direto);
    fonte.start(inicio);
    fonte.stop(inicio + dura + 0.02);
  }
}
