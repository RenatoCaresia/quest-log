// O que o piano elétrico toca em cada momento da comemoração (QL-05). São acordes abertos em mi
// bemol com sétima e nona, escritos para os tempos da animação; nenhuma melodia vem de fora.

/**
 * Uma nota de uma frase: o nome, a força (de 0 a 1) e quando toca, em segundos. `ate` é quando a mão
 * solta a tecla; sem ele, a nota se apaga sozinha.
 */
export type NotaDaFrase = { nome: string; forca: number; em: number; ate?: number };

/** Um acorde, com as notas quase juntas, como uma mão no teclado. */
function acorde(nomes: string[], forca: number, em = 0): NotaDaFrase[] {
  return nomes.map((nome, i) => ({ nome, forca: forca - i * 0.06, em: em + i * 0.012 }));
}

/** Duas notas em seguida, a segunda mais forte: cada quest e cada meta que bate na caixa. */
function par(primeira: string, segunda: string): NotaDaFrase[] {
  return [
    { nome: primeira, forca: 0.34, em: 0.03 },
    { nome: segunda, forca: 0.48, em: 0.13 },
  ];
}

export const FRASES = {
  /** O símbolo da mídia bate na caixa. */
  carimbo: acorde(["Eb3", "Bb3"], 0.5, 0.04),
  /** Uma nota para cada cor do eco do XP. */
  eco: ["G4", "Bb4", "D5", "F5"].map((nome, i) => ({ nome, forca: 0.42 + i * 0.045, em: 0 })),
  /** O número do nível chega, e o acorde se abre com o eco dele. */
  nivel: [
    ...acorde(["Ab2", "Eb3"], 0.54),
    ...["G4", "Bb4", "C5", "F5"].map((nome, i) => ({ nome, forca: 0.42 + i * 0.04, em: 0.39 + i * 0.07 })),
    { nome: "D5", forca: 0.3, em: 0.95 },
  ],
  /** O número pousa no quadrado do nível. */
  pouso: [...acorde(["Eb3", "Bb3", "G4"], 0.46), { nome: "D5", forca: 0.36, em: 0.02 }, { nome: "Bb5", forca: 0.44, em: 0.05 }],
  /** Cada prêmio, um pouco mais agudo que o anterior; depois do terceiro, recomeça. */
  premios: [par("Bb4", "F5"), par("C5", "G5"), par("Eb5", "Bb5")],
  /** Uma nota para cada estrela da nota. */
  estrelas: ["Eb5", "F5", "G5", "Bb5", "C6"].map((nome, i) => ({ nome, forca: 0.3 + i * 0.035, em: 0 })),
} satisfies Record<string, NotaDaFrase[] | NotaDaFrase[][]>;

/** Todas as notas das frases, sem repetir, para calcular antes de a comemoração começar. */
export const NOTAS_DAS_FRASES: readonly string[] = [...new Set(Object.values(FRASES).flat(2).map(({ nome }) => nome))];
