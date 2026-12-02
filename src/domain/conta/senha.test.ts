import { describe, expect, it } from "vitest";
import { senhaValida } from "./senha";

describe("senhaValida", () => {
  // Cada linha é um exemplo do Esquema do Cenário "Tamanho da senha no cadastro",
  // de docs/features/ql-01-conta.feature: [tamanho, resultado].
  // Valores-limite: um abaixo do mínimo (7), o mínimo (8) e um acima (9).
  it.each([
    [7, "Recusada"],
    [8, "Aceita"],
    [9, "Aceita"],
  ])("senhaValida_Com%iCaracteres_%s", (tamanho, resultado) => {
    // Arrange
    const senha = "a".repeat(tamanho);

    // Act
    const valida = senhaValida(senha);

    // Assert
    expect(valida).toBe(resultado === "Aceita");
  });
});
