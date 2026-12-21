// A partitura de completar uma quest ou uma meta (QL-07, docs/features/ql-07-quests-e-metas.feature,
// "completar uma quest ou uma meta tem uma comemoração só dela"), aprovada num protótipo em
// 21/12/2026. Como a da descoberta: tudo o que a tela mostra e o piano toca, com a hora de cada
// coisa, calculado antes de começar. Se a ação também descobriu uma conquista, ela fecha a cena.
import { calcularNivel } from "@/domain/progressao/nivel";
import {
  acorde,
  aPartirDe,
  CONTAR,
  ENTRE_AS_CORES,
  estadoEm,
  FIM_DO_ECO,
  montarPartitura,
  musicaParada,
  SUBIDA,
  tocarAAcao,
  valorEm,
  type CenaDaDescoberta,
  type Estado,
  type Momento,
  type Musica,
  type Partitura,
  type Trecho,
} from "@/lib/conquistas/partitura";
import { trechosDoXp } from "@/lib/progressao/comemoracao";
import { FRASES } from "@/lib/som/frases";

/** Uma quest ou uma meta completada: quantos títulos ela pedia e quanto XP deu. */
export type PremioDaCena = { tipo: "quest" | "meta"; quantidade: number; xp: number };

/** O que a ação deu, na ordem em que entra na barra: a ação, as quests, as metas e as conquistas. */
export type CenaDasRecompensas = Omit<CenaDaDescoberta, "continua"> & {
  premios: PremioDaCena[];
  /** A nota dada no meio de uma comemoração segue dali: aqui, quantos prêmios já estavam na caixa. */
  continuaDe?: number;
};

export type MomentoDaCena =
  | Momento
  /** A tela escurece com o lugar do prêmio; o painel chega um instante depois. */
  | { em: number; tipo: "abrir" | "palco"; premio: number }
  /** O último título completou a quest ou a meta: ela entra na caixa. */
  | { em: number; tipo: "premio" }
  /** Um título começa a cair e, `dura` depois, pousa no lugar dele. */
  | { em: number; tipo: "cai"; titulo: number; dura: number }
  | { em: number; tipo: "pousa"; titulo: number }
  /** O ano da meta passa em quatro partes, uma para cada acorde. */
  | { em: number; tipo: "trimestre"; qual: number }
  /** Só falta o último: a luz baixa, e a música espera. */
  | { em: number; tipo: "falta" }
  /** Cada nota da melodia depois do auge: os títulos pulam com ela. */
  | { em: number; tipo: "salto"; nota: number };

/** O lugar de um prêmio na cena: quando chega, quando cada título pousa e quando o XP dele conta. */
export type PalcoDoPremio = { em: number; pousos: number[]; contar: Trecho };

export type CenaDaAcao = Omit<Partitura, "momentos"> & {
  momentos: MomentoDaCena[];
  palcos: PalcoDoPremio[];
  /** Quantos prêmios já estavam na caixa quando a cena começou. */
  premiosDeAntes: number;
};

/** Quanto dura a queda de um título: a do último é maior, porque vem de mais longe. */
const QUEDA = { quest: 0.21, meta: 0.17, ultimo: 0.34 };

/** Uma melodia: a posição na grade, a nota e a força. */
type Melodia = [number, string, number][];
/** Os acordes da mão esquerda: a posição, as notas, a força e até onde a mão segura. */
type Mao = [number, string[], number, number?][];
type Tema = { passo: number; melodia: Melodia; mao: Mao; fim: number; volume: number };

/**
 * O tema nasce das duas notas que toda quest já tocava, si bemol e fá. A quest diz a primeira frase. A
 * meta diz a primeira, responde uma quinta acima e volta para casa.
 */
