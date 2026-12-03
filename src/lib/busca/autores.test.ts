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
});
