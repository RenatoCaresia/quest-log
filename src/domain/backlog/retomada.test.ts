import { describe, expect, it } from "vitest";
import { ordemDaRetomada } from "./retomada";

// "O Início mostra primeiro o que foi começado, retomado ou avançado por último"
// (docs/features/ql-08-inicio-e-perfil.feature, o Início em lista, decidido em 14/12/2026).
const item = (id: string, statusDesde: string) => ({ id, statusDesde });

describe("ordemDaRetomada", () => {
  it("ordemDaRetomada_SemProgressoSalvo_DoComecadoMaisRecentementeAoMaisAntigo", () => {
    // Arrange
    const itens = [item("hollow", "2026-10-03T15:00:00Z"), item("ruptura", "2026-11-12T15:00:00Z"), item("duna", "2026-11-20T15:00:00Z")];

    // Act
    const ordem = ordemDaRetomada(itens, {});

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["duna", "ruptura", "hollow"]);
  });

  it("ordemDaRetomada_ProgressoSalvoDepoisDoInicio_OAvancoMaisRecenteVemPrimeiro", () => {
    // Arrange: a Ruptura começou antes da Duna, mas teve um episódio salvo ontem
    const itens = [item("duna", "2026-11-20T15:00:00Z"), item("ruptura", "2026-11-12T15:00:00Z"), item("hollow", "2026-10-03T15:00:00Z")];
    const avancos = { ruptura: "2026-12-13T22:00:00Z" };

    // Act
    const ordem = ordemDaRetomada(itens, avancos);

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["ruptura", "duna", "hollow"]);
  });
});
