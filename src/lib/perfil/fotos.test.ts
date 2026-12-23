import { beforeEach, describe, expect, it, vi } from "vitest";
import { escolhaDasFotos, gravarQuemVeAsFotos } from "./fotos";

type Cliente = Parameters<typeof escolhaDasFotos>[0];
const cliente = (resposta: { data: unknown; error: { code: string } | null }) => {
  const rpc = vi.fn(async () => resposta);
  return { rpc, supabase: { rpc } as unknown as Cliente };
};

describe("fotos", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([
    ["a escolha", { data: "todos", error: null }, { quem: "todos" }],
    ["sem escolha", { data: null, error: null }, { quem: null }],
    ["um valor que não existe", { data: false, error: null }, null],
    ["o banco falhou", { data: null, error: { code: "57014" } }, null],
  ])("escolhaDasFotos_%s", async (_caso, resposta, esperado) => {
    // Act
    const escolha = await escolhaDasFotos(cliente(resposta).supabase);
    // Assert
    expect(escolha).toEqual(esperado);
  });

  it.each([
    ["gravou", { data: true, error: null }, true],
    ["o banco recusou", { data: false, error: null }, false],
    ["o banco falhou", { data: null, error: { code: "57014" } }, false],
  ])("gravarQuemVeAsFotos_%s", async (_caso, resposta, esperado) => {
    // Arrange
    const { rpc, supabase } = cliente(resposta);
    // Act
    const gravou = await gravarQuemVeAsFotos(supabase, "eu");
    // Assert
    expect(gravou).toBe(esperado);
    expect(rpc).toHaveBeenCalledWith("inicio_social", { pedido: { tipo: "quem_ve_fotos", quem: "eu" } });
  });
});
