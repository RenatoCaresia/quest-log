import { describe, expect, it } from "vitest";
import { autoresSemRepeticao } from "./autores";

describe("autoresSemRepeticao", () => {
  it("autoresSemRepeticao_MesmoNomeComESemAcento_FicaUmaVez", () => {
    // Arrange: o caso real do Torto Arado, no spike S0-08
    const autores = ["Itamar Vieira Junior", "Itamar Vieira Júnior"];

    // Act
    const unicos = autoresSemRepeticao(autores);

    // Assert
    expect(unicos).toEqual(["Itamar Vieira Junior"]);
  });

  it.each([
    [undefined, []],
    [[], []],
    [["Frank Herbert"], ["Frank Herbert"]],
    [["Frank Herbert", "Brian Herbert"], ["Frank Herbert", "Brian Herbert"]],
    [["CLARICE LISPECTOR", "Clarice Lispector"], ["CLARICE LISPECTOR"]],
  ])("autoresSemRepeticao_%j_%j", (autores, esperado) => {
    // Act
    const unicos = autoresSemRepeticao(autores);

    // Assert
    expect(unicos).toEqual(esperado);
  });
});
