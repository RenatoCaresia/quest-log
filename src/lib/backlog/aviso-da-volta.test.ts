import { describe, expect, it } from "vitest";
import { avisoDaVolta, guardarMudanca, tirarMudanca, type Guarda, type MudancaDeStatus } from "./aviso-da-volta";

/** Uma sessão de navegador de mentira, só com o que o aviso usa. */
function sessao(): Guarda & { valores: Map<string, string> } {
  const valores = new Map<string, string>();
  return {
    valores,
    getItem: (chave) => valores.get(chave) ?? null,
    setItem: (chave, valor) => void valores.set(chave, valor),
    removeItem: (chave) => void valores.delete(chave),
  };
}

const MATRIX: MudancaDeStatus = { titulo: "Matrix", status: "concluido" };
const DUNA: MudancaDeStatus = { titulo: "Duna", status: "pausado" };

describe("o aviso da volta", () => {
  it("tirarMudanca_DepoisDeGuardar_DevolveOTitulo", () => {
    // Arrange
    const guarda = sessao();
    guardarMudanca(MATRIX, guarda);

    // Act
    const mudanca = tirarMudanca(guarda);

    // Assert
    expect(mudanca).toEqual(MATRIX);
  });

  it("tirarMudanca_DuasVezes_ASegundaNaoTemNada", () => {
    // Arrange: o aviso aparece uma vez só.
    const guarda = sessao();
    guardarMudanca(MATRIX, guarda);
    tirarMudanca(guarda);

    // Act
    const deNovo = tirarMudanca(guarda);

    // Assert
    expect(deNovo).toBeNull();
    expect(guarda.valores.size).toBe(0);
  });

  it("tirarMudanca_SemNadaGuardado_Nada", () => {
    // Arrange, Act
    const mudanca = tirarMudanca(sessao());

    // Assert
    expect(mudanca).toBeNull();
  });

  it("guardarMudanca_OutroTitulo_FicaSoOUltimo", () => {
    // Arrange
    const guarda = sessao();
    guardarMudanca(MATRIX, guarda);

    // Act
    guardarMudanca(DUNA, guarda);

    // Assert
    expect(tirarMudanca(guarda)).toEqual(DUNA);
  });

  it.each(["não é JSON", "null", "42", '{"titulo":"Matrix"}', '{"titulo":603,"status":"concluido"}', '{"titulo":"Matrix","status":"visto"}'])(
    "tirarMudanca_ValorEstranho_%s_Nada",
    (valor) => {
      // Arrange
      const guarda = sessao();
      guarda.valores.set("quest-log:mudou-de-status", valor);

      // Act
      const mudanca = tirarMudanca(guarda);

      // Assert
      expect(mudanca).toBeNull();
    },
  );

  it("guardarETirar_SessaoBloqueada_NadaQuebra", () => {
    // Arrange: o navegador recusa a sessão (modo privado, cota cheia).
    const bloqueada: Guarda = {
      getItem: () => {
        throw new Error("bloqueada");
      },
      setItem: () => {
        throw new Error("bloqueada");
      },
      removeItem: () => {
        throw new Error("bloqueada");
      },
    };

    // Act
    const guardar = () => guardarMudanca(MATRIX, bloqueada);

    // Assert
    expect(guardar).not.toThrow();
    expect(tirarMudanca(bloqueada)).toBeNull();
  });

  it("guardarETirar_SemSessao_NadaQuebra", () => {
    // Arrange, Act: no servidor, não há sessão.
    guardarMudanca(MATRIX, null);

    // Assert
    expect(tirarMudanca(null)).toBeNull();
  });

  // Concluir avisa sempre; os outros, só quando a obra saiu do filtro de status (15/12/2026).
  it.each([
    ["concluido", null, "Matrix foi para Minha estante"],
    ["concluido", "em_andamento", "Matrix foi para Minha estante"],
    ["concluido", "concluido", "Matrix foi para Minha estante"],
    ["pausado", "em_andamento", "Matrix foi para Pausados"],
    ["pausado", "pausado", null],
    ["pausado", null, null],
    ["abandonado", "quero", "Matrix foi para Abandonados"],
    ["quero", "abandonado", "Matrix foi para a lista"],
    ["em_andamento", "quero", "Matrix foi para Em andamento"],
    ["em_andamento", "em_andamento", null],
  ] as const)("avisoDaVolta_Para_%s_ComOFiltro_%s_%s", (status, filtro, esperado) => {
    // Act
    const aviso = avisoDaVolta({ titulo: "Matrix", status }, filtro);

    // Assert
    expect(aviso?.texto ?? null).toBe(esperado);
    if (aviso) expect(aviso.href).toBe(status === "quero" ? "/backlog" : `/backlog?status=${status}`);
  });
});
