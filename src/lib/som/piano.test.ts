import { describe, expect, it } from "vitest";
import { FRASES, NOTAS_DAS_FRASES } from "./frases";
import { frequenciaDaTecla, notaDoPiano, TAXA, teclaDaNota } from "./piano";

describe("teclaDaNota", () => {
  it.each([
    ["A4", 69],
    ["C4", 60],
    ["Eb3", 51],
    ["F#5", 78],
    ["B3", 59],
  ])("teclaDaNota_%s_%i", (nome, esperada) => {
    // Act
    const tecla = teclaDaNota(nome);

    // Assert
    expect(tecla).toBe(esperada);
  });

  it.each(["H4", "C", "Ebb3", ""])("teclaDaNota_Invalida%s_Recusa", (nome) => {
    // Act e Assert
    expect(() => teclaDaNota(nome)).toThrow(RangeError);
  });
});

describe("frequenciaDaTecla", () => {
  it.each([
    [69, 440],
    [81, 880],
    [57, 220],
  ])("frequenciaDaTecla_%i_%iHz", (tecla, esperada) => {
    // Act
    const frequencia = frequenciaDaTecla(tecla);

    // Assert
    expect(frequencia).toBeCloseTo(esperada, 6);
  });
});

/** A frequência de uma onda, pelas vezes em que ela se repete: a que melhor encaixa perto da esperada. */
function afinacao(onda: Float32Array, esperada: number): number {
  const forca = (frequencia: number) => {
    let cosseno = 0;
    let seno = 0;
    for (let i = TAXA / 4; i < TAXA; i++) {
      const angulo = (2 * Math.PI * frequencia * i) / TAXA;
      cosseno += onda[i] * Math.cos(angulo);
      seno += onda[i] * Math.sin(angulo);
    }
    return Math.hypot(cosseno, seno);
  };
  const perto = Array.from({ length: 41 }, (_, i) => esperada * 2 ** ((i - 20) / 240));
  return perto.reduce((melhor, frequencia) => (forca(frequencia) > forca(melhor) ? frequencia : melhor));
}

describe("notaDoPiano", () => {
  it.each(["Ab2", "G4", "C6"])("notaDoPiano_%s_AfinadaSemEstaloNasPontasESemEstourar", (nome) => {
    // Act
    const onda = notaDoPiano(nome);

    // Assert: o pico é 1, as pontas são silêncio e a afinação erra menos de 5 centésimos de semitom
    expect(onda.reduce((maior, ponto) => Math.max(maior, Math.abs(ponto)), 0)).toBeCloseTo(1, 6);
    expect(onda[0]).toBeCloseTo(0, 6);
    expect(onda.at(-1)).toBeCloseTo(0, 6);
    const esperada = frequenciaDaTecla(teclaDaNota(nome));
    expect(Math.abs(1200 * Math.log2(afinacao(onda, esperada) / esperada))).toBeLessThanOrEqual(5);
  });
});

describe("FRASES", () => {
  it("frases_TodasAsNotas_ExistemNoTecladoETemForca", () => {
    // Act
    const notas = Object.values(FRASES).flat(2);

    // Assert
    expect(notas.filter(({ nome, forca, em }) => teclaDaNota(nome) < 36 || forca <= 0 || forca > 1 || em < 0)).toEqual([]);
    expect(new Set(NOTAS_DAS_FRASES)).toEqual(new Set(notas.map(({ nome }) => nome)));
  });

  it("frases_EcoEEstrelas_UmaNotaPorCorEUmaPorEstrela", () => {
    // Assert: quatro cores no eco, cinco estrelas na nota, sempre subindo
    expect(FRASES.eco).toHaveLength(4);
    expect(FRASES.estrelas).toHaveLength(5);
    for (const subida of [FRASES.eco, FRASES.estrelas]) {
      const teclas = subida.map(({ nome }) => teclaDaNota(nome));
      expect(teclas).toEqual(teclas.toSorted((a, b) => a - b));
    }
  });
});
