import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVATARES, ehAvatar } from "./avatar";

// Regras em docs/features/ql-12-minha-conta.feature, "o avatar é um desenho do app, e não uma foto".

describe("ehAvatar", () => {
  it.each([
    ["um desenho", "claquete", true],
    ["o último", "estrela", true],
    ["outro texto", "https://site.com/foto.png", false],
    ["vazio", "", false],
    ["null", null, false],
  ])("ehAvatar_%s", (_caso, valor, esperado) => {
    // Act
    const resultado = ehAvatar(valor);

    // Assert
    expect(resultado).toBe(esperado);
  });

  it("AVATARES_SaoOsMesmosQueOBancoAceita", () => {
    // Arrange
    const migration = readFileSync("supabase/migrations/20261218120000_nome_e_avatar.sql", "utf8");

    // Act
    const doBanco = /avatar in \(([^)]*)\)/.exec(migration)![1].split(",").map((desenho) => desenho.trim().replaceAll("'", ""));

    // Assert
    expect(doBanco).toEqual([...AVATARES]);
  });
});
