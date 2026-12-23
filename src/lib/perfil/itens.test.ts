import { beforeEach, describe, expect, it, vi } from "vitest";
import { itensDeQuemEntrou, itensSemAviso } from "./itens";

// docs/features/ql-13-perfil.feature, fatia 9: "Editar perfil" mostra o que é meu e o que falta.

type Resposta = { data: unknown; error: { code: string } | null };
const banco = (itens: Resposta, quests: Resposta) =>
  ({ from: () => ({ select: async () => itens }), rpc: async () => quests }) as unknown as Parameters<typeof itensDeQuemEntrou>[0];

describe("itensDeQuemEntrou", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));

  it("itensDeQuemEntrou_ComItens_DizOsGanhosAsQuestsEOsQueEuAindaNaoVi", async () => {
    // Act
    const itens = await itensDeQuemEntrou(banco({ data: [{ item: "fundo:locadora", visto_em: "2026-12-23T15:00:00Z" }, { item: "avatar:fita", visto_em: null }], error: null }, { data: 4, error: null }));

    // Assert
    expect(itens).toEqual({ ganhos: ["fundo:locadora", "avatar:fita"], quests: 4, novos: ["avatar:fita"] });
  });

  it.each([
    ["os itens", { data: null, error: { code: "57014" } }, { data: 4, error: null }],
    ["as quests", { data: [], error: null }, { data: null, error: { code: "57014" } }],
  ])("itensDeQuemEntrou_Sem%s_NaoMostraTudoTrancado", async (_caso, itens, quests) => {
    // Act
    const resultado = await itensDeQuemEntrou(banco(itens, quests));

    // Assert
    expect(resultado).toBeNull();
  });
});

// Fatia 10, os avisos.
describe("itensSemAviso", () => {
  const comOsAvisos = (resposta: Resposta) => {
    const is = vi.fn(async () => resposta);
    return { is, supabase: { from: () => ({ select: () => ({ is }) }) } as unknown as Parameters<typeof itensSemAviso>[0] };
  };

  it("itensSemAviso_OsDeAntesEOsNovos_SeparadosPeloGanhoQueOsTrouxe", async () => {
    // Arrange
    const { is, supabase } = comOsAvisos({ data: [{ item: "avatar:fita", pelo_evento: null }, { item: "moldura:pelicula", pelo_evento: 7 }], error: null });
    // Act
    const avisos = await itensSemAviso(supabase);
    // Assert
    expect(avisos).toEqual({ deAntes: ["avatar:fita"], novos: ["moldura:pelicula"] });
    expect(is).toHaveBeenCalledWith("avisado_em", null);
  });

  it("itensSemAviso_OBancoNaoRespondeu_SemAvisosEOInicioAbre", async () => {
    // Arrange
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Act + Assert
    expect(await itensSemAviso(comOsAvisos({ data: null, error: { code: "57014" } }).supabase)).toEqual({ deAntes: [], novos: [] });
  });
});
