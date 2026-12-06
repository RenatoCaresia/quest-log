import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Coracao } from "./Coracao";

vi.mock("@/lib/backlog/acoes", () => ({ marcarFavoritoDoItem: vi.fn() }));

// Critérios em docs/features/ql-04-backlog.feature ("Favoritar e desfavoritar pelo card").
describe("Coracao", () => {
  it("coracao_NaoFavorito_ApagadoComONomeDoItem", () => {
    // Act
    render(<Coracao idNaFonte="igdb-1" titulo="Hades" favorito={false} marcar={vi.fn()} />);

    // Assert
    expect(screen.getByRole("button", { name: "Favorito: Hades" })).toHaveAttribute("aria-pressed", "false");
  });

  it("coracao_Favorito_Aceso", () => {
    // Act
    render(<Coracao idNaFonte="igdb-1" titulo="Hades" favorito marcar={vi.fn()} />);

    // Assert
    expect(screen.getByRole("button", { name: "Favorito: Hades" })).toHaveAttribute("aria-pressed", "true");
  });

  it("coracao_TocaNoApagado_PedeParaFavoritar", async () => {
    // Arrange
    const marcar = vi.fn().mockResolvedValue({});
    render(<Coracao idNaFonte="igdb-1" titulo="Hades" favorito={false} marcar={marcar} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Favorito: Hades" }));

    // Assert
    expect(marcar).toHaveBeenCalledWith("igdb-1", true);
  });

  it("coracao_TocaNoAceso_PedeParaDesfavoritar", async () => {
    // Arrange
    const marcar = vi.fn().mockResolvedValue({});
    render(<Coracao idNaFonte="igdb-1" titulo="Hades" favorito marcar={marcar} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Favorito: Hades" }));

    // Assert
    expect(marcar).toHaveBeenCalledWith("igdb-1", false);
  });

  it("coracao_ServidorNaoGravou_VoltaEAvisa", async () => {
    // Arrange
    const marcar = vi.fn().mockResolvedValue({ erro: "Não deu para mudar o favorito agora. Tente de novo." });
    render(<Coracao idNaFonte="igdb-1" titulo="Hades" favorito={false} marcar={marcar} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Favorito: Hades" }));

    // Assert
    expect(await screen.findByText("Não deu para mudar o favorito agora. Tente de novo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Favorito: Hades" })).toHaveAttribute("aria-pressed", "false");
  });
});
