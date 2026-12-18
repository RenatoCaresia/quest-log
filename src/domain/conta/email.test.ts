import { describe, expect, it } from "vitest";
import { problemaDoEmailNovo, type ProblemaDoEmailNovo } from "./email";

// Regras em docs/features/ql-12-minha-conta.feature, "O que impede a troca".

describe("problemaDoEmailNovo", () => {
  it.each<[string, ProblemaDoEmailNovo | null]>([
    ["", "vazio"],
    ["   ", "vazio"],
    ["ana", "invalido"],
    ["ana@", "invalido"],
    ["@email.com", "invalido"],
    ["ana@email", "invalido"],
    ["ana nova@email.com", "invalido"],
    ["ana@nova@email.com", "invalido"],
    ["ana.nova@email.com outra", "invalido"],
    ["ana@email.com", "e-o-atual"],
    [" Ana@Email.com ", "e-o-atual"],
    ["ana.nova@email.com", null],
    ["ana+filmes@email.com.br", null],
  ])("problemaDoEmailNovo_'%s'_%s", (novo, esperado) => {
    // Act
    const problema = problemaDoEmailNovo(novo, "ana@email.com");

    // Assert
    expect(problema).toBe(esperado);
  });
});
