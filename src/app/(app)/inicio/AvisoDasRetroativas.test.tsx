import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { avisoDasRetroativas } from "@/lib/conquistas/tela";
import { AvisoDasRetroativas } from "./AvisoDasRetroativas";

vi.mock("@/lib/conquistas/acoes", () => ({ verAsRetroativas: vi.fn() }));

// Critérios das retroativas em docs/features/ql-06-conquistas.feature.
const DUAS = avisoDasRetroativas(["primeiro-passo", "cinefilo-1"])!;

describe("AvisoDasRetroativas", () => {
  it("avisoDasRetroativas_Duas_OTituloOXpEOVerNoPerfil", () => {
    // Act
    render(<AvisoDasRetroativas aviso={DUAS} ver={vi.fn().mockResolvedValue(undefined)} />);

    // Assert
    expect(screen.getByText("Você já tinha 2 conquistas")).toBeVisible();
    expect(screen.getByText("+1.000 XP")).toBeVisible();
    expect(screen.getByRole("link", { name: "Ver no Perfil" })).toHaveAttribute("href", "/perfil");
  });

  it("avisoDasRetroativas_Duas_OLeitorDeTelaOuveOsNomesNoLugarDasPlacas", () => {
    // Act
    const { container } = render(<AvisoDasRetroativas aviso={DUAS} ver={vi.fn().mockResolvedValue(undefined)} />);

    // Assert
    expect(screen.getByText("Você já tinha 2 conquistas").closest("p")).toHaveTextContent(
      "Você já tinha 2 conquistas, +1.000 XP: Primeiro Passo e Cinéfilo I",
    );
    const placas = container.querySelector(".aviso-das-retroativas-placas");
    expect(placas).toHaveAttribute("aria-hidden", "true");
    expect(placas?.querySelectorAll(".placa")).toHaveLength(2);
  });

  it("avisoDasRetroativas_AoAparecer_ContaComoVisto", () => {
    // Arrange
    const ver = vi.fn().mockResolvedValue(undefined);

    // Act
    render(<AvisoDasRetroativas aviso={DUAS} ver={ver} />);

    // Assert
    expect(ver).toHaveBeenCalledOnce();
  });

  it("avisoDasRetroativas_MarcarFalhou_OAvisoContinua", async () => {
    // Arrange
    const ver = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    // Act
    render(<AvisoDasRetroativas aviso={DUAS} ver={ver} />);

    // Assert: aparece de novo na próxima visita, e a tela não quebra
    await vi.waitFor(() => expect(ver).toHaveBeenCalled());
    expect(screen.getByText("Você já tinha 2 conquistas")).toBeVisible();
  });
});
