// A partitura da descoberta (QL-06, docs/features/ql-06-conquistas.feature, regra "concluir, subir
// de nível e descobrir são uma cena só"): tudo o que a tela mostra e o piano toca, com a hora de cada
// coisa, calculado antes de começar. A imagem e o som leem a mesma lista, no mesmo relógio. Só existe
// quando a ação descobriu algo: sem descoberta, a comemoração é a de sempre (Comemoracao.tsx).
import { RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { calcularNivel } from "@/domain/progressao/nivel";
import { trechosDoXp } from "@/lib/progressao/comemoracao";
import { FRASES, type NotaDaFrase } from "@/lib/som/frases";

/** O que a ação deu, na ordem em que entra na barra. */
export type CenaDaDescoberta = {
  /** O XP total antes da ação. */
  antes: number;
  /** O XP só da ação, sem os prêmios nem as conquistas. */
  acao: number;
  /** O XP de cada quest e de cada meta. */
  premios: number[];
  /** As conquistas, na ordem do banco: a primeira é a mais rara, e é ela que conduz a cena. */
  descobertas: { raridade: Raridade; xp: number }[];
  /** A nota dada no meio de uma comemoração segue dali: aqui, quantos prêmios já estavam na caixa. */
  continuaDe?: number;
};

/** Um trecho de uma contagem: de um número a outro, entre dois instantes, em segundos. */
export type Trecho = { em: number; fim: number; de: number; ate: number };

export type Momento =
  | { em: number; tipo: "carimbo" | "eco" | "premio" | "noite" | "telinha" | "auge" }
  /** Um nível do meio do caminho: só um degrau, numa nota. */
  | { em: number; tipo: "degrau" }
  /** O último nível passa por cima da tela e pousa no quadrado da caixa ou, se já abriu, da telinha. */
  | { em: number; tipo: "nivel"; nivel: number; pousa: number; naTelinha: boolean }
  /** A estrela, ainda pequena, acende com a música; a força vai de 0 a 1. */
  | { em: number; tipo: "pulso"; forca: number }
  /** A poeira se junta na estrela, enquanto a fita volta. */
  | { em: number; tipo: "juntar"; dura: number };

/** O que o piano toca, todo marcado antes de começar. */
export type Musica = {
  notas: NotaDaFrase[];
  /** A batida da fita que encaixa. */
  encaixes: { em: number; volume: number }[];
  /** A fita puxada ao contrário: as notas crescem do silêncio e somem no instante `fim`. */
  puxadas: { nomes: string[]; forca: number; fim: number; dura: number }[];
};

export type Partitura = Musica & {
  momentos: Momento[];
  barra: Trecho[];
  /** O nível que a barra mostra, a partir de cada instante. */
  niveis: { em: number; nivel: number }[];
  /** Quantos prêmios já estavam na caixa quando a cena começou. */
  premiosDeAntes: number;
  /** O "+500 XP" da ação, que sobe de zero; null quando a cena continua outra. */
  contar: Trecho | null;
  /** Quando a estrela se revela. */
  auge: number;
  fim: number;
};

/** A subida de nível, do começo das listras até o número pousar (SubidaDeNivel.tsx). */
export const SUBIDA = 1.32;
/** O XP da ação sobe neste trecho, e as quatro cores do eco se abrem logo depois, como em toda comemoração. */
export const CONTAR = { em: 0.2, fim: 0.82 };
export const ENTRE_AS_CORES = 0.075;
const CORES = 4;
export const FIM_DO_ECO = CONTAR.fim + (CORES - 1) * ENTRE_AS_CORES;

/** A nota de cada nível do meio do caminho; depois da quarta, recomeça. */
const DEGRAUS = ["Bb4", "C5", "D5", "F5"];

const soma = (parcelas: readonly number[]) => parcelas.reduce((total, xp) => total + xp, 0);

export function montarPartitura({ antes, acao, premios, descobertas, continuaDe }: CenaDaDescoberta): Partitura {
  const { raridade } = descobertas[0];
  const longa = raridade === "epica" || raridade === "lendaria";
  const semConquistas = antes + acao + soma(premios);
  const depois = semConquistas + soma(descobertas.map(({ xp }) => xp));
  const ultimoNivel = calcularNivel(depois);
  const p: Partitura = { momentos: [], barra: [], niveis: [{ em: 0, nivel: calcularNivel(antes) }], premiosDeAntes: continuaDe ?? 0, contar: null, auge: 0, fim: 0, notas: [], encaixes: [], puxadas: [] };
  let t = 0.12;
  let xp = antes;
  /** O tema do nível termina na conquista, sem nada entre os dois: os dois são uma frase só. */
  let emendou = false;

  /** Enche a barra até um XP. Se ela chega ao fim do nível, ele sobe, e o resto segue na barra nova. */
  function encher(ate: number, dura: number, emenda: boolean) {
    for (const trecho of trechosDoXp(xp, ate)) {
      // Depois da emenda, o que sobrou da ação entra junto com o XP da conquista.
      if (emendou && ate < depois) return;
      p.barra.push({ em: t, fim: t + dura, de: trecho.de, ate: trecho.ate });
      xp = trecho.ate;
      if (!emendou) t += dura;
      if (!trecho.sobe) continue;
      const nivel = trecho.nivel + 1;
      if (nivel < ultimoNivel) {
        p.momentos.push({ em: t, tipo: "degrau" });
        p.notas.push({ nome: DEGRAUS[(p.niveis.length - 1) % DEGRAUS.length], forca: 0.4, em: t });
        p.niveis.push({ em: t, nivel });
        t += 0.1;
        dura = 0.26;
        continue;
      }
      const tema = t + (emenda ? 0.15 : dura > 0.5 ? 0.33 : 0.12);
      const pousa = tema + SUBIDA;
      if (emenda) p.momentos.push({ em: tema, tipo: "noite" });
      p.momentos.push({ em: tema, tipo: "nivel", nivel, pousa, naTelinha: emenda });
      if (emenda) p.momentos.push({ em: pousa - 0.36, tipo: "telinha" });
      p.niveis.push({ em: pousa, nivel });
      // Na emenda, quem resolve o tema é a conquista: a mão solta as teclas dele quando ela chega.
      const solta = emenda ? pousa + (longa ? 0.02 : raridade === "rara" ? -0.06 : 0.42) : undefined;
      p.notas.push(...aPartirDe(tema, FRASES.nivel).map((nota) => (solta === undefined ? nota : { ...nota, ate: solta })));
      p.encaixes.push({ em: pousa, volume: emenda ? 0.35 : 0.5 });
      if (!emenda) p.notas.push(...aPartirDe(pousa, FRASES.pouso));
      emendou = emenda;
      t = pousa;
      dura = 0.42;
    }
  }

  if (acao > 0 && continuaDe === undefined) {
    p.momentos.push({ em: 0, tipo: "carimbo" }, { em: CONTAR.fim, tipo: "eco" });
    tocarAAcao(p, CONTAR.fim);
    p.contar = { ...CONTAR, de: 0, ate: acao };
    t = CONTAR.em;
  }
  if (acao > 0) encher(antes + acao, p.contar ? CONTAR.fim - CONTAR.em : 0.42, premios.length === 0);
  premios.forEach((premio, i) => {
    t = i === 0 && p.contar ? Math.max(t, FIM_DO_ECO) + 0.18 : t + 0.26;
    p.momentos.push({ em: t, tipo: "premio" });
    tocarOPremio(p, p.premiosDeAntes + i, t);
    encher(xp + premio, 0.42, i === premios.length - 1);
  });

  if (!emendou && semConquistas > antes) t += 0.4;
  if (ultimoNivel > calcularNivel(semConquistas)) encher(depois, 0.5, true);
  if (!emendou) {
    p.momentos.push({ em: t, tipo: "noite" }, { em: t + (longa ? 0.12 : 0.06), tipo: "telinha" });
    // Na curta, a telinha abre um instante antes da primeira nota.
    if (!longa) t += 0.26;
  }
  p.auge = DESCOBERTA[raridade](p, t, emendou ? "emenda" : "inteira");
  // Sem um nível no caminho, o XP da conquista entra aos poucos e chega junto com a estrela.
  if (xp < depois) p.barra.push({ em: t, fim: p.auge, de: xp, ate: depois });
  p.momentos.push({ em: p.auge, tipo: "auge" });
  p.momentos.sort((a, b) => a.em - b.em);
  p.fim = p.auge + (raridade === "lendaria" ? 1.6 : 1.1);
  return p;
}

/** O que a caixa e a telinha mostram num instante. `acao` e `cores` só existem quando a cena conta o XP da ação. */
export type Estado = { xp: number; nivel: number; premios: number; acao?: number; cores?: number };

/** Onde tudo está num instante, em segundos: a tela pergunta a cada quadro, e um quadro perdido não perde nada. */
export function estadoEm(p: Omit<Partitura, "momentos"> & { momentos: readonly { em: number; tipo: string }[] }, t: number): Estado {
  const trecho = p.barra.findLast(({ em }) => em <= t);
  const premios = p.premiosDeAntes + p.momentos.filter(({ tipo, em }) => tipo === "premio" && em <= t).length;
  const estado = { xp: trecho ? valorEm(trecho, t) : p.barra[0].de, nivel: p.niveis.findLast(({ em }) => em <= t)!.nivel, premios };
  if (!p.contar) return estado;
  const cores = Math.floor((t - p.contar.fim) / ENTRE_AS_CORES + 1e-9) + 1;
  return { ...estado, acao: valorEm(p.contar, t), cores: Math.min(CORES, Math.max(0, cores)) };
}

/** Rápido no começo e devagar no fim, como em toda comemoração (src/lib/animacao.ts). */
export function valorEm({ em, fim, de, ate }: Trecho, t: number): number {
  const parte = Math.min(1, Math.max(0, (t - em) / (fim - em)));
  return Math.round(de + (ate - de) * (1 - (1 - parte) ** 2.4));
}

/** Com a tela parada, o resultado já está lá: só a música, que conta o mesmo sem esperar as animações. */
export function musicaParada({ acao, premios, descobertas, continuaDe }: CenaDaDescoberta): Musica & { fim: number } {
  const p: Palco = { momentos: [], notas: [], encaixes: [], puxadas: [] };
  let t = 0.06;
  if (acao > 0 && continuaDe === undefined) {
    tocarAAcao(p, 0.4);
    t = 0.95;
  }
  for (const i of premios.keys()) {
    tocarOPremio(p, (continuaDe ?? 0) + i, t);
    t += 0.45;
  }
  const auge = DESCOBERTA[descobertas[0].raridade](p, t, "curta");
  return { notas: p.notas, encaixes: p.encaixes, puxadas: p.puxadas, fim: auge + 1 };
}

/** Onde cada parte põe as suas notas e o que a estrela faz com elas. */
type Palco = Musica & Pick<Partitura, "momentos">;

/** O símbolo da mídia bate na caixa e, quando o XP chega, as quatro notas do eco. */
export function tocarAAcao(p: Musica, eco: number) {
  p.notas.push(...FRASES.carimbo, ...FRASES.eco.map((nota, i) => ({ ...nota, em: eco + i * ENTRE_AS_CORES })));
  p.encaixes.push({ em: 0, volume: 0.5 });
}

/** O par de notas de uma quest ou de uma meta, o mesmo de quando não há conquista. */
function tocarOPremio(p: Palco, posicao: number, em: number) {
  p.notas.push(...aPartirDe(em, FRASES.premios[posicao % FRASES.premios.length]));
  p.encaixes.push({ em, volume: 0.3 });
}

/** Uma frase inteira, a partir de um instante. */
export const aPartirDe = (em: number, notas: readonly NotaDaFrase[]): NotaDaFrase[] => notas.map((nota) => ({ ...nota, em: em + nota.em }));

/** Um acorde, com as notas quase juntas, como uma mão no teclado. */
export function acorde(nomes: string[], forca: number, em: number, ate?: number): NotaDaFrase[] {
  return nomes.map((nome, i) => ({ nome, forca: forca - i * 0.035, em: em + i * 0.014, ate }));
}

/** O motivo do segredo: três notas que sobem, a última fora do tom, e o pouso em duas ou três. */
type Motivo = { sobe: [string, string, string]; pouso: string[]; forca: number; em: number; passo: number; pousa: number; ate?: number };

function motivo({ sobe, pouso, forca, em, passo, pousa, ate }: Motivo): NotaDaFrase[] {
  return [
    ...sobe.map((nome, i) => ({ nome, forca: forca * (0.86 + i * 0.07), em: em + i * passo, ate: i === 2 ? pousa + 0.03 : ate })),
    ...pouso.map((nome, i) => ({ nome, forca: forca * (1.08 - i * 0.07), em: pousa + i * 0.02, ate })),
  ];
}

const SEGREDO: Motivo["sobe"] = ["Bb4", "F5", "A5"];

/**
 * Quanto da música tocar. Na emenda, o tema do nível acabou de soar e já vale como a primeira parte da
 * Épica; com a tela parada, as duas maiores ficam só com o fim.
 */
type Versao = "inteira" | "emenda" | "curta";

/**
 * A música de cada raridade (o protótipo aprovado pelo Renato em 16/12/2026), escrita aqui em mi
 * bemol, o tom da comemoração. Cada uma começa num instante e devolve o do auge, quando a estrela se
 * revela.
 */
const DESCOBERTA: Record<Raridade, (p: Palco, em: number, versao: Versao) => number> = {
  /** O motivo, uma vez, curto. */
  incomum(p, em) {
    const pousa = em + 0.42;
    p.momentos.push({ em, tipo: "pulso", forca: 0.22 });
    p.notas.push(...motivo({ sobe: SEGREDO, pouso: ["G5", "D6"], forca: 0.42, em, passo: 0.13, pousa }), ...acorde(["Eb3", "Bb3", "G4"], 0.42, pousa));
    p.encaixes.push({ em: pousa, volume: 0.3 });
    return pousa;
  },

  /** O motivo uma quarta acima: a estrela acende a cada nota, e duas notas leves seguem a luz que passa. */
  rara(p, em) {
    const passo = 0.15;
    const pousa = em + 0.48;
    for (let i = 0; i < 3; i++) p.momentos.push({ em: em + i * passo, tipo: "pulso", forca: 0.22 + i * 0.16 });
    p.notas.push(
      ...acorde(["Ab3", "Eb4"], 0.3, em, pousa - 0.06),
      ...motivo({ sobe: ["Eb5", "Bb5", "D6"], pouso: ["C6", "G6"], forca: 0.38, em, passo, pousa, ate: pousa + 0.3 }),
      ...acorde(["Eb3", "Bb3", "G4"], 0.42, pousa),
      { nome: "Bb5", forca: 0.36, em: pousa + 0.3 },
      { nome: "F6", forca: 0.3, em: pousa + 0.43 },
    );
    p.encaixes.push({ em: pousa, volume: 0.35 });
    return pousa;
  },

  /** O motivo no quarto grau, a espera, e ele de novo, em casa. */
  epica(p, em, versao) {
    let t = em;
    p.momentos.push({ em: t, tipo: "pulso", forca: 0.4 });
    if (versao === "inteira") {
      p.notas.push(
        ...acorde(["Ab2", "Eb3", "G3", "C4"], 0.42, t, t + 1),
        ...motivo({ sobe: ["Eb4", "Bb4", "D5"], pouso: ["C5", "G5"], forca: 0.4, em: t + 0.06, passo: 0.16, pousa: t + 0.56, ate: t + 1.05 }),
      );
      t += 1;
      p.momentos.push({ em: t, tipo: "pulso", forca: 0.65 });
    }
    const auge = t + 1.12;
    p.notas.push(
      ...acorde(["Bb2", "F3", "C4", "F4"], 0.4, t, auge),
      ...motivo({ sobe: SEGREDO, pouso: ["G5", "D6", "Bb5"], forca: 0.46, em: auge - 0.5, passo: 0.16, pousa: auge }),
      ...acorde(["Eb2", "Bb2", "G3", "D4"], 0.5, auge),
      { nome: "F6", forca: 0.26, em: auge + 0.34 },
      { nome: "Bb6", forca: 0.24, em: auge + 0.47 },
    );
    puxarAFita(p, ["Bb3", "F4"], auge, 0.85);
    p.encaixes.push({ em: auge, volume: 0.5 });
    return auge;
  },

  /** O motivo sobe três degraus (dó bemol, ré bemol, mi bemol), com um silêncio antes do último. */
  lendaria(p, em, versao) {
    const segundo = em + 1.04;
    const espera = versao === "curta" ? em : segundo + 1.04;
    const auge = espera + 1.5;
    if (versao !== "curta") {
      p.momentos.push({ em, tipo: "pulso", forca: 0.3 }, { em: segundo, tipo: "pulso", forca: 0.55 });
      p.notas.push(
        ...acorde(["Cb3", "Gb3", "Bb3", "Eb4"], 0.42, em, segundo),
        ...motivo({ sobe: ["Gb4", "Db5", "F5"], pouso: ["Eb5", "Bb5"], forca: 0.38, em: em + 0.08, passo: 0.17, pousa: em + 0.6, ate: segundo }),
        ...acorde(["Db3", "Ab3", "C4", "F4"], 0.46, segundo, espera),
        ...motivo({ sobe: ["Ab4", "Eb5", "G5"], pouso: ["F5", "C6"], forca: 0.42, em: segundo + 0.08, passo: 0.17, pousa: segundo + 0.6, ate: espera }),
      );
    }
    p.momentos.push({ em: espera, tipo: "pulso", forca: 0.12 });
    p.notas.push(
      // A espera: só uma quinta grave, quase nada, e a fita puxada ao contrário.
      ...acorde(["Bb2", "F3"], 0.3, espera, auge - 0.1),
      ...motivo({ sobe: SEGREDO, pouso: ["G5", "D6", "Bb5"], forca: 0.45, em: auge - 0.62, passo: 0.18, pousa: auge }),
      ...acorde(["Eb2", "Bb2", "Eb3", "G3", "D4"], 0.46, auge),
      // A poeira dourada cai depois do acorde, cada vez mais leve.
      ...["D7", "Bb6", "F6", "D6"].map((nome, i) => ({ nome, forca: 0.27 - i * 0.02, em: auge + 0.42 + i * 0.13 })),
    );
    puxarAFita(p, ["Bb2", "F3", "C4", "F4"], auge, 1.25);
    p.encaixes.push({ em: auge, volume: 0.55 });
    return auge;
  },
};

/** A fita volta ao contrário até o auge, e a poeira se junta com ela. */
function puxarAFita(p: Palco, nomes: string[], auge: number, dura: number) {
  p.puxadas.push({ nomes, forca: 0.42, fim: auge, dura });
  p.momentos.push({ em: auge - dura, tipo: "juntar", dura });
}

/** As notas das conquistas, sem repetir, para calcular antes de a pessoa concluir. As do nível e dos prêmios estão em frases.ts. */
export const NOTAS_DAS_DESCOBERTAS: readonly string[] = [
  ...new Set(
    RARIDADES.flatMap((raridade) => {
      const { notas, puxadas } = montarPartitura({ antes: 0, acao: 0, premios: [], descobertas: [{ raridade, xp: 1 }] });
      return [...DEGRAUS, ...notas.map(({ nome }) => nome), ...puxadas.flatMap(({ nomes }) => nomes)];
    }),
  ),
];