const TEMA: Record<PremioDaCena["tipo"], Tema> = {
  quest: {
    passo: 0.15,
    melodia: [
      [-1, "Bb4", 0.4],
      [0, "F5", 0.52],
      [2, "G5", 0.42],
      [3, "Bb5", 0.46],
      [5, "C6", 0.38],
      [6, "Bb5", 0.38],
      [8, "Eb6", 0.42],
    ],
    mao: [
      [0, ["Eb2", "Bb2", "G3", "C4"], 0.46, 5],
      [5, ["Ab2", "Eb3", "C4"], 0.36, 8],
      [8, ["Eb2", "Bb2", "G3", "Bb3", "F4"], 0.42],
    ],
    fim: 8,
    volume: 1,
  },
  meta: {
    passo: 0.155,
    melodia: [
      [-1, "Bb4", 0.44],
      [0, "F5", 0.56],
      [2, "G5", 0.46],
      [3, "Bb5", 0.5],
      [5, "C6", 0.42],
      [6, "Bb5", 0.42],
      [8, "C6", 0.46],
      [8, "C5", 0.34],
      [10, "D6", 0.42],
      [10, "D5", 0.3],
      [11, "F6", 0.44],
      [11, "F5", 0.32],
      [13, "G6", 0.38],
      [13, "G5", 0.32],
      [14, "F6", 0.38],
      [14, "F5", 0.3],
      [16, "Bb6", 0.34],
      [16, "Eb6", 0.46],
      [16, "Bb5", 0.36],
    ],
    mao: [
      [0, ["Eb2", "Bb2", "Eb3", "G3", "C4"], 0.54, 5],
      [5, ["Ab2", "Eb3", "C4"], 0.4, 8],
      [8, ["F2", "C3", "Ab3", "Eb4"], 0.46, 13],
      [13, ["Bb2", "F3", "C4"], 0.44, 16],
      [16, ["Eb2", "Bb2", "Eb3", "G3", "Bb3", "F4"], 0.52],
    ],
    fim: 16,
    volume: 0.84,
  },
};
/** Onde a quest curta para: na terceira nota, à espera do que vem depois. */
const FIM_DA_CURTA = 3;

/** Cada título da quest é uma nota mais aguda que a anterior; ela usa as últimas desta escada. */
const ESCADA = ["G3", "Bb3", "C4", "Eb4", "F4", "G4", "Bb4", "C5", "Eb5"];

/** O ano passa por quatro acordes, um por trimestre, e o último pede a volta para casa. */
const TRIMESTRES = [
  { baixo: ["C3", "G3"], forca: 0.3, sobe: ["Eb4", "G4", "Bb4", "C5", "Eb5", "G5"] },
  { baixo: ["Ab2", "Eb3"], forca: 0.33, sobe: ["Eb4", "G4", "C5", "Eb5", "G5", "C6"] },
  { baixo: ["F2", "C3"], forca: 0.36, sobe: ["F4", "Ab4", "C5", "Eb5", "F5", "Ab5"] },
  { baixo: ["Bb2", "F3"], forca: 0.4, sobe: ["F4", "Bb4", "C5", "F5", "Bb5", "C6"] },
];
/** Com muitos títulos, nem todos têm nota: a fita passa rápido, e o ouvido ouve o ano. */
const NOTAS_DO_ANO = 24;

const soma = (parcelas: readonly { xp: number }[]) => parcelas.reduce((total, { xp }) => total + xp, 0);

