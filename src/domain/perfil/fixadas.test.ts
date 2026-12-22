import { describe, expect, it } from "vitest";
import { alternar, podeAlternar } from "./fixadas";

// docs/features/ql-13-perfil.feature, fatia 7: "Fixar", "O limite de três" e "Tirar todas".

describe("alternar", () => {
  it.each([
    ["a primeira", [], "portas", ["portas"]],
    ["mais uma, no fim", ["portas"], "farois", ["portas", "farois"]],
    ["a terceira", ["portas", "farois"], "luz", ["portas", "farois", "luz"]],
    ["uma quarta não entra", ["portas", "farois", "luz"], "mare", ["portas", "farois", "luz"]],
    ["desmarcar a do meio", ["portas", "farois", "luz"], "farois", ["portas", "luz"]],
    ["desmarcar a última que resta", ["portas"], "portas", []],
  ])("alternar_%s_GuardaAOrdemEmQueForamMarcadas", (_, fixadas, id, esperadas) => {
    // Act + Assert
    expect(alternar(fixadas, id)).toEqual(esperadas);
  });
});

describe("podeAlternar", () => {
  it.each([
    ["com duas, uma nova", ["portas", "farois"], "luz", true],
    ["com três, uma nova", ["portas", "farois", "luz"], "mare", false],
    ["com três, uma das marcadas", ["portas", "farois", "luz"], "luz", true],
  ])("podeAlternar_%s", (_, fixadas, id, esperado) => {
    // Act + Assert
    expect(podeAlternar(fixadas, id)).toBe(esperado);
  });
});
