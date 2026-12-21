import { describe, expect, it } from "vitest";
import { aplicar, descrever, inicial, type Mudanca } from "./diario-da-conta";
import { vazio } from "./registros";

const registro = { id: "ec90e915-f824-40c3-bbfd-59147efa25c9", tipo: "Memória", texto: "O reencontro", onde: "", dia: "2026-12-02" };
const evento = { dia: registro.dia, texto: "Jogando", chave: "status:1" };
const local = { ...vazio, registros: [registro], escolha: "Cinema", eventos: [evento], repeticoes: [registro.dia] };
const importar: Mudanca = { acao: "importar", texto: JSON.stringify(local) };

describe("diário da conta", () => {
  it("aplicar_ImportacaoRepetida_RespeitaEdicaoEPreferenciaDaConta", () => {
    // Arrange
    const antes = aplicar(inicial, { acao: "escolher", escolha: "Streaming" });
    const migrado = aplicar(antes, importar);
    const editado = aplicar(migrado, { acao: "guardar", novo: false, registro: { ...registro, texto: "Revisado" } });
    // Act
    const outraVez = aplicar(editado, importar);
    // Assert
    expect(migrado.registros).toEqual([registro]);
    expect(outraVez).toMatchObject({ escolha: "Streaming", eventos: [evento], versao: 4, importados: [registro.id] });
    expect(outraVez.registros).toEqual([{ ...registro, texto: "Revisado" }]);
    expect(outraVez).not.toHaveProperty("repeticoes");
    expect(inicial.registros).toEqual([]);
  });

  it("aplicar_CopiaAntiga_AExclusaoPermanece", () => {
    // Arrange
    const migrado = aplicar(inicial, importar);
    const excluido = aplicar(migrado, { acao: "excluir", id: registro.id });
    // Act / Assert
    expect(migrado.escolha).toBe("Cinema");
    expect(aplicar(excluido, importar).registros).toEqual([]);
    expect(() => aplicar(excluido, { acao: "guardar", novo: false, registro })).toThrow();
  });

  it("aplicar_ColisaoOuCopiaDanificada_NaoSubstituiNada", () => {
    // Arrange
    const antes = aplicar(inicial, { acao: "guardar", novo: true, registro });
    // Act / Assert
    expect(() => aplicar(antes, importar)).toThrow();
    expect(() => aplicar(antes, { acao: "importar", texto: "{" })).toThrow();
    expect(antes.registros).toEqual([registro]);
  });

  it("descrever_AtividadesDaObra_MantemDatasENomes", () => {
    // Arrange
    const dia = registro.dia;
    // Act / Assert
    expect(descrever({ dia, nota: 2 }, "jogo").texto).toBe("Avaliei com 1 estrela");
    expect(descrever({ dia, nota: 9 }, "filme").texto).toBe("Avaliei com 4,5 estrelas");
    expect(descrever({ dia, status: "em_andamento" }, "jogo")).toMatchObject({ dia, texto: "Jogando" });
    expect(descrever({ dia, temporada: 1, episodio: 2 }, "serie").texto).toBe("T1 E2");
    expect(descrever({ dia, pagina: 7, total: null }, "livro").texto).toBe("Página 7");
  });
});
