import { describe, expect, it } from "vitest";
import { enderecoDoHistorico, fichaDoHistorico, recorteDoEndereco } from "./historico-no-endereco";

const ler = (consulta: string) => recorteDoEndereco(new URLSearchParams(consulta));

describe("recorteDoEndereco", () => {
  it.each([
    ["", "tudo", 24],
    ["ver=notas&linhas=48", "notas", 48],
    ["ver=podcasts", "tudo", 24],
    ["linhas=23", "tudo", 24],
    ["linhas=24", "tudo", 24],
    ["linhas=25", "tudo", 25],
    ["linhas=30.5", "tudo", 24],
    ["linhas=muitas", "tudo", 24],
  ])("recorteDoEndereco_%s", (consulta, filtro, quantas) => {
    // Act + Assert
    expect(ler(consulta)).toEqual({ filtro, quantas });
  });
});

describe("enderecoDoHistorico", () => {
  it.each([
    [{ filtro: "tudo", quantas: 24 }, "/perfil/historico"],
    [{ filtro: "obras", quantas: 24 }, "/perfil/historico?ver=obras"],
    [{ filtro: "tudo", quantas: 48 }, "/perfil/historico?linhas=48"],
    [{ filtro: "metas", quantas: 72 }, "/perfil/historico?ver=metas&linhas=72"],
  ] as const)("enderecoDoHistorico_%o", (recorte, endereco) => {
    // Act + Assert
    expect(enderecoDoHistorico(recorte)).toBe(endereco);
  });
});

describe("fichaDoHistorico", () => {
  it("fichaDoHistorico_ComFiltroEMaisLinhas_AFichaDevolveORecorte", () => {
    // Arrange
    const recorte = { filtro: "obras", quantas: 48 } as const;

    // Act
    const ficha = new URL(fichaDoHistorico("tmdb/1", recorte), "https://quest.test");

    // Assert
    expect(ficha.pathname).toBe("/backlog/tmdb%2F1");
    expect(ficha.searchParams.get("de")).toBe("historico");
    expect(recorteDoEndereco(ficha.searchParams)).toEqual(recorte);
  });
});
