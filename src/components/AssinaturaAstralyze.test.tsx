import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { AssinaturaAstralyze } from "./AssinaturaAstralyze";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- no jsdom, a imagem do Next vira uma <img> comum
  default: ({ src, alt, ...resto }: ComponentProps<"img">) => <img src={String(src)} alt={alt} {...resto} />,
}));

// A assinatura da empresa por trás do Quest Log (logo da Astralyze de 04/12/2026).
describe("AssinaturaAstralyze", () => {
  it("assinaturaAstralyze_Sempre_DizUmProjetoAstralyze", () => {
    // Act
    const { container } = render(<AssinaturaAstralyze />);

    // Assert
    expect(container.textContent).toBe("Um projeto Astralyze");
  });

  it("assinaturaAstralyze_Sempre_SeloDecorativoParaOLeitorDeTela", () => {
    // Act
    render(<AssinaturaAstralyze />);

    // Assert: o nome já está no texto; o selo não é anunciado de novo
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("presentation")).toHaveAttribute("src", "/astralyze.png");
  });
});
