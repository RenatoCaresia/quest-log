// A partitura da descoberta (QL-06, docs/features/ql-06-conquistas.feature, regra "concluir, subir
// de nível e descobrir são uma cena só"): tudo o que a tela mostra e o piano toca, com a hora de cada
// coisa, calculado antes de começar. A imagem e o som leem a mesma lista, no mesmo relógio. Só existe
// quando a ação descobriu algo: sem descoberta, a comemoração é a de sempre (Comemoracao.tsx).
import type { Raridade } from "@/domain/conquistas/descobertas";
import { calcularNivel } from "@/domain/progressao/nivel";
import { trechosDoXp } from "@/lib/progressao/comemoracao";
import type { NotaDaFrase } from "@/lib/som/frases";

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
  /** O "+500 XP" da ação, que sobe de zero; null quando a cena continua outra. */
  contar: Trecho | null;
  /** Quando a estrela se revela. */
  auge: number;
  fim: number;
};

/** A subida de nível, do começo das listras até o número pousar (SubidaDeNivel.tsx). */
const SUBIDA = 1.32;
/** O XP da ação sobe neste trecho, e as quatro cores do eco se abrem logo depois, como em toda comemoração. */
const CONTAR = { em: 0.2, fim: 0.82 };
const FIM_DO_ECO = CONTAR.fim + 0.225;

const soma = (parcelas: readonly number[]) => parcelas.reduce((total, xp) => total + xp, 0);

export function montarPartitura({ antes, acao, premios, descobertas, continuaDe }: CenaDaDescoberta): Partitura {
  const { raridade } = descobertas[0];
  const longa = raridade === "epica" || raridade === "lendaria";
  const semConquistas = antes + acao + soma(premios);
  const depois = semConquistas + soma(descobertas.map(({ xp }) => xp));
  const ultimoNivel = calcularNivel(depois);
  const p: Partitura = { momentos: [], barra: [], niveis: [{ em: 0, nivel: calcularNivel(antes) }], contar: null, auge: 0, fim: 0, notas: [], encaixes: [], puxadas: [] };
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
      emendou = emenda;
      t = pousa;
      dura = 0.42;
    }
  }

  if (acao > 0 && continuaDe === undefined) {
    p.momentos.push({ em: 0, tipo: "carimbo" }, { em: CONTAR.fim, tipo: "eco" });
    p.contar = { ...CONTAR, de: 0, ate: acao };
    t = CONTAR.em;
  }
  if (acao > 0) encher(antes + acao, p.contar ? CONTAR.fim - CONTAR.em : 0.42, premios.length === 0);
  premios.forEach((premio, i) => {
    t = i === 0 && p.contar ? Math.max(t, FIM_DO_ECO) + 0.18 : t + 0.26;
    p.momentos.push({ em: t, tipo: "premio" });
    encher(xp + premio, 0.42, i === premios.length - 1);
  });

  if (!emendou && semConquistas > antes) t += 0.4;
  if (ultimoNivel > calcularNivel(semConquistas)) encher(depois, 0.5, true);
  if (!emendou) {
    p.momentos.push({ em: t, tipo: "noite" }, { em: t + (longa ? 0.12 : 0.06), tipo: "telinha" });
    // Na curta, a telinha abre um instante antes da primeira nota.
    if (!longa) t += 0.26;
  }
  p.auge = t + { incomum: 0.42, rara: 0.48, epica: emendou ? 1.12 : 2.12, lendaria: 3.58 }[raridade];
  // Sem um nível no caminho, o XP da conquista entra aos poucos e chega junto com a estrela.
  if (xp < depois) p.barra.push({ em: t, fim: p.auge, de: xp, ate: depois });
  p.momentos.push({ em: p.auge, tipo: "auge" });
  p.fim = p.auge + (raridade === "lendaria" ? 1.6 : 1.1);
  return p;
}
