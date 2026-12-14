import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResumoNoInicio } from "./ResumoNoInicio";

// "No fim do Início, uma faixa de resumo leva ao Perfil" em docs/features/ql-08-inicio-e-perfil.feature.
const NUMEROS = [
  { numero: "42", legenda: "no backlog" },
  { numero: "12", legenda: "concluídos em 2026" },
  { numero: "1.830", legenda: "páginas lidas" },
  { numero: "64", legenda: "episódios vistos" },
];

describe("ResumoNoInicio", () => {
  it("resumoNoInicio_QuatroNumeros_AFaixaInteiraLevaAoPerfil", () => {
    // Act
    render(<ResumoNoInicio numeros={NUMEROS} />);

    // Assert
    const link = screen.getByRole("link", { name: "42 no backlog, 12 concluídos em 2026, 1.830 páginas lidas, 64 episódios vistos. Ver perfil" });
    expect(link).toHaveAttribute("href", "/perfil");
  });

  it("resumoNoInicio_QuatroNumeros_ONumeroEmCimaEALegendaEmbaixo", () => {
    // Act
    const { container } = render(<ResumoNoInicio numeros={NUMEROS} />);

    // Assert
    const lista = container.querySelector(".numeros-do-resumo") as HTMLElement;
    expect(within(lista).getAllByRole("listitem", { hidden: true }).map((item) => item.textContent)).toEqual([
      "42no backlog",
      "12concluídos em 2026",
      "1.830páginas lidas",
      "64episódios vistos",
    ]);
  });
});
