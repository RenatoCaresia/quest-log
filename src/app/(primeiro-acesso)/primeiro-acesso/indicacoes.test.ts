import { describe, expect, it } from "vitest";
import { combina, duracao, livres, sortear, type Obra } from "./indicacoes";

const filme: Obra = { id: "f", midia: "filme", titulo: "Duna", ano: 2021, capa: null, autoria: null, generos: "Ficção científica" };

describe("Balconista", () => {
  it.each([["Até 30 min", 30], ["Até 1 h", 60], ["Até 2 h", 120]] as const)("combina_%s_RespeitaOLimite", (tempo, limite) => {
    const filtros = { ...livres, tempo };
    expect(combina({ ...filme, minutos: limite - 1 }, filtros)).toBe(true);
    expect(combina({ ...filme, minutos: limite }, filtros)).toBe(true);
    expect(combina({ ...filme, minutos: limite + 1 }, filtros)).toBe(false);
    expect(combina(filme, filtros)).toBe(false);
    expect(combina({ ...filme, midia: "livro" }, filtros)).toBe(true);
    expect(combina({ ...filme, midia: "jogo" }, filtros)).toBe(true);
  });

  it("combina_FiltrosOpcionais_CruzaMidiaTempoEClima", () => {
    const serie = { ...filme, midia: "serie" as const, minutos: 42, generos: "Mystery" };
    expect(combina({ ...filme, generos: undefined }, livres)).toBe(true);
    expect(combina(filme, { ...livres, clima: "Reflexão" })).toBe(true);
    expect(combina(serie, { midia: "serie", tempo: "Até 1 h", clima: "Tensão" })).toBe(true);
    expect(combina(serie, { midia: "serie", tempo: "Até 30 min", clima: "Tensão" })).toBe(false);
    expect(combina(serie, { ...livres, midia: "filme" })).toBe(false);
    expect(duracao(serie, "Sem pressa")).toBe("42 min por episódio");
  });

  it("sortear_AoEsgotar_NaoRepeteAAnterior", () => {
    const lista = [filme, { ...filme, id: "b" }, { ...filme, id: "c" }];
    const rodada = sortear(lista, sortear(lista, sortear(lista, [])));
    expect(new Set(rodada).size).toBe(3);
    expect(sortear(lista, rodada)[0]).not.toBe(rodada[2]);
  });
});
