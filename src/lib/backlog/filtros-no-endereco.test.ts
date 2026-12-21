import { describe, expect, it } from "vitest";
import { SEM_FILTROS } from "@/domain/backlog/filtros";
import { consultaDaSecao, consultaDosFiltros, filtrosDoEndereco } from "./filtros-no-endereco";

describe("filtrosDoEndereco", () => {
  it("filtrosDoEndereco_ComOsQuatroFiltros_LeCadaUm", () => {
    // Arrange
    const parametros = new URLSearchParams("midia=livro&status=concluido&favoritos=1&ano=2026");

    // Act
    const filtros = filtrosDoEndereco(parametros);

    // Assert
    expect(filtros).toEqual({ midia: "livro", status: "concluido", soFavoritos: true, ano: 2026 });
  });

  it.each([
    ["midia=podcast", "uma mídia que não existe"],
    ["status=terminado", "um status que não existe"],
    ["favoritos=sim", "favoritos diferente de 1"],
    ["ano=26", "um ano sem quatro dígitos"],
    ["ano=2026a", "um ano com letra"],
    ["", "nada"],
  ])("filtrosDoEndereco_Com %s_AbreNaLista (%s)", (consulta) => {
    // Act
    const filtros = filtrosDoEndereco(new URLSearchParams(consulta));

    // Assert
    expect(filtros).toEqual({ ...SEM_FILTROS, status: "quero" });
  });

  it.each([
    ["ano=2025", "concluido", 2025],
    ["status=pausado&ano=2025", "pausado", null],
    ["status=quero&ano=2026", "quero", null],
    ["status=concluido", "concluido", null],
  ] as const)("filtrosDoEndereco_Com_%s_AbreEm_%s_ComAno_%s", (consulta, status, ano) => {
    // Arrange
    const parametros = new URLSearchParams(consulta);

    // Act
    const filtros = filtrosDoEndereco(parametros);

    // Assert
    expect(filtros).toEqual({ ...SEM_FILTROS, status, ano });
  });
});

describe("consultaDosFiltros", () => {
  it("consultaDosFiltros_SemFiltros_FicaVazia", () => {
    // Act
    const consulta = consultaDosFiltros(SEM_FILTROS);

    // Assert
    expect(consulta).toBe("");
  });

  it("consultaDosFiltros_ComOsQuatro_SempreNaMesmaOrdem", () => {
    // Act
    const consulta = consultaDosFiltros({ ano: 2026, soFavoritos: true, status: "concluido", midia: "livro" });

    // Assert
    expect(consulta).toBe("?midia=livro&status=concluido&favoritos=1&ano=2026");
  });

  it("consultaDosFiltros_IdaEVolta_DevolveOsMesmosFiltros", () => {
    // Arrange
    const filtros = { midia: "jogo" as const, status: "quero" as const, soFavoritos: true, ano: null };

    // Act
    const devolta = filtrosDoEndereco(new URLSearchParams(consultaDosFiltros(filtros)));

    // Assert
    expect(devolta).toEqual(filtros);
    expect(consultaDosFiltros(filtros)).toBe("?midia=jogo&status=quero&favoritos=1");
    expect(consultaDaSecao(filtros)).toBe("?midia=jogo&favoritos=1");
  });
});
