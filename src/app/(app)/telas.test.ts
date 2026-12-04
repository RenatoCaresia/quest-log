import { describe, expect, it } from "vitest";
import { icones } from "@/lib/icones";
import { INFO_DAS_TELAS } from "./telas";

// Símbolos escolhidos pelo Renato em 04/12/2026 (docs/identidade-visual.md, "Elementos de jogo").
describe("INFO_DAS_TELAS", () => {
  it("infoDasTelas_CadaTela_TemUmSimboloDiferente", () => {
    // Arrange
    const telas = Object.values(INFO_DAS_TELAS);

    // Act
    const desenhos = new Set(telas.map((tela) => icones[tela.icone]));

    // Assert
    expect(desenhos.size).toBe(telas.length);
  });

});
