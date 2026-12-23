import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { listarBacklog } from "@/lib/backlog/servidor";
import { questsDeQuemEntrou, type Cliente } from "@/lib/quests/servidor";
import { metasDeQuemEntrou, paginasLidasNosAnos } from "@/lib/quests/servidor-das-metas";
import { historicoDeQuemEntrou, metasEQuestsDeQuemEntrou, trajetoriaDeQuemEntrou } from "./servidor";

vi.mock("@/lib/backlog/servidor", () => ({ listarBacklog: vi.fn() }));
vi.mock("@/lib/quests/servidor", () => ({ questsDeQuemEntrou: vi.fn() }));
vi.mock("@/lib/quests/servidor-das-metas", () => ({ metasDeQuemEntrou: vi.fn(), paginasLidasNosAnos: vi.fn() }));

// docs/features/ql-13-perfil.feature, fatia 5: "O banco não respondeu" e "O dia é o do meu fuso".

/** 23h de 31 de dezembro de 2026, em São Paulo. */
const RELOGIO = { agora: new Date("2027-01-01T02:00:00Z"), fuso: "America/Sao_Paulo" };
const filme = (status: ItemDoBacklog["status"]) =>
  ({ id: `tmdb-${status}`, midia: "filme", titulo: "Duna", capa: null, nota: null, status, statusDesde: "2027-01-01T01:30:00Z", dataDoStatus: null }) as ItemDoBacklog;

/** Uma conta criada em 2025. A resposta de cada ano vem do teste. */
function banco(doAno: (ano: number) => { data?: unknown; error?: { code: string } }) {
  const rpc = vi.fn(async (_nome: string, { ano }: { ano: number }) => ({ data: null, error: null, ...doAno(ano) }));
  const getUser = async () => ({ data: { user: { created_at: "2025-06-01T12:00:00Z" } } });
  return { cliente: { rpc, auth: { getUser } } as unknown as Cliente, rpc };
}