export function montarCena(cena: CenaDasRecompensas): CenaDaAcao {
  const { antes, acao, premios, descobertas, continuaDe } = cena;
  const premiosDeAntes = continuaDe ?? 0;
  // Só a conquista: a partitura dela, como sempre foi.
  if (premios.length === 0) return { ...montarPartitura({ antes, acao, descobertas, continua: continuaDe !== undefined }), palcos: [], premiosDeAntes };
  const p: CenaDaAcao = { momentos: [], barra: [], niveis: [{ em: 0, nivel: calcularNivel(antes) }], premiosDeAntes, contar: null, auge: 0, fim: 0, notas: [], encaixes: [], puxadas: [], palcos: [] };
  const ultimoNivel = calcularNivel(antes + acao + soma(premios) + soma(descobertas));
  let xp = antes;

  /**
   * Enche a barra entre dois instantes e diz quando ela para. O último nível da cena passa por cima da
   * tela, e o que sobrou do XP entra na barra nova; os do caminho são só um degrau.
   */
  function encher(ate: number, em: number, fim: number, naTelinha: boolean): number {
    const trechos = trechosDoXp(xp, ate);
    const virada = trechos.findIndex(({ sobe, nivel }) => sobe && nivel + 1 === ultimoNivel);
    const ateAVirada = virada < 0 ? trechos : trechos.slice(0, virada + 1);
    const total = ateAVirada.reduce((parte, trecho) => parte + trecho.ate - trecho.de, 0);
    let t = em;
    for (const { de, ate, nivel, sobe } of ateAVirada) {
      const dura = ((fim - em) * (ate - de)) / total;
      p.barra.push({ em: t, fim: t + dura, de, ate });
      t += dura;
      if (!sobe || nivel + 1 === ultimoNivel) continue;
      p.momentos.push({ em: t, tipo: "degrau" });
      p.niveis.push({ em: t, nivel: nivel + 1 });
    }
    xp = ate;
    if (virada < 0) return t;
    const tema = t + 0.2;
    const pousa = tema + SUBIDA;
    p.momentos.push({ em: tema, tipo: "nivel", nivel: ultimoNivel, pousa, naTelinha });
    p.notas.push(...aPartirDe(tema, FRASES.nivel), ...aPartirDe(pousa, FRASES.pouso));
    p.encaixes.push({ em: pousa, volume: 0.5 });
    p.niveis.push({ em: pousa, nivel: ultimoNivel });
    const resto = trechos[virada + 1];
    if (!resto) return pousa;
    p.barra.push({ em: pousa, fim: pousa + 0.42, de: resto.de, ate: resto.ate });
    return pousa + 0.42;
  }

  let t = 0.12;
  if (acao > 0 && continuaDe !== undefined) t = encher(antes + acao, t, t + 0.42, false) + 0.3;
  if (acao > 0 && continuaDe === undefined) {
    p.momentos.push({ em: 0, tipo: "carimbo" }, { em: CONTAR.fim, tipo: "eco" });
    tocarAAcao(p, CONTAR.fim);
    p.contar = { ...CONTAR, de: 0, ate: acao };
    t = Math.max(encher(antes + acao, CONTAR.em, CONTAR.fim, false), FIM_DO_ECO + ENTRE_AS_CORES) + 0.3;
  }

  premios.forEach(({ tipo, quantidade, xp: xpDoPremio }, premio) => {
    p.momentos.push({ em: t, tipo: "abrir", premio });
    const em = t + 0.1;
    p.momentos.push({ em, tipo: "palco", premio });
    const curta = vemCurta(cena, premio);
    const pousos = tipo === "quest" ? encherAQuest(p, quantidade, em, curta) : encherOAno(p, quantidade, em);
    const auge = pousos.at(-1)!;
    p.auge = auge;
    p.momentos.push({ em: auge, tipo: "premio" });
    const acaba = tocarOTema(p, TEMA[tipo], auge, curta) + (curta ? 0.28 : 0);
    p.palcos.push({ em, pousos, contar: { em: auge + 0.3, fim: acaba, de: 0, ate: xpDoPremio } });
    t = encher(xp + xpDoPremio, auge + 0.3, acaba, true) + (curta ? 0.3 : 0.5);
  });
  p.fim = t + 0.7;

  if (descobertas.length > 0) {
    // A conquista fecha a cena com a música dela, sem mudar uma nota.
    const c = montarPartitura({ antes: xp, acao: 0, descobertas });
    const atraso = t - 0.09;
    juntarAMusica(p, c, atraso);
    p.momentos.push(...c.momentos.map((momento) => (momento.tipo === "nivel" ? { ...momento, em: momento.em + atraso, pousa: momento.pousa + atraso } : { ...momento, em: momento.em + atraso })));
    p.barra.push(...c.barra.map((trecho) => ({ ...trecho, em: trecho.em + atraso, fim: trecho.fim + atraso })));
    p.niveis.push(...c.niveis.slice(1).map((nivel) => ({ ...nivel, em: nivel.em + atraso })));
    p.auge = c.auge + atraso;
    p.fim = c.fim + atraso;
  }
  p.momentos.sort((a, b) => a.em - b.em);
  return p;
}

/** Com mais uma parte por vir, a quest vai direto ao ponto. A meta, a maior de todas, nunca encurta. */
const vemCurta = ({ premios, descobertas }: CenaDasRecompensas, qual: number) => premios[qual].tipo === "quest" && (qual < premios.length - 1 || descobertas.length > 0);

