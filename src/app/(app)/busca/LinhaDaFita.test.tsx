import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { LinhaDaFita } from "./LinhaDaFita";

function resultado(extra: Partial<ResultadoDaBusca>): ResultadoDaBusca {
  return { id: "id", midia: "livro", titulo: "Dom Casmurro", tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null, ...extra };
}

// Critérios em docs/features/ql-02-busca.feature: "A autoria antes do ano separa o livro da
// adaptação" (decidido em 09/12/2026, na QL-11). Uma linha por exemplo do Esquema.
describe("LinhaDaFita, a etiqueta", () => {
  it.each<[string, Partial<ResultadoDaBusca>, string | null]>([
    ["LivroComAutor_AutorEAno", { midia: "livro", autoria: "Machado de Assis", ano: 1899 }, "Machado de Assis · 1899"],
    ["FilmeSemAutoria_SoOAno", { midia: "filme", ano: 2003 }, "2003"],
    ["JogoComEstudio_EstudioEAno", { midia: "jogo", titulo: "The Witcher 3", autoria: "CD Projekt Red", ano: 2015 }, "CD Projekt Red · 2015"],
    ["LivroSemAutor_SoOAno", { midia: "livro", ano: 1950 }, "1950"],
    ["SemAutoriaNemAno_SemEtiqueta", { midia: "serie" }, null],
  ])("linhaDaFita_%s", (_cenario, extra, esperado) => {
    // Arrange
    const fita = resultado(extra);

    // Act
    render(
      <ul>
        <LinhaDaFita resultado={fita} status={null} aoAdicionar={() => {}} aoEscolherStatus={() => {}} posicao={0} />
      </ul>,
    );

    // Assert
    const etiqueta = screen.getByRole("listitem").querySelector(".linha-da-fita-etiqueta");
    expect(etiqueta?.textContent ?? null).toBe(esperado);
  });
});