describe("trajetoriaDeQuemEntrou", () => {
  beforeEach(() => {
    vi.mocked(listarBacklog).mockResolvedValue([filme("concluido"), filme("quero")]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("trajetoriaDeQuemEntrou_NoFimDoAno_UsaOFusoDaConta", async () => {
    // Arrange
    const { cliente } = banco((ano) => ({ data: [{ paginas: String(ano), episodios: "3" }] }));

    // Act
    const trajetoria = await trajetoriaDeQuemEntrou(cliente, RELOGIO);

    // Assert
    expect(trajetoria?.hoje).toBe("2026-12-31");
    expect(trajetoria?.obras).toEqual([{ id: "tmdb-concluido", midia: "filme", titulo: "Duna", capa: null, nota: null, dia: "2026-12-31" }]);
    expect(trajetoria?.status.filme).toMatchObject({ concluido: 1, quero: 1 });
    expect(trajetoria?.progresso).toEqual([
      { ano: 2025, paginas: 2025, episodios: 3 },
      { ano: 2026, paginas: 2026, episodios: 3 },
    ]);
  });

  it("trajetoriaDeQuemEntrou_SemAsObras_Null", async () => {
    // Arrange
    vi.mocked(listarBacklog).mockResolvedValue(null);
    const { cliente } = banco(() => ({ data: [] }));

    // Act
    const trajetoria = await trajetoriaDeQuemEntrou(cliente, RELOGIO);

    // Assert
    expect(trajetoria).toBeNull();
  });

  it("trajetoriaDeQuemEntrou_UmAnoFalhou_NaoMostraUmTotalPelaMetade", async () => {
    // Arrange
    const { cliente } = banco((ano) => (ano === 2025 ? { error: { code: "57014" } } : { data: [] }));

    // Act
    const trajetoria = await trajetoriaDeQuemEntrou(cliente, RELOGIO);

    // Assert
    expect(trajetoria).toBeNull();
  });
});

// Fatia 6: "O banco não respondeu" e o convite, que não são a mesma coisa.
describe("metasEQuestsDeQuemEntrou", () => {
  const cliente = {} as Cliente;
  const meta = (midia: "livro" | "filme") =>
    ({ id: midia, midia, ano: 2026, quantidade: 4, terminaEm: "2027-01-01T03:00:00Z", andamento: { estado: "ativa", placar: { atual: 1, meta: 4 }, completadaEm: null, recompensa: 3000 } }) as const;

  beforeEach(() => {
    vi.mocked(questsDeQuemEntrou).mockResolvedValue([]);
    vi.mocked(metasDeQuemEntrou).mockResolvedValue({ metas: [], itens: [] });
    vi.mocked(paginasLidasNosAnos).mockResolvedValue(new Map());
  });

  it("metasEQuestsDeQuemEntrou_ComMetaDeLivros_LeAsPaginasSoDoAnoDela", async () => {
    // Arrange
    vi.mocked(metasDeQuemEntrou).mockResolvedValue({ metas: [meta("filme"), meta("livro")], itens: [] });
    vi.mocked(paginasLidasNosAnos).mockResolvedValue(new Map([[2026, 830]]));

    // Act
    const lido = await metasEQuestsDeQuemEntrou(cliente, RELOGIO);

    // Assert
    expect(paginasLidasNosAnos).toHaveBeenCalledWith(cliente, [2026], "America/Sao_Paulo");
    expect(lido?.naTela?.anos[0].metas.map(({ paginas }) => paginas)).toEqual([null, "830 páginas lidas"]);
  });

  it("metasEQuestsDeQuemEntrou_SemNada_RespondeSemNadaParaMostrar", async () => {
    // Act + Assert
    expect(await metasEQuestsDeQuemEntrou(cliente, RELOGIO)).toEqual({ naTela: null });
  });

  it.each([
    ["as quests", () => vi.mocked(questsDeQuemEntrou).mockResolvedValue(null)],
    ["as metas", () => vi.mocked(metasDeQuemEntrou).mockResolvedValue(null)],
  ])("metasEQuestsDeQuemEntrou_OBancoNaoDeu%s_Null", async (_, falhar) => {
    // Arrange
    falhar();

    // Act + Assert
    expect(await metasEQuestsDeQuemEntrou(cliente, RELOGIO)).toBeNull();
  });
});

describe("historicoDeQuemEntrou", () => {
  type Respostas = Partial<Record<"itens_do_backlog" | "eventos_de_xp" | "vezes_de_novo", { data?: unknown[]; error?: { code: string } }>>;

  /** Um banco que devolve cada leitura em páginas, como a API. */
  function bancoDoHistorico(respostas: Respostas) {
    const ler = (nome: keyof Respostas) => {
      const { data = [], error = null } = respostas[nome] ?? {};
      const consulta = { select: () => consulta, eq: () => consulta, order: () => consulta, range: async (de: number, ate: number) => ({ data: error ? null : data.slice(de, ate + 1), error }) };
      return consulta;
    };
    const getUser = async () => ({ data: { user: { created_at: "2026-12-04T15:00:00Z" } } });
    return { from: ler, rpc: ler, auth: { getUser } } as unknown as Cliente;
  }
  const farol = {
    id_na_fonte: "tmdb-1", midia: "filme", titulo: "Farol de Sal", capa: null, nota: 9, status: "concluido",
    status_desde: "2027-01-01T01:30:00Z", data_do_status: null, avaliado_em: "2027-01-01T01:40:00Z",
  };

  beforeEach(() => {
    vi.mocked(questsDeQuemEntrou).mockResolvedValue([]);
    vi.mocked(metasDeQuemEntrou).mockResolvedValue({ metas: [], itens: [] });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("historicoDeQuemEntrou_NoFimDoAno_UsaOFusoDaConta", async () => {
    // Arrange: 22h30 de 31 de dezembro em São Paulo, e a vez de novo no dia que o banco anotou
    const banco = bancoDoHistorico({ itens_do_backlog: { data: [farol] }, vezes_de_novo: { data: [{ id_na_fonte: "tmdb-1", dia: "2026-12-30", em: "2026-12-31T01:00:00Z" }] } });

    // Act
    const dias = await historicoDeQuemEntrou(banco, [], RELOGIO);

    // Assert
    expect(dias?.map(({ nome, linhas }) => [nome, ...linhas.map(({ detalhe }) => detalhe)])).toEqual([
      ["Hoje", "Assistiu ao filme"],
      ["Ontem", "Assistiu de novo"],
      ["4 de dezembro", "Sua história começa aqui"],
    ]);
    expect(dias?.[0].linhas[0]).toMatchObject({ nota: 9 });
  });

  it("historicoDeQuemEntrou_MaisDeUmaPaginaDeXp_SomaTodas", async () => {
    // Arrange: 501 parcelas de 2 XP; só com a última a conta chega aos 1.000 do nível 2
    const parcela = { xp: 2, criado_em: "2026-12-05T15:00:00Z" };
    const banco = bancoDoHistorico({ eventos_de_xp: { data: [...Array.from({ length: 499 }, () => parcela), { ...parcela, xp: 1 }, { ...parcela, criado_em: "2026-12-06T15:00:00Z" }] } });

    // Act
    const dias = await historicoDeQuemEntrou(banco, [], RELOGIO);

    // Assert
    expect(dias?.map(({ nome, linhas }) => [nome, linhas[0].titulo])).toEqual([["6 de dezembro", "Nível 2"], ["4 de dezembro", "Você entrou no Quest Log"]]);
  });

  it.each(["itens_do_backlog", "eventos_de_xp", "vezes_de_novo"] as const)("historicoDeQuemEntrou_Sem_%s_NaoMostraAMetade", async (leitura) => {
    // Act
    const dias = await historicoDeQuemEntrou(bancoDoHistorico({ [leitura]: { error: { code: "57014" } } }), [], RELOGIO);

    // Assert
    expect(dias).toBeNull();
  });

  it("historicoDeQuemEntrou_SemAsDescobertas_NaoMostraAMetade", async () => {
    // Act + Assert
    expect(await historicoDeQuemEntrou(bancoDoHistorico({}), null, RELOGIO)).toBeNull();
  });
});
