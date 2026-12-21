import { describe, expect, it } from "vitest";
import { estadoDaCena, montarCena, type CenaDaAcao, type CenaDasRecompensas, type PremioDaCena } from "./partitura";

// A cena de completar uma quest ou uma meta (docs/features/ql-07-quests-e-metas.feature, "completar
// uma quest ou uma meta tem uma comemoração só dela"): a imagem e a música leem a mesma lista.
const quest = (quantidade: number, xp = 750): PremioDaCena => ({ tipo: "quest", quantidade, xp });
const meta = (quantidade: number, xp = 18_000): PremioDaCena => ({ tipo: "meta", quantidade, xp });

/** Concluir um filme no nível 20, longe do próximo (210.000), a não ser que o teste diga outra coisa. */
const cena = (mudanca: Partial<CenaDasRecompensas>): CenaDasRecompensas => ({ antes: 190_500, acao: 500, premios: [quest(3)], descobertas: [], ...mudanca });

const tipos = ({ momentos }: CenaDaAcao) => momentos.map(({ tipo }) => tipo);
const quando = ({ momentos }: CenaDaAcao, tipo: string) => momentos.filter((momento) => momento.tipo === tipo).map(({ em }) => em);
const caminho = ({ barra }: CenaDaAcao) => barra.map(({ de, ate }) => [de, ate]);
const sobe = (numeros: number[]) => numeros.every((numero, i) => i === 0 || numero > numeros[i - 1]);

const DE_CADA_TAMANHO: [string, PremioDaCena][] = [
  ...[1, 2, 3, 6, 10].map((n): [string, PremioDaCena] => [`QuestDe${n}`, quest(n)]),
  ...[1, 2, 8, 24, 25, 99, 100].map((n): [string, PremioDaCena] => [`MetaDe${n}`, meta(n)]),
];

describe("montarCena, uma quest ou uma meta", () => {
  it("montarCena_QuestDe3_ATelinhaSoAbreDepoisDoXpEOUltimoTituloAFecha", () => {
    // Act
    const partitura = montarCena(cena({}));

    // Assert
    expect(tipos(partitura).filter((tipo) => tipo !== "cai" && tipo !== "salto")).toEqual(["carimbo", "eco", "abrir", "palco", "pousa", "pousa", "falta", "pousa", "premio"]);
    expect(partitura.contar).toMatchObject({ de: 0, ate: 500 });
    expect(quando(partitura, "abrir")[0]).toBeGreaterThan(partitura.contar!.fim);
  });

  it.each(DE_CADA_TAMANHO)("montarCena_%s_CadaTituloPousaUmaVezEOUltimoNoAuge", (_nome, premio) => {
    // Act
    const partitura = montarCena(cena({ premios: [premio] }));

    // Assert: na ordem, com a espera antes do último
    const pousos = quando(partitura, "pousa");
    expect(partitura.momentos.flatMap((momento) => (momento.tipo === "pousa" ? [momento.titulo] : []))).toEqual(Array.from({ length: premio.quantidade }, (_, i) => i));
    expect(sobe(pousos)).toBe(true);
    expect(pousos.at(-1)).toBe(quando(partitura, "premio")[0]);
    expect(quando(partitura, "falta")[0]).toBeGreaterThan(pousos.at(-2) ?? 0);
    expect(quando(partitura, "falta")[0]).toBeLessThan(pousos.at(-1)!);
  });

  it.each(DE_CADA_TAMANHO)("montarCena_%s_CadaTituloComecaACairAntesDePousar", (_nome, premio) => {
    // Act
    const partitura = montarCena(cena({ premios: [premio] }));

    // Assert: e nunca antes de a telinha ter chegado
    const pousos = quando(partitura, "pousa");
    const quedas = partitura.momentos.flatMap((momento) => (momento.tipo === "cai" ? [momento] : []));
    expect(quedas).toHaveLength(premio.quantidade);
    for (const { em, titulo, dura } of quedas) {
      expect(em + dura).toBeCloseTo(pousos[titulo], 9);
      expect(em).toBeGreaterThanOrEqual(quando(partitura, "palco")[0]);
    }
  });

  it.each([
    ["Quest", quest(3), 5.6],
    ["QuestDe10", quest(10), 6],
    ["Meta", meta(24), 9.6],
    ["MetaDe100", meta(100), 9.6],
  ])("montarCena_%s_NaoCansa", (_nome, premio, segundos) => {
    // Act e Assert
    expect(montarCena(cena({ premios: [premio] })).fim).toBeLessThan(segundos);
  });

  it("montarCena_AMeta_EMaiorQueAQuest", () => {
    // Act
    const [daQuest, daMeta] = [quest(10), meta(10)].map((premio) => montarCena(cena({ premios: [premio] })));

    // Assert: mais tempo, mais notas, a fita que volta e o ano em quatro partes
    expect(daMeta.fim).toBeGreaterThan(daQuest.fim + 2);
    expect(daMeta.notas.length).toBeGreaterThan(daQuest.notas.length * 1.5);
    expect(daQuest.puxadas).toHaveLength(0);
    expect(daMeta.puxadas).toEqual([expect.objectContaining({ fim: quando(daMeta, "premio")[0] })]);
    expect(daMeta.momentos.flatMap((momento) => (momento.tipo === "trimestre" ? [momento.qual] : []))).toEqual([0, 1, 2, 3]);
    expect(quando(daQuest, "trimestre")).toEqual([]);
  });

  it("montarCena_OsTitulosPulamSoDepoisDoAuge", () => {
    for (const premio of [quest(3), meta(24)]) {
      // Act
      const partitura = montarCena(cena({ premios: [premio] }));

      // Assert: um salto em cada tempo da melodia, e cada um com uma nota
      const saltos = quando(partitura, "salto");
      expect(saltos.length).toBeGreaterThanOrEqual(5);
      expect(sobe(saltos)).toBe(true);
      expect(saltos[0]).toBeGreaterThan(quando(partitura, "premio")[0]);
      for (const salto of saltos) expect(partitura.notas.some(({ em }) => Math.abs(em - salto) < 1e-9)).toBe(true);
    }
  });
});

