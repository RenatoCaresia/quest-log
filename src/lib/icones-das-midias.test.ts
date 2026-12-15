import { describe, expect, it } from "vitest";
import { CAMINHOS_DOS_ICONES_DAS_MIDIAS as CAMINHOS, caminhoDoIconeDaMidia } from "./icones-das-midias";

// O controle de Super Nintendo muda com o tamanho (docs/acabamento.md, a Linha D, Selo).
describe("caminhoDoIconeDaMidia", () => {
  it.each([
    [14, CAMINHOS["jogo-pequeno"]],
    [19, CAMINHOS["jogo-pequeno"]],
    [20, CAMINHOS["jogo-medio"]],
    [21, CAMINHOS["jogo-medio"]],
    [31, CAMINHOS["jogo-medio"]],
    [32, CAMINHOS.jogo],
    [33, CAMINHOS.jogo],
  ])("caminhoDoIconeDaMidia_JogoCom%iPx_ODesenhoDoTamanho", (tamanho, esperado) => {
    // Act
    const caminho = caminhoDoIconeDaMidia("jogo", tamanho);

    // Assert
    expect(caminho).toBe(esperado);
  });

  it.each(["filme", "serie", "livro"] as const)("caminhoDoIconeDaMidia_%s_OMesmoDesenhoEmTodoTamanho", (midia) => {
    // Act
    const pequeno = caminhoDoIconeDaMidia(midia, 14);
    const grande = caminhoDoIconeDaMidia(midia, 34);

    // Assert
    expect(pequeno).toBe(CAMINHOS[midia]);
    expect(grande).toBe(CAMINHOS[midia]);
  });
});