/** Põe uma música inteira dentro de outra, a partir de um atraso. */
function juntarAMusica(p: Musica, { notas, encaixes, puxadas }: Musica, atraso: number) {
  p.notas.push(...notas.map((nota) => ({ ...nota, em: nota.em + atraso, ate: nota.ate === undefined ? undefined : nota.ate + atraso })));
  p.encaixes.push(...encaixes.map((encaixe) => ({ ...encaixe, em: encaixe.em + atraso })));
  p.puxadas.push(...puxadas.map((puxada) => ({ ...puxada, fim: puxada.fim + atraso })));
}

/** Os títulos caem um a um, cada um numa nota; sobra um lugar, a música espera, e o de agora o fecha. */
function encherAQuest(p: Palco, quantidade: number, em: number, curta: boolean): number[] {
  const faltava = quantidade - 1;
  const passo = curta ? Math.min(0.13, 0.5 / faltava) : faltava <= 2 ? 0.26 : faltava <= 5 ? 0.18 : 0.12;
  const chega = em + (curta ? 0.24 : 0.42);
  const espera = faltava === 0 ? chega : chega + faltava * passo;
  const auge = espera + (curta ? 0.34 : 0.56);
  const pousos = Array.from({ length: faltava }, (_, i) => chega + i * passo);
  if (faltava > 0) p.notas.push(...acorde(["Ab2", "Eb3"], 0.34, chega - 0.04, espera + 0.02));
  const escada = ESCADA.slice(ESCADA.length - faltava);
  pousos.forEach((pouso, i) => {
    p.notas.push({ nome: escada[i], forca: 0.3 + (0.14 * (i + 1)) / faltava, em: pouso, ate: espera + 0.12 });
    p.encaixes.push({ em: pouso, volume: 0.16 });
  });
  p.notas.push(...acorde(["Bb2", "F3", "C4"], 0.3, espera, auge));
  p.encaixes.push({ em: auge, volume: 0.5 });
  p.momentos.push({ em: espera, tipo: "falta" });
  return derrubar(p, [...pousos, auge], QUEDA.quest);
}

/** O ano inteiro passa na estante; a fita segura no último lugar, volta ao contrário, e o título de agora cai. */
function encherOAno(p: Palco, quantidade: number, em: number): number[] {
  const faltava = quantidade - 1;
  const chega = em + 0.62;
  const dura = Math.min(2.6, 1.1 + faltava * 0.066);
  const espera = chega + dura;
  const auge = espera + 0.78;
  const pousos = Array.from({ length: faltava }, (_, i) => chega + (dura * i) / faltava);
  const notas = Math.min(faltava, NOTAS_DO_ANO);
  TRIMESTRES.forEach(({ baixo, forca, sobe }, qual) => {
    const de = chega + (dura * qual) / 4;
    const ate = chega + (dura * (qual + 1)) / 4;
    p.momentos.push({ em: de, tipo: "trimestre", qual });
    p.notas.push(...acorde(baixo, forca, de, ate));
    const minhas = Array.from({ length: notas }, (_, i) => i).filter((i) => Math.floor((i * 4) / notas) === qual);
    minhas.forEach((i, j) => {
      const nome = sobe[minhas.length === 1 ? 3 : Math.round((j * (sobe.length - 1)) / (minhas.length - 1))];
      const quando = chega + (dura * i) / notas;
      p.notas.push({ nome, forca: 0.24 + (0.16 * i) / notas, em: quando, ate: ate + 0.02 });
      if (i % 2 === 0) p.encaixes.push({ em: quando, volume: 0.1 });
    });
  });
  p.notas.push(...acorde(["Bb2", "F3", "C4"], 0.28, espera, auge - 0.04));
  p.puxadas.push({ nomes: ["Bb3", "F4"], forca: 0.42, fim: auge, dura: 0.74 });
  p.encaixes.push({ em: auge, volume: 0.6 });
  p.momentos.push({ em: espera, tipo: "falta" });
  return derrubar(p, [...pousos, auge], QUEDA.meta);
}

/** Cada título cai antes de pousar, e o último, de mais longe. */
function derrubar(p: Palco, pousos: number[], queda: number): number[] {
  pousos.forEach((pouso, titulo) => {
    const dura = titulo === pousos.length - 1 ? QUEDA.ultimo : queda;
    p.momentos.push({ em: pouso - dura, tipo: "cai", titulo, dura }, { em: pouso, tipo: "pousa", titulo });
  });
  return pousos;
}