describe("montarCena, a barra", () => {
  it("montarCena_SemMudarDeNivel_OXpDaAcaoEDepoisODaQuest", () => {
    // Act
    const partitura = montarCena(cena({}));

    // Assert: o da quest só entra com a quest completa
    expect(caminho(partitura)).toEqual([
      [190_500, 191_000],
      [191_000, 191_750],
    ]);
    expect(partitura.barra[1].em).toBeGreaterThan(quando(partitura, "premio")[0]);
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([20]);
  });

  // O nível 21 começa em 210.000: 500 do filme e 750 da quest.
  it.each([
    ["UmXpAntes", 208_749, [20]],
    ["NoLimiteExato", 208_750, [20, 21]],
  ])("montarCena_%s_SoSobeQuandoChega", (_nome, antes, niveis) => {
    // Act
    const partitura = montarCena(cena({ antes }));

    // Assert
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual(niveis);
    expect(partitura.barra.at(-1)!.ate).toBe(antes + 1250);
  });

  it("montarCena_AQuestLevaAoNivel_ONumeroPousaNaTelinhaEOFimEspera", () => {
    // Act
    const partitura = montarCena(cena({ antes: 209_000 }));

    // Assert
    const nivel = partitura.momentos.find((momento) => momento.tipo === "nivel")!;
    expect(nivel).toMatchObject({ nivel: 21, naTelinha: true });
    expect(nivel.em).toBeGreaterThan(quando(partitura, "premio")[0]);
    expect(caminho(partitura).slice(1)).toEqual([
      [209_500, 210_000],
      [210_000, 210_250],
    ]);
    expect(partitura.fim).toBeGreaterThan(partitura.barra.at(-1)!.fim);
  });

  it("montarCena_OFilmeLevaAoNivel_ONumeroPousaNaCaixaAntesDeATelinhaAbrir", () => {
    // Act
    const partitura = montarCena(cena({ antes: 209_600 }));

    // Assert
    const nivel = partitura.momentos.find((momento) => momento.tipo === "nivel")!;
    expect(nivel).toMatchObject({ nivel: 21, naTelinha: false });
    expect(quando(partitura, "abrir")[0]).toBeGreaterThan(partitura.niveis[1].em);
  });

  it("montarCena_VariosNiveis_SoOUltimoPassaPorCimaDaTela", () => {
    // Act: de 2.000 a 20.500 XP, do nível 2 ao 6
    const partitura = montarCena(cena({ antes: 2000, premios: [meta(24)] }));

    // Assert
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([2, 3, 4, 5, 6]);
    expect(quando(partitura, "degrau")).toHaveLength(3);
    expect(quando(partitura, "nivel")).toHaveLength(1);
    expect(partitura.barra.every(({ em, fim }, i) => fim > em && (i === 0 || em >= partitura.barra[i - 1].fim - 1e-9))).toBe(true);
  });
});

describe("montarCena, a música", () => {
  it("montarCena_ComMuitosTitulos_AsNotasDoAnoNaoPassamDe24", () => {
    // Act: até o último título cair, o que muda de uma meta para a outra são as notas do ano
    const antesDoAuge = (quantidade: number) => {
      const partitura = montarCena(cena({ premios: [meta(quantidade)] }));
      return partitura.notas.filter(({ em }) => em < quando(partitura, "falta")[0]).length;
    };

    // Assert
    expect(antesDoAuge(100)).toBe(antesDoAuge(25));
    expect(antesDoAuge(25)).toBe(antesDoAuge(24) + 1);
  });

  it.each(DE_CADA_TAMANHO)("montarCena_%s_CadaNotaComForcaENoTempoDaCena", (_nome, premio) => {
    // Act
    const { notas, fim } = montarCena(cena({ premios: [premio] }));

    // Assert
    for (const { em, forca, ate } of notas) {
      expect(em).toBeGreaterThanOrEqual(0);
      expect(em).toBeLessThan(fim);
      expect(forca).toBeGreaterThan(0.1);
      expect(forca).toBeLessThan(0.7);
      if (ate !== undefined) expect(ate).toBeGreaterThan(em);
    }
  });
});

describe("estadoDaCena", () => {
  it("estadoDaCena_ACadaInstante_OsTitulosEOXpDaQuest", () => {
    // Arrange
    const partitura = montarCena(cena({}));
    const [primeiro, segundo, ultimo] = quando(partitura, "pousa");
    const em = (t: number) => {
      const { palco, titulos, xpDoPremio, premios } = estadoDaCena(partitura, t);
      return { palco, titulos, xpDoPremio, premios };
    };

    // Act e Assert: antes da telinha, em cada pouso e no fim
    expect(em(0)).toEqual({ palco: -1, titulos: 0, xpDoPremio: 0, premios: 0 });
    expect(em(primeiro - 0.001)).toEqual({ palco: 0, titulos: 0, xpDoPremio: 0, premios: 0 });
    expect(em(primeiro)).toEqual({ palco: 0, titulos: 1, xpDoPremio: 0, premios: 0 });
    expect(em(segundo)).toEqual({ palco: 0, titulos: 2, xpDoPremio: 0, premios: 0 });
    expect(em(ultimo)).toEqual({ palco: 0, titulos: 3, xpDoPremio: 0, premios: 1 });
    expect(em(partitura.fim)).toEqual({ palco: 0, titulos: 3, xpDoPremio: 750, premios: 1 });
  });
});
