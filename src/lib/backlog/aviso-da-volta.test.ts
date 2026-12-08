import { describe, expect, it } from "vitest";
import {
  ENDERECO_DOS_CONCLUIDOS,
  esquecerConcluido,
  guardarConcluido,
  textoDoAvisoDaVolta,
  tirarConcluido,
  type Guarda,
} from "./aviso-da-volta";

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

const MATRIX = { id: "tmdb-filme-603", titulo: "Matrix" };
const DUNA = { id: "ol-OL893414W", titulo: "Duna" };

describe("o aviso da volta", () => {
  it("tirarConcluido_DepoisDeGuardar_DevolveOTitulo", () => {
    // Arrange
    const guarda = sessao();
    guardarConcluido(MATRIX, guarda);

    // Act
    const concluido = tirarConcluido(guarda);

    // Assert
    expect(concluido).toEqual(MATRIX);
  });

  it("tirarConcluido_DuasVezes_ASegundaNaoTemNada", () => {
    // Arrange: o aviso aparece uma vez só.
    const guarda = sessao();
    guardarConcluido(MATRIX, guarda);
    tirarConcluido(guarda);

    // Act
    const deNovo = tirarConcluido(guarda);

    // Assert
    expect(deNovo).toBeNull();
    expect(guarda.valores.size).toBe(0);
  });

  it("tirarConcluido_SemNadaGuardado_Nada", () => {
    // Arrange, Act
    const concluido = tirarConcluido(sessao());

    // Assert
    expect(concluido).toBeNull();
  });

  it("guardarConcluido_OutroTitulo_FicaSoOUltimo", () => {
    // Arrange
    const guarda = sessao();
    guardarConcluido(MATRIX, guarda);

    // Act
    guardarConcluido(DUNA, guarda);

    // Assert
    expect(tirarConcluido(guarda)).toEqual(DUNA);
  });

  it("esquecerConcluido_OMesmoTitulo_NaoHaMaisAviso", () => {
    // Arrange: a conclusão foi desfeita antes da volta.
    const guarda = sessao();
    guardarConcluido(MATRIX, guarda);

    // Act
    esquecerConcluido(MATRIX.id, guarda);

    // Assert
    expect(tirarConcluido(guarda)).toBeNull();
  });

  it("esquecerConcluido_OutroTitulo_OAvisoContinua", () => {
    // Arrange
    const guarda = sessao();
    guardarConcluido(MATRIX, guarda);

    // Act
    esquecerConcluido(DUNA.id, guarda);

    // Assert
    expect(tirarConcluido(guarda)).toEqual(MATRIX);
  });

  it.each(["não é JSON", "null", "42", '{"id":"tmdb-filme-603"}', '{"id":603,"titulo":"Matrix"}'])(
    "tirarConcluido_ValorEstranho_%s_Nada",
    (valor) => {
      // Arrange
      const guarda = sessao();
      guarda.valores.set("quest-log:concluido-agora", valor);

      // Act
      const concluido = tirarConcluido(guarda);

      // Assert
      expect(concluido).toBeNull();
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
    const guardar = () => guardarConcluido(MATRIX, bloqueada);
    const esquecer = () => esquecerConcluido(MATRIX.id, bloqueada);

    // Assert
    expect(guardar).not.toThrow();
    expect(esquecer).not.toThrow();
    expect(tirarConcluido(bloqueada)).toBeNull();
  });

  it("guardarETirar_SemSessao_NadaQuebra", () => {
    // Arrange, Act: no servidor, não há sessão.
    guardarConcluido(MATRIX, null);

    // Assert
    expect(tirarConcluido(null)).toBeNull();
  });

  it("textoDoAvisoDaVolta_Matrix_FoiParaConcluidos", () => {
    // Arrange, Act
    const texto = textoDoAvisoDaVolta("Matrix");

    // Assert
    expect(texto).toBe("Matrix foi para Concluídos");
  });

  it("ENDERECO_DOS_CONCLUIDOS_OBacklogFiltradoPorConcluido", () => {
    // Assert
    expect(ENDERECO_DOS_CONCLUIDOS).toBe("/backlog?status=concluido");
  });
});
