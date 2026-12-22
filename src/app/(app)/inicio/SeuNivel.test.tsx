import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SeuNivel } from "./SeuNivel";

// "O Início mostra o meu nível e a barra até o próximo" em docs/features/ql-08-inicio-e-perfil.feature.
describe("SeuNivel", () => {
  it("seuNivel_71500Xp_OTituloOTotalEQuantoFaltaComOCartaoLevandoAoPerfil", () => {
    // Act
    const { container } = render(<SeuNivel xp={71_500} />);

    // Assert
    const link = screen.getByRole("link", { name: "Perfil: nível 12, Veterano, 71.500 XP no total. Faltam 6.500 XP para o nível 13" });
    expect(link).toHaveAttribute("href", "/perfil");
    expect(screen.getByRole("region", { name: "Seu nível" })).toHaveTextContent("12Veterano71.500 XP no totalFaltam 6.500 XP para o nível 13");
    expect(container.querySelector(".barra-do-nivel > span")).toHaveStyle({ width: "45%" });
    expect(container.querySelector(".numeros-no-nivel")).toBeNull();
  });

  it.each([
    [6_599, "Faltam 3.401 XP"],
    [6_600, "Faltam 3.400 XP"],
    [9_999, "Falta 1 XP"],
  ])("seuNivel_%iXp_%sParaONivel5", (xp, falta) => {
    // Act
    render(<SeuNivel xp={xp} />);

    // Assert
    expect(screen.getByRole("region", { name: "Seu nível" })).toHaveTextContent(`${falta} para o nível 5`);
  });
});
