import { describe, expect, it } from "vitest";
import { RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { calcularNivel, xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import { montarPartitura, type CenaDaDescoberta, type Partitura } from "./partitura";

// Critérios em docs/features/ql-06-conquistas.feature. As conquistas são as inventadas de lá.
const LUZ_ACESA = { raridade: "incomum", xp: 500 } as const;
const DOIS_FAROIS = { raridade: "incomum", xp: 1000 } as const;
const TRES_PORTAS = { raridade: "rara", xp: 1500 } as const;
const MARE_CHEIA = { raridade: "epica", xp: 2500 } as const;
const ULTIMO_FAROL = { raridade: "lendaria", xp: 5000 } as const;
const DE_CADA: Record<Raridade, { raridade: Raridade; xp: number }> = { incomum: DOIS_FAROIS, rara: TRES_PORTAS, epica: MARE_CHEIA, lendaria: ULTIMO_FAROL };

/** Concluir um filme no nível 15, longe do próximo, a não ser que o teste diga outra coisa. */
const cena = (mudanca: Partial<CenaDaDescoberta>): CenaDaDescoberta => ({ antes: 106_000, acao: 500, premios: [], descobertas: [DOIS_FAROIS], ...mudanca });

const caminho = ({ barra }: Partitura) => barra.map(({ de, ate }) => [de, ate]);
const tipos = ({ momentos }: Partitura) => momentos.map(({ tipo }) => tipo);

describe("montarPartitura, a barra", () => {
  it("montarPartitura_ACenaCompleta_PassaPorCadaParadaUmaVezSo", () => {
    // Act: 115.000 XP no nível 15, um filme e O Último Farol
    const partitura = montarPartitura(cena({ antes: 115_000, descobertas: [ULTIMO_FAROL] }));

    // Assert
    expect(caminho(partitura)).toEqual([
      [115_000, 115_500],
      [115_500, 120_000],
      [120_000, 120_500],
    ]);
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([15, 16]);
    expect(partitura.contar).toMatchObject({ de: 0, ate: 500 });
  });

  it("montarPartitura_ComQuestEMeta_AConquistaEntraPorUltimo", () => {
    // Act
    const partitura = montarPartitura(cena({ premios: [250, 1500] }));

    // Assert: a conclusão, a quest, a meta e, só depois, a telinha e a conquista
    expect(caminho(partitura)).toEqual([
      [106_000, 106_500],
      [106_500, 106_750],
      [106_750, 108_250],
      [108_250, 109_250],
    ]);
    expect(tipos(partitura)).toEqual(["carimbo", "eco", "premio", "premio", "noite", "telinha", "auge"]);
  });

  it("montarPartitura_VariosNiveis_SoOUltimoPassaPorCimaDaTela", () => {
    // Act: de 2.900 a 7.900 XP, do nível 2 ao 4
    const partitura = montarPartitura(cena({ antes: 2400, descobertas: [ULTIMO_FAROL] }));

    // Assert: a barra para no limite de cada nível
    expect(caminho(partitura)).toEqual([
      [2400, 2900],
      [2900, 3000],
      [3000, 6000],
      [6000, 7900],
    ]);
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([2, 3, 4]);
    expect(partitura.momentos.filter(({ tipo }) => tipo === "degrau")).toHaveLength(1);
    expect(partitura.momentos.filter(({ tipo }) => tipo === "nivel")).toEqual([expect.objectContaining({ nivel: 4, naTelinha: true })]);
  });

  // O limite do nível 16 é 120.000.
  it.each([
    ["UmXpAntesDoLimite", 118_499, [15]],
    ["NoLimiteExato", 118_500, [15, 16]],
  ])("montarPartitura_%s_SobeSoQuandoChega", (_cenario, antes, niveis) => {
    // Act: 1.500 XP no total
    const partitura = montarPartitura(cena({ antes }));

    // Assert
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual(niveis);
    expect(partitura.barra.at(-1)!.ate).toBe(antes + 1500);
  });

  it("montarPartitura_ONivelVemAntesDeUmaQuest_PousaNaCaixaEATelinhaEspera", () => {
    // Act: a conclusão leva ao nível 16, e ainda há uma quest
    const partitura = montarPartitura(cena({ antes: 119_800, premios: [250] }));

    // Assert
    expect(tipos(partitura)).toEqual(["carimbo", "eco", "nivel", "premio", "noite", "telinha", "auge"]);
    expect(partitura.momentos.find(({ tipo }) => tipo === "nivel")).toMatchObject({ naTelinha: false });
  });

  it("montarPartitura_ANotaNoMeioDaCena_SegueSemRepetirAConclusao", () => {
    // Act: os 200 XP da nota, com uma quest já na caixa
    const partitura = montarPartitura(cena({ acao: 200, continuaDe: 1 }));

    // Assert
    expect(tipos(partitura)).toEqual(["noite", "telinha", "auge"]);
    expect(partitura.contar).toBeNull();
    expect(caminho(partitura)).toEqual([
      [106_000, 106_200],
      [106_200, 107_200],
    ]);
  });

  it("montarPartitura_SoADescoberta_VaiDiretoParaATelinha", () => {
    // Act
    const partitura = montarPartitura(cena({ acao: 0 }));

    // Assert
    expect(tipos(partitura)).toEqual(["noite", "telinha", "auge"]);
    expect(caminho(partitura)).toEqual([[106_000, 107_000]]);
  });

  // Em qualquer combinação, a barra anda sem pular, sem voltar e sem duas contagens ao mesmo tempo.
  const combinacoes = RARIDADES.flatMap((raridade) =>
    [0, 106_000, 119_300, 119_800].flatMap((antes) =>
      [0, 500].flatMap((acao) =>
        [[], [250], [1000, 7500]].map((premios) => ({ nome: `${raridade}_De${antes}Mais${acao}E${premios.length}Premios`, raridade, antes, acao, premios })),
      ),
    ),
  );
  it.each(combinacoes)("montarPartitura_$nome", ({ raridade, antes, acao, premios }) => {
    // Act
    const { barra, niveis, momentos, auge, fim } = montarPartitura({ antes, acao, premios, descobertas: [DE_CADA[raridade], LUZ_ACESA] });

    // Assert: de ponta a ponta, uma contagem por vez
    const depois = antes + acao + premios.reduce((soma, xp) => soma + xp, 0) + DE_CADA[raridade].xp + LUZ_ACESA.xp;
    expect([barra[0].de, barra.at(-1)!.ate]).toEqual([antes, depois]);
    barra.slice(1).forEach((trecho, i) => {
      expect(trecho.de).toBe(barra[i].ate);
      expect(trecho.em).toBeGreaterThanOrEqual(barra[i].fim - 1e-9);
    });
    for (const { em, fim: acaba, de, ate } of barra) {
      expect(acaba).toBeGreaterThan(em);
      expect(ate).toBeGreaterThan(de);
      // Cada trecho cabe num nível só, e o número do nível já é o dele.
      const nivel = calcularNivel(de);
      expect(ate).toBeLessThanOrEqual(xpParaAlcancarNivel(nivel + 1));
      expect(niveis.findLast((troca) => troca.em <= em + 1e-9)!.nivel).toBe(nivel);
    }
    // A telinha abre antes da estrela, o XP todo já entrou no fim, e nada fica para depois.
    expect(momentos).toEqual([...momentos].sort((a, b) => a.em - b.em));
    expect(momentos.findLast(({ tipo }) => tipo === "telinha")!.em).toBeLessThan(auge);
    expect(Math.max(auge, barra.at(-1)!.fim, ...momentos.map(({ em }) => em))).toBeLessThan(fim);
  });
});
