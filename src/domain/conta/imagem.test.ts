import { describe, expect, it } from "vitest";
import { conferirArquivo } from "./imagem";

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
