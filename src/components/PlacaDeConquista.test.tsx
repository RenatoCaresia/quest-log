import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlacaDeConquista } from "./PlacaDeConquista";

// A placa das conquistas (QL-06), no formato A do wireframe do Perfil.
describe("PlacaDeConquista", () => {
  it("placaDeConquista_Qualquer_SoDesenhoParaOLeitorDeTela", () => {
    // Act
    const { container } = render(<PlacaDeConquista conquista="primeiro-passo" desbloqueada />);

    // Assert: o nome e a situação estão no texto ao lado
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });

  it.each<[string, boolean, boolean, string | null]>([
    ["DesbloqueadaGrande", true, false, "I"],
    ["Trancada", false, false, null],
    ["DesbloqueadaPequena", true, true, null],
  ])("placaDeConquista_Cinefilo%s_ONivelNoCanto", (_caso, desbloqueada, pequena, nivel) => {
    // Act
    const { container } = render(<PlacaDeConquista conquista="cinefilo-1" desbloqueada={desbloqueada} pequena={pequena} />);

    // Assert
    expect(container.querySelector(".placa-nivel")?.textContent ?? null).toBe(nivel);
  });

  it.each<[string, boolean, string | null]>([
    ["Desbloqueada", true, "true"],
    ["Trancada", false, null],
  ])("placaDeConquista_Leitor%s_ACorDaMidiaSoQuandoDesbloqueada", (_caso, desbloqueada, marca) => {
    // Act
    const { container } = render(<PlacaDeConquista conquista="leitor-1" desbloqueada={desbloqueada} />);

    // Assert
    expect(container.firstChild).toHaveAttribute("data-cor", "livro");
    expect((container.firstChild as HTMLElement).getAttribute("data-desbloqueada")).toBe(marca);
  });

  it("placaDeConquista_Multiverso_UmQuadradoPorMidia", () => {
    // Act
    const { container } = render(<PlacaDeConquista conquista="multiverso" desbloqueada />);

    // Assert
    expect(container.firstChild).toHaveAttribute("data-cor", "multiverso");
    expect(container.querySelectorAll("path")).toHaveLength(4);
  });
});
