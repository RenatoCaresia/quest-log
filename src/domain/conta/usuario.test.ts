import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RESERVADOS, usuarioParaGuardar } from "./usuario";

// Regras em docs/features/ql-13-perfil.feature, "o nome de usuário é opcional e só de uma pessoa".

describe("usuarioParaGuardar", () => {
  it.each([
    ["vazio", "", { usuario: null }],
    ["só espaços", "   ", { usuario: null }],
    ["2 caracteres", "an", "formato"],
    ["3 caracteres", "ana", { usuario: "ana" }],
    ["4 caracteres", "anap", { usuario: "anap" }],
    ["19 caracteres", "ana_lima_2024_filme", { usuario: "ana_lima_2024_filme" }],
    ["20 caracteres", "ana_lima_2024_filmes", { usuario: "ana_lima_2024_filmes" }],
    ["21 caracteres", "ana_lima_2024_filmes1", "formato"],
    ["maiúsculas viram minúsculas", "AnaLima", { usuario: "analima" }],
    ["espaços nas pontas saem", "  analima ", { usuario: "analima" }],
    ["espaço no meio", "ana lima", "formato"],
    ["ponto", "ana.lima", "formato"],
    ["acento", "joão", "formato"],
    ["emoji", "ana🎬", "formato"],
    ["quebra de linha no meio", "ana\nlima", "formato"],
  ])("usuarioParaGuardar_%s", (_caso, texto, esperado) => {
    // Act
    const resultado = usuarioParaGuardar(texto);

    // Assert
    expect(resultado).toEqual(esperado);
  });

  it.each(["astralyze", "questlog", "quest_log", "admin", "suporte", "ajuda", "perfil", "conta", "moderacao"])("usuarioParaGuardar_Reservado_%s", (reservado) => {
    // Act
    const resultado = [reservado, reservado.toUpperCase()].map(usuarioParaGuardar);

    // Assert
    expect(resultado).toEqual(["reservado", "reservado"]);
  });

  it("usuarioParaGuardar_ParecidoComUmReservado_Vale", () => {
    // Act
    const resultado = usuarioParaGuardar("admin1");

    // Assert
    expect(resultado).toEqual({ usuario: "admin1" });
  });

  it("RESERVADOS_SaoOsMesmosQueOBancoRecusa", () => {
    // Arrange
    const migration = readFileSync("supabase/migrations/20261221180000_cartao_do_perfil.sql", "utf8");

    // Act
    const doBanco = /usuario not in \(([^)]*)\)/.exec(migration)![1].split(",").map((nome) => nome.trim().replaceAll("'", ""));

    // Assert
    expect(doBanco).toEqual([...RESERVADOS]);
  });
});
