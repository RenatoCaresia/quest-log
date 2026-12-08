import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { NotaDoPublicoNaFicha } from "@/lib/backlog/nota-do-publico";
import type { Midia } from "@/lib/busca/resultado";
import { LinhaDaNotaDoPublico } from "./NotaDoPublico";

// O componente que busca a nota usa o cache do Next, que só existe no servidor; aqui, só a linha.
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

describe("LinhaDaNotaDoPublico", () => {
  it.each<[NotaDoPublicoNaFicha | "buscando", Midia, string]>([
    [4.1, "filme", "Nota do público: 4,1 no TMDB"],
    [3.6, "serie", "Nota do público: 3,6 no TMDB"],
    [4.6, "jogo", "Nota do público: 4,6 no IGDB"],
    [4.3, "livro", "Nota do público: 4,3 na Open Library"],
    [null, "filme", "Nota do público: sem nota"],
    ["indisponivel", "filme", "Nota do público: indisponível agora"],
    ["buscando", "filme", "Nota do público: buscando…"],
  ])("LinhaDaNotaDoPublico_%s_%s_OLeitorOuveOQueSeVe", (nota, midia, texto) => {
    // Arrange, Act
    const { container } = render(<LinhaDaNotaDoPublico nota={nota} midia={midia} />);

    // Assert: a estrela é desenho, então o texto é o mesmo para quem vê e para quem ouve.
    expect(container.textContent).toBe(texto);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden") ?? "true").toBe("true");
  });

  it("LinhaDaNotaDoPublico_ComNota_AEstrelaAparece", () => {
    // Arrange, Act
    const { container } = render(<LinhaDaNotaDoPublico nota={4.1} midia="filme" />);

    // Assert
    expect(container.querySelector(".nota-do-publico-estrela")).not.toBeNull();
  });

  it.each<NotaDoPublicoNaFicha | "buscando">([null, "indisponivel", "buscando"])("LinhaDaNotaDoPublico_%s_SemEstrela", (nota) => {
    // Arrange, Act
    const { container } = render(<LinhaDaNotaDoPublico nota={nota} midia="filme" />);

    // Assert: sem número, a estrela sozinha diria uma nota que não há.
    expect(container.querySelector(".nota-do-publico-estrela")).toBeNull();
  });
});
