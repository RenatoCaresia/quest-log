import { render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { AssinaturaNaEntrada } from "./AssinaturaNaEntrada";

const navegacao = vi.hoisted(() => ({ caminho: "/entrar" }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.caminho }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- no jsdom, a imagem do Next vira uma <img> comum
  default: ({ src, alt, ...resto }: ComponentProps<"img">) => <img src={String(src)} alt={alt} {...resto} />,
}));

// "Um projeto Astralyze" só na página de entrar (05/12/2026).
describe("AssinaturaNaEntrada", () => {
  it.each([
    ["/entrar", "Um projeto Astralyze"],
    ["/criar-conta", ""],
    ["/esqueci-a-senha", ""],
    ["/senha-nova", ""],
  ])("assinaturaNaEntrada_Em%s_Mostra%o", (caminho, texto) => {
    // Arrange
    navegacao.caminho = caminho;

    // Act
    const { container } = render(<AssinaturaNaEntrada />);

    // Assert
    expect(container.textContent).toBe(texto);
  });
});
