import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { listarBacklog } from "@/lib/backlog/servidor";
import type { Cliente } from "@/lib/quests/servidor";
import { trajetoriaDeQuemEntrou } from "./servidor";

vi.mock("@/lib/backlog/servidor", () => ({ listarBacklog: vi.fn() }));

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
