import { describe, expect, it } from "vitest";
import { xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import type { QuestDeQuemEntrou } from "@/lib/quests/tela";
import type { MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";
import { historicoNaTela, type DadosDoHistorico, type ObraDoHistorico } from "./historico";

// docs/features/ql-13-perfil.feature, fatia 8. 22/12/2026, ao meio-dia em São Paulo.
const RELOGIO = { agora: new Date("2026-12-22T15:00:00Z"), fuso: "America/Sao_Paulo" };
const AGORA = "2026-12-22T15:00:00Z";
const ENTROU = "2026-12-04T15:00:00Z";
const VAZIO: DadosDoHistorico = { obras: [], deNovo: [], xp: [], descobertas: [], quests: [], metas: [], criadaEm: ENTROU };

const obra = (mudancas: Partial<ObraDoHistorico> = {}): ObraDoHistorico => ({
  id: "tmdb-1", midia: "filme", titulo: "Farol de Sal", capa: "/farol.jpg", status: "concluido", statusDesde: AGORA, dataDoStatus: null, nota: null, avaliadoEm: null, ...mudancas,
});
const quest = (completadaEm: string | null): QuestDeQuemEntrou => ({
  id: "q", midia: "jogo", quantidade: 3, dias: 30, terminaEm: "2027-01-09T03:00:00Z",
  andamento: { estado: completadaEm ? "completada" : "falhou", placar: { atual: 3, meta: 3 }, completadaEm, recompensa: 3000 },
});
const meta = (completadaEm: string | null): MetaDeQuemEntrou => ({
  id: "m", midia: "filme", ano: 2026, quantidade: 24, terminaEm: "2027-01-01T03:00:00Z",
  andamento: { estado: completadaEm ? "completada" : "ativa", placar: { atual: 24, meta: 24 }, completadaEm, recompensa: 6000 },
});
const historico = (dados: Partial<DadosDoHistorico>) => historicoNaTela({ ...VAZIO, ...dados }, RELOGIO);
/** Cada dia com as linhas dele, como se lê na tela. */
const lido = (dados: Partial<DadosDoHistorico>) => historico(dados).map(({ nome, linhas }) => [nome, ...linhas.map(({ titulo, detalhe }) => `${titulo} | ${detalhe}`)]);

describe("historicoNaTela", () => {
  // A tabela "O que entra".
  it.each<[string, Partial<DadosDoHistorico>, string]>([
    ["o filme", { obras: [obra()] }, "Farol de Sal | Assistiu ao filme"],
    ["a série", { obras: [obra({ midia: "serie" })] }, "Farol de Sal | Terminou a série"],
    ["o livro", { obras: [obra({ midia: "livro" })] }, "Farol de Sal | Leu o livro"],
    ["o jogo", { obras: [obra({ midia: "jogo" })] }, "Farol de Sal | Finalizou o jogo"],
    ["a nota de outro dia", { obras: [obra({ dataDoStatus: "2019-03-10", nota: 8, avaliadoEm: AGORA })] }, "Farol de Sal | Deu a nota"],
    ["o filme de novo", { obras: [obra({ dataDoStatus: "2019-03-10" })], deNovo: [{ id: "tmdb-1", dia: "2026-12-22", em: AGORA }] }, "Farol de Sal | Assistiu de novo"],
    ["a série de novo", { obras: [obra({ midia: "serie", dataDoStatus: "2019-03-10" })], deNovo: [{ id: "tmdb-1", dia: "2026-12-22", em: AGORA }] }, "Farol de Sal | Assistiu de novo"],
    ["o livro de novo", { obras: [obra({ midia: "livro", dataDoStatus: "2019-03-10" })], deNovo: [{ id: "tmdb-1", dia: "2026-12-22", em: AGORA }] }, "Farol de Sal | Leu de novo"],
    ["o jogo de novo", { obras: [obra({ midia: "jogo", dataDoStatus: "2019-03-10" })], deNovo: [{ id: "tmdb-1", dia: "2026-12-22", em: AGORA }] }, "Farol de Sal | Jogou de novo"],
    ["a conquista", { descobertas: [{ id: "d", nome: "Três Portas", raridade: "rara", em: AGORA }] }, "Três Portas | Conquista Rara"],
    ["o nível", { xp: [{ xp: xpParaAlcancarNivel(12), em: AGORA }] }, "Nível 12 | Subiu de nível · Veterano"],
    ["a quest", { quests: [quest(AGORA)] }, "Concluir 3 jogos em 30 dias | Quest completada · +3.000 XP"],
    ["a meta", { metas: [meta(AGORA)] }, "Assistir 24 filmes em 2026 | Meta alcançada · +6.000 XP"],
  ])("historicoNaTela_%s", (_, dados, linha) => {
    // Act + Assert
    expect(lido(dados)[0]).toEqual(["Hoje", linha]);
  });

  it("historicoNaTela_QuestEMetaSemCompletar_NenhumaLinha", () => {
    // Act + Assert
    expect(lido({ quests: [quest(null)], metas: [meta(null)] })).toEqual([["4 de dezembro", "Você entrou no Quest Log | Sua história começa aqui"]]);
  });

  it("historicoNaTela_ContaDeHoje_AEntradaEmHoje", () => {
    // Act + Assert
    expect(lido({ criadaEm: AGORA })).toEqual([["Hoje", "Você entrou no Quest Log | Sua história começa aqui"]]);
  });

  it("historicoNaTela_FilmeDe2019_OQueOAppDeuFicaEmHojeEAEntradaVemAntesDoFilme", () => {
    // Arrange: o filme, a quest e o nível são da mesma ação
    const dados = { obras: [obra({ dataDoStatus: "2019-03-10" })], quests: [quest(AGORA)], xp: [{ xp: xpParaAlcancarNivel(2), em: AGORA }] };

    // Act + Assert
    expect(lido(dados)).toEqual([
      ["Hoje", "Concluir 3 jogos em 30 dias | Quest completada · +3.000 XP", "Nível 2 | Subiu de nível · Aprendiz"],
      ["4 de dezembro", "Você entrou no Quest Log | Sua história começa aqui"],
      ["10 de março de 2019", "Farol de Sal | Assistiu ao filme"],
    ]);
  });

  it("historicoNaTela_AsMesmasObrasEmVariasLinhas_CadaLinhaTemASuaChave", () => {
    // Arrange
    const dados = {
      obras: [obra({ nota: 9, dataDoStatus: "2019-03-10", avaliadoEm: AGORA })],
      deNovo: [{ id: "tmdb-1", dia: "2026-12-22", em: AGORA }, { id: "tmdb-1", dia: "2026-12-20", em: "2026-12-20T15:00:00Z" }],
    };

    // Act
    const linhas = historico(dados).flatMap((dia) => dia.linhas);

    // Assert
    expect(linhas).toHaveLength(5);
    expect(new Set(linhas.map(({ chave }) => chave)).size).toBe(5);
  });

  it("historicoNaTela_CadaTipo_LevaOQueATelaDesenha", () => {
    // Arrange
    const dados = { obras: [obra({ nota: 9, avaliadoEm: AGORA })], descobertas: [{ id: "d", nome: "Três Portas", raridade: "rara" as const, em: AGORA }], quests: [quest(AGORA)], xp: [{ xp: xpParaAlcancarNivel(2), em: AGORA }] };

    // Act
    const [hoje, entrada] = historico(dados);

    // Assert
    expect(hoje.linhas).toMatchObject([
      { tipo: "obra", obra: { id: "tmdb-1", midia: "filme", capa: "/farol.jpg" }, nota: 9 },
      { tipo: "conquista", raridade: "rara" },
      { tipo: "quest", midia: "jogo" },
      { tipo: "nivel", nivel: 2 },
    ]);
    expect(entrada.linhas).toMatchObject([{ tipo: "entrada", nivel: 1 }]);
  });
});
