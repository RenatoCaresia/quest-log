import { describe, expect, it } from "vitest";
import { arrumarAEstante, type Estante } from "./estante-do-ano";

// A estante do ano na comemoração de uma meta: todos os títulos cabem, em qualquer tela.
const MIDIAS = ["filme", "serie", "jogo", "livro"] as const;
/** Do celular deitado, com pouca altura, ao computador. */
const ESPACOS = [
  ["CelularBaixo", 280, 84],
  ["Celular", 350, 168],
  ["Computador", 660, 172],
] as const;
const titulos = ({ fileiras }: Estante) => fileiras.flat(2).map(({ titulo }) => titulo);

describe("arrumarAEstante", () => {
  it.each(ESPACOS)("arrumarAEstante_%s_CadaTituloUmaVezENadaSaiDaEstante", (_nome, largura, altura) => {
    for (const midia of MIDIAS) {
      for (let quantidade = 1; quantidade <= 100; quantidade++) {
        // Act
        const estante = arrumarAEstante(quantidade, midia, largura, altura);

        // Assert
        expect(titulos(estante)).toEqual(Array.from({ length: quantidade }, (_, i) => i));
        expect(estante.altura * estante.fileiras.length + 14 * (estante.fileiras.length - 1)).toBeLessThanOrEqual(altura + 0.01);
        for (const fileira of estante.fileiras) {
          const pecas = fileira.flat();
          expect(pecas.reduce((soma, peca) => soma + peca.largura + estante.espaco, 0)).toBeLessThanOrEqual(largura + 0.01);
          expect(Math.max(...pecas.map((peca) => peca.altura))).toBeLessThanOrEqual(estante.altura + 0.01);
        }
      }
    }
  });

  it.each([
    [1, true],
    [8, true],
    [9, false],
    [100, false],
  ])("arrumarAEstante_%sTitulos_DeFrente%s", (quantidade, esperado) => {
    // Act
    const { deFrente } = arrumarAEstante(quantidade, "filme", 350, 168);

    // Assert
    expect(deFrente).toBe(esperado);
  });

  it.each([1, 2, 9, 24, 50, 100])("arrumarAEstante_%sTitulos_OUltimoSozinhoEPoucosGrupos", (quantidade) => {
    // Act
    const { fileiras } = arrumarAEstante(quantidade, "livro", 350, 168);

    // Assert
    expect(fileiras.at(-1)!.at(-1)!.map(({ titulo }) => titulo)).toEqual([quantidade - 1]);
    expect(Math.max(...fileiras.map((grupos) => grupos.length))).toBeLessThanOrEqual(10);
    expect(fileiras.flat().every((grupo) => grupo.length > 0)).toBe(true);
  });

  it("arrumarAEstante_CemLivrosNoCelular_AindaDaParaVer", () => {
    // Act
    const { altura, fileiras } = arrumarAEstante(100, "livro", 350, 168);

    // Assert: mais de uma prateleira, cada uma com mais de 40 px
    expect(fileiras.length).toBeGreaterThan(1);
    expect(altura).toBeGreaterThan(40);
  });
});
