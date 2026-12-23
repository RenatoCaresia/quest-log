import { describe, expect, it } from "vitest";
import { fotoNaTela } from "./foto-de-outro";

describe("fotoNaTela", () => {
  it("fotoNaTela_ComFoto_EnderecoDoAppComAVersaoEOEnquadramento", () => {
    // Act
    const foto = fotoNaTela("chave-do-bruno", "fundo", { versao: "v2", x: 40, y: 30, zoom: 1.5 });
    // Assert
    expect(foto).toEqual({ caminho: "", x: 40, y: 30, zoom: 1.5, url: "/api/fotos/chave-do-bruno/fundo?v=v2" });
  });

  it.each([null, undefined])("fotoNaTela_SemFoto (%s)_Nada", (foto) => {
    // Act e Assert
    expect(fotoNaTela("chave-do-bruno", "avatar", foto)).toBeNull();
  });
});
