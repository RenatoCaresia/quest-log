import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NivelNoInicio } from "./NivelNoInicio";

// Critério "O nível no Início" em docs/features/ql-08-inicio-e-perfil.feature.
describe("NivelNoInicio", () => {
  it("nivelNoInicio_Com71500Xp_Nivel12VeteranoE5500De12000", () => {
    // Act
    render(<NivelNoInicio xp={71_500} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Nível 12 · Veterano" })).toBeInTheDocument();
    expect(screen.getByText("71.500 XP")).toBeInTheDocument();
    expect(screen.getByText("5.500 / 12.000 XP até o nível 13")).toBeInTheDocument();
    const barra = screen.getByRole("progressbar", { name: "XP até o nível 13" });
    expect(barra).toHaveAttribute("aria-valuenow", "5500");
    expect(barra).toHaveAttribute("aria-valuemax", "12000");
    expect(barra).toHaveAttribute("aria-valuetext", "5.500 / 12.000 XP até o nível 13");
  });

  it("nivelNoInicio_SemXp_Nivel1Aprendiz", () => {
    // Act
    render(<NivelNoInicio xp={0} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Nível 1 · Aprendiz" })).toBeInTheDocument();
    expect(screen.getByText("0 / 1.000 XP até o nível 2")).toBeInTheDocument();
  });
});
