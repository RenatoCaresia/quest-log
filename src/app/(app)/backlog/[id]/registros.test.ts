import { describe, expect, it } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { descrever } from "./diario-da-conta";
import { chaveDaFicha, contexto, historico, lerCaderno, ritmoDaLeitura, vazio } from "./registros";

const item: ItemDoBacklog = {
  id: "ol-OL893414W", midia: "livro", titulo: "Duna", tituloOriginal: null, autoria: "Frank Herbert",
  nota: null, favorito: false, capa: null, ano: 1965, status: "em_andamento",
  adicionadoEm: "2026-11-01T12:00:00Z", statusDesde: "2026-12-05T10:00:00Z", dataDoStatus: "2026-12-01",
  progresso: { midia: "livro", pagina: 95, totalDePaginas: 300 },
};

describe("diário da ficha", () => {
  it("chaveDaFicha_OutraContaOuOutraObra_NaoMisturaRegistros", () => {
    // Arrange
    const outra = { ...item, id: "ol-OL1W" };
    // Act
    const chave = chaveDaFicha("a", item);
    // Assert
    expect(chave).not.toEqual(chaveDaFicha("b", item));
    expect(chave).not.toEqual(chaveDaFicha("a", outra));
    expect(chave).not.toEqual(chaveDaFicha("a", { ...item, adicionadoEm: "2026-12-20T10:00:00Z" }));
  });

  it("lerCaderno_DadosDanificados_RecusaAntesDeSobrescrever", () => {
    // Arrange
    const errado = JSON.stringify({ ...vazio, repeticoes: ["2026-02-30"] });
    // Act / Assert
    expect(lerCaderno(null)).toEqual(vazio);
    expect(lerCaderno(JSON.stringify(vazio))).toEqual(vazio);
    expect(() => lerCaderno(errado)).toThrow();
    expect(() => lerCaderno("{")).toThrow();
  });

  it("historico_DataCorrigidaEProgresso_RespeitaODiaSemRepetirStatus", () => {
    // Arrange
    const novo = { ...item, dataDoStatus: "2026-12-02", progresso: { midia: "livro" as const, pagina: 100, totalDePaginas: 300 } };
    // Act
    const progresso = descrever({ dia: "2026-12-10", pagina: 100, total: 300 }, "livro");
    const atual = { ...vazio, eventos: [progresso] };
    // Assert
    expect(historico(atual, novo, "UTC").map((r) => r.dia)).toEqual(["2026-12-10", "2026-12-02", "2026-11-01"]);
    expect(progresso.texto).toBe("Página 100 de 300");
    expect(contexto(novo, "")).toBe("Página 100 de 300");
    expect(contexto({ ...novo, midia: "jogo", progresso: null }, "68 h")).toBe("");
  });

  it("ritmoDaLeitura_IncluiPrimeiroDiaEArredondaParaCima_SoComDadosSuficientes", () => {
    // Arrange
    const inicio = "2026-11-30";
    // Act / Assert
    expect(ritmoDaLeitura(95, 300, inicio, "2026-12-04")).toEqual({ media: "19", dias: 11 });
    expect(ritmoDaLeitura(95, 300, inicio, inicio)).toEqual({ media: "95", dias: 3 });
    expect(ritmoDaLeitura(0, 300, inicio, inicio)).toBeNull();
    expect(ritmoDaLeitura(300, 300, inicio, inicio)).toBeNull();
    expect(ritmoDaLeitura(1, 300, inicio, "2026-11-29")).toBeNull();
  });
});
