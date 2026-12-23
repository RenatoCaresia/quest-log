import { beforeEach, describe, expect, it, vi } from "vitest";
import { itensDeQuemEntrou } from "./itens";

// docs/features/ql-13-perfil.feature, fatia 9: "Editar perfil" mostra o que é meu e o que falta.

type Resposta = { data: unknown; error: { code: string } | null };
const banco = (itens: Resposta, quests: Resposta) =>
  ({ from: () => ({ select: async () => itens }), rpc: async () => quests }) as unknown as Parameters<typeof itensDeQuemEntrou>[0];

describe("itensDeQuemEntrou", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));

  it("itensDeQuemEntrou_ComItens_DizOsGanhosEAsQuests", async () => {
    // Act
    const itens = await itensDeQuemEntrou(banco({ data: [{ item: "fundo:locadora" }], error: null }, { data: 4, error: null }));

    // Assert
    expect(itens).toEqual({ ganhos: ["fundo:locadora"], quests: 4 });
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
