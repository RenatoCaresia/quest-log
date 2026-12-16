// A partitura da descoberta (QL-06, docs/features/ql-06-conquistas.feature, regra "concluir, subir
// de nível e descobrir são uma cena só"): tudo o que a tela mostra e o piano toca, com a hora de cada
// coisa, calculado antes de começar. A imagem e o som leem a mesma lista, no mesmo relógio. Só existe
// quando a ação descobriu algo: sem descoberta, a comemoração é a de sempre (Comemoracao.tsx).
import type { Raridade } from "@/domain/conquistas/descobertas";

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
  | { em: number; tipo: "nivel"; nivel: number; pousa: number; naTelinha: boolean };

export type Partitura = {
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

export function montarPartitura(cena: CenaDaDescoberta): Partitura {
  void cena;
  return { momentos: [], barra: [], niveis: [], contar: null, auge: 0, fim: 0 };
}
