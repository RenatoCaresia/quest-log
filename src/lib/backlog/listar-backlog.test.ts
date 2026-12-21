import { describe, expect, it, vi } from "vitest";
import { listarBacklog } from "./servidor";

type Cliente = Parameters<typeof listarBacklog>[0];

/** A primeira consulta sem intervalo devolve só a primeira página, como a API. */
function banco(quantidade: number, falhaNaSegunda = false) {
  const linhas = Array.from({ length: quantidade }, (_, i) => ({ id_na_fonte: "filme-" + i, midia: "filme" }));
  const consulta = {
    data: linhas.slice(0, 1000),
    order: vi.fn().mockReturnThis(),
    range: vi.fn((inicio: number, fim: number) => {
      if (falhaNaSegunda && inicio > 0) return { error: { code: "erro" } };
      return { data: linhas.slice(inicio, fim + 1), count: quantidade, error: null };
    }),
  };
  const cliente = { from: () => ({ select: () => consulta }) } as unknown as Cliente;
  return { cliente, consulta };
}

describe("listarBacklog", () => {
  it.each([0, 1, 499, 500, 501, 999, 1000, 1001, 2000])("listarBacklog_Com_%i_LeAteOUltimoSemRepetir", async (quantidade) => {
    // Arrange
    const { cliente, consulta } = banco(quantidade);

    // Act
    const itens = await listarBacklog(cliente);

    // Assert
    expect(itens?.map((item) => item.id)).toEqual(Array.from({ length: quantidade }, (_, i) => "filme-" + i));
    expect(consulta.order).toHaveBeenCalledWith("id_na_fonte", { ascending: true });
    expect(consulta.range).toHaveBeenCalledTimes(Math.max(1, Math.ceil(quantidade / 500)));
  });

  it("listarBacklog_FalhaDepoisDaPrimeiraPagina_NaoEntregaUmaEstanteIncompleta", async () => {
    // Arrange
    const { cliente } = banco(1001, true);
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});

    // Act
    try {
      const itens = await listarBacklog(cliente);

      // Assert
      expect(itens).toBeNull();
    } finally {
      erro.mockRestore();
    }
  });
});
