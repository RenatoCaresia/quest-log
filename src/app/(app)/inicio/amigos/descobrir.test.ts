import { describe, expect, it, vi } from "vitest";
import { filtrar } from "./descobrir";
import type { Pessoa } from "./tipos";

vi.mock("./acoes", () => ({ buscarPessoas: vi.fn() }));

const pessoa: Pessoa = { nome: "João Martins", usuario: "joaom", avatar: "livro", biografia: null, chave: "abc", fundo: "fita", moldura: "simples", titulo: null };

describe("Busca de amigos", () => {
  it.each([
    ["joao", 1], [" João ", 1], ["MARTINS", 1], ["@JOAOM", 1], ["@martins", 0], ["nome ausente", 0],
  ])("filtrar_PeloTermo%s_Devolve%i", (termo, quantidade) => {
    // Arrange
    const contatos = [pessoa];
    // Act
    const lista = filtrar(contatos, termo);
    // Assert
    expect(lista).toHaveLength(quantidade);
  });
});
