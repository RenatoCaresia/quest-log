import { describe, expect, it } from "vitest";
import { confirmouAExclusao } from "./exclusao";

// Regras em docs/features/ql-12-minha-conta.feature.

describe("confirmouAExclusao", () => {
  it.each([
    ["vazio", "", false],
    ["faltando uma letra", "EXCLUI", false],
    ["a palavra", "EXCLUIR", true],
    ["em minúsculas", "excluir", true],
    ["com espaço nas pontas, que o teclado do celular põe sozinho", " Excluir ", true],
    ["com algo a mais", "EXCLUIR !", false],
  ])("confirmouAExclusao_%s", (_caso, texto, esperado) => {
    // Act
    const resultado = confirmouAExclusao(texto);

    // Assert
    expect(resultado).toBe(esperado);
  });
});
