import { beforeEach, describe, expect, it } from "vitest";
import { escolherSom, esquecerEscolha, somLigado, type Guarda } from "./preferencia";

/** Um navegador de mentira, que guarda numa memória. */
function navegador(): Guarda {
  const memoria = new Map<string, string>();
  return { getItem: (chave) => memoria.get(chave) ?? null, setItem: (chave, valor) => void memoria.set(chave, valor) };
}

const BLOQUEADO: Guarda = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
};

beforeEach(esquecerEscolha);

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature (a comemoração).
describe("a escolha do som", () => {
  it("somLigado_NuncaEscolheu_Ligado", () => {
    // Act e Assert
    expect(somLigado(navegador())).toBe(true);
  });

  it.each([false, true])("escolherSom_%s_ContinuaAssimNaProximaVisita", (ligado) => {
    // Arrange
    const guarda = navegador();
    escolherSom(!ligado, guarda);

    // Act
    escolherSom(ligado, guarda);
    esquecerEscolha();

    // Assert
    expect(somLigado(guarda)).toBe(ligado);
  });

  it("escolherSom_NavegadorBloqueado_ValeNestaVisita", () => {
    // Arrange: sem onde guardar, o som começa ligado
    expect(somLigado(BLOQUEADO)).toBe(true);

    // Act
    escolherSom(false, BLOQUEADO);

    // Assert
    expect(somLigado(BLOQUEADO)).toBe(false);
  });
});
