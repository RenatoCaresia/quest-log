import { describe, expect, it } from "vitest";
import { conferirArquivo, moverImagem, mudarZoom } from "./imagem";

// Regras em docs/features/ql-13-perfil.feature, fatia 3: "posso usar uma imagem minha no avatar e no fundo".

const MB = 1024 * 1024;

describe("conferirArquivo", () => {
  it.each([
    ["um JPG de 5 MB exatos", "image/jpeg", 5 * MB, null],
    ["um PNG de 5 MB exatos", "image/png", 5 * MB, null],
    ["um WebP de 5 MB exatos", "image/webp", 5 * MB, null],
    ["um JPG pequeno", "image/jpeg", 1, null],
    ["um JPG com um byte a mais que 5 MB", "image/jpeg", 5 * MB + 1, "grande"],
    ["um PDF", "application/pdf", 1 * MB, "tipo"],
    ["um GIF", "image/gif", 1 * MB, "tipo"],
    ["um arquivo sem tipo", "", 1 * MB, "tipo"],
    ["um PDF grande: o tipo vem antes", "application/pdf", 6 * MB, "tipo"],
  ])("conferirArquivo_%s", (_caso, tipo, tamanho, esperado) => {
    // Act
    const problema = conferirArquivo({ tipo, tamanho });

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("moverImagem", () => {
  it.each([
    ["para a direita e para baixo", 50, 50, 10, -5, 60, 45],
    ["até a borda da direita", 95, 50, 5, 0, 100, 50],
    ["além da borda da direita, para nela", 95, 50, 6, 0, 100, 50],
    ["além da borda de cima, para nela", 50, 2, 0, -3, 50, 0],
    ["até a borda da esquerda", 1, 50, -1, 0, 0, 50],
    ["além da borda da esquerda, para nela", 1, 50, -2, 0, 0, 50],
    ["além da borda de baixo, para nela", 50, 99, 0, 2, 50, 100],
  ])("moverImagem_%s", (_caso, x, y, dx, dy, xEsperado, yEsperado) => {
    // Arrange
    const enquadramento = { x, y, zoom: 1.5 };

    // Act
    const movido = moverImagem(enquadramento, dx, dy);

    // Assert
    expect(movido).toEqual({ x: xEsperado, y: yEsperado, zoom: 1.5 });
  });
});

describe("mudarZoom", () => {
  it.each([
    ["o meio", 2, 2],
    ["o menor, a imagem inteira", 1, 1],
    ["abaixo do menor, fica no menor", 0.95, 1],
    ["o maior", 3, 3],
    ["acima do maior, fica no maior", 3.05, 3],
  ])("mudarZoom_%s", (_caso, zoom, esperado) => {
    // Arrange
    const enquadramento = { x: 30, y: 70, zoom: 1.5 };

    // Act
    const mudado = mudarZoom(enquadramento, zoom);

    // Assert
    expect(mudado).toEqual({ x: 30, y: 70, zoom: esperado });
  });
});