type Palco = Musica & Pick<CenaDaAcao, "momentos">;

/** O tema, a partir do auge; devolve quando a última nota dele toca. */
function tocarOTema(p: Palco, { passo, melodia, mao, fim, volume }: Tema, auge: number, curta: boolean): number {
  const acaba = curta ? FIM_DA_CURTA : fim;
  const saltos = new Set<number>();
  for (const [posicao, nome, forca] of melodia) {
    if (posicao > acaba) continue;
    const em = auge + posicao * passo;
    // A oitava de baixo só engrossa: ela sai antes de a harmonia mudar.
    const dobra = posicao >= 8 && posicao < fim && nome.endsWith("5");
    p.notas.push({ nome, forca: forca * volume, em, ate: dobra ? em + 2.4 * passo : undefined });
    if (posicao > 0) saltos.add(em);
  }
  [...saltos].forEach((em, nota) => p.momentos.push({ em, tipo: "salto", nota }));
  for (const [posicao, nomes, forca, solta] of mao.filter(([posicao]) => posicao <= acaba)) p.notas.push(...acorde(nomes, forca * volume, auge + posicao * passo, solta === undefined ? undefined : auge + solta * passo + 0.03));
  if (!curta) p.encaixes.push({ em: auge + fim * passo, volume: 0.28 });
  return auge + acaba * passo;
}

/** O que a tela mostra num instante: além do nível e da barra, quantos prêmios já estão na caixa, em qual está e o que já caiu nele. */
export type EstadoDaCena = Estado & { premios: number; palco: number; titulos: number; xpDoPremio: number };

export function estadoDaCena(p: CenaDaAcao, t: number): EstadoDaCena {
  const palco = p.palcos.findLastIndex(({ em }) => em <= t);
  const doPremio = p.palcos[palco];
  return {
    ...estadoEm(p, t),
    premios: p.premiosDeAntes + p.momentos.filter(({ tipo, em }) => tipo === "premio" && em <= t).length,
    palco,
    titulos: doPremio?.pousos.filter((em) => em <= t).length ?? 0,
    xpDoPremio: doPremio ? valorEm(doPremio.contar, t) : 0,
  };
}

/** Com a tela parada, o resultado já está lá: só a música do que a pessoa ganhou, a partir do auge. */
export function musicaDaCenaParada(cena: CenaDasRecompensas): Musica & { fim: number } {
  const { antes, acao, premios, descobertas, continuaDe } = cena;
  if (premios.length === 0) return musicaParada({ antes, acao, descobertas, continua: continuaDe !== undefined });
  const p: Palco = { momentos: [], notas: [], encaixes: [], puxadas: [] };
  let t = 0.3;
  if (acao > 0 && continuaDe === undefined) {
    tocarAAcao(p, 0.4);
    t = 1.15;
  }
  premios.forEach(({ tipo }, premio) => {
    const curta = vemCurta(cena, premio);
    p.encaixes.push({ em: t, volume: 0.5 });
    t = tocarOTema(p, TEMA[tipo], t, curta) + (curta ? 0.45 : 0);
  });
  if (descobertas.length === 0) return { notas: p.notas, encaixes: p.encaixes, puxadas: p.puxadas, fim: t + 1 };
  const daConquista = musicaParada({ antes, acao: 0, descobertas });
  juntarAMusica(p, daConquista, t);
  return { notas: p.notas, encaixes: p.encaixes, puxadas: p.puxadas, fim: t + daConquista.fim };
}

/** As notas das quests e das metas, sem repetir, para calcular antes de a pessoa concluir. As do nível estão em frases.ts. */
export const NOTAS_DAS_RECOMPENSAS: readonly string[] = [
  ...new Set(
    [
      { tipo: "quest" as const, quantidade: ESCADA.length + 1, xp: 1 },
      { tipo: "meta" as const, quantidade: NOTAS_DO_ANO + 1, xp: 1 },
    ].flatMap((premio) => {
      const { notas, puxadas } = montarCena({ antes: 0, acao: 0, premios: [premio], descobertas: [] });
      return [...notas.map(({ nome }) => nome), ...puxadas.flatMap(({ nomes }) => nomes)];
    }),
  ),
];
