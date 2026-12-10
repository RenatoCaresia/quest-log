import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CONQUISTAS } from "@/domain/conquistas/conquistas";
import type { ConquistaNoPerfil } from "@/lib/conquistas/tela";
import { ConquistasNoPerfil } from "./ConquistasNoPerfil";

// Critério "Desbloqueadas e trancadas" de docs/features/ql-06-conquistas.feature.
const CONQUISTAS_DA_ANA: ConquistaNoPerfil[] = CONQUISTAS.map((conquista) =>
  conquista === "primeiro-passo"
    ? { conquista, data: "3 de dezembro", placar: null }
    : { conquista, data: null, placar: conquista === "cinefilo-1" ? { atual: 4, meta: 10 } : { atual: 0, meta: 1 } },
);

function cartao(nome: string) {
  return within(screen.getByRole("heading", { name: nome, level: 3 }).closest("li")!);
}

describe("ConquistasNoPerfil", () => {
  it("conquistasNoPerfil_DezConquistas_NaOrdemComQuantasJaDesbloqueou", () => {
    // Act
    render(<ConquistasNoPerfil conquistas={CONQUISTAS_DA_ANA} />);

    // Assert
    const lista = screen.getByRole("list");
    expect(within(lista).getAllByRole("heading", { level: 3 }).map((titulo) => titulo.textContent)).toEqual([
      "Primeiro Passo",
      "Maratonista",
      "Cinéfilo I",
      "Seriador I",
      "Leitor I",
      "Zerador I",
      "Multiverso",
      "Crítico",
      "Missão Cumprida",
      "Desapego",
    ]);
    expect(screen.getByRole("region", { name: "Conquistas" })).toHaveTextContent("1 de 10 desbloqueadas");
  });

  it("conquistasNoPerfil_Desbloqueada_ADataComODesbloqueadaParaOLeitorDeTela", () => {
    // Act
    render(<ConquistasNoPerfil conquistas={CONQUISTAS_DA_ANA} />);

    // Assert
    const primeiroPasso = cartao("Primeiro Passo");
    expect(primeiroPasso.getByText("Concluir o primeiro item")).toBeVisible();
    expect(primeiroPasso.getByText("3 de dezembro").closest("p")).toHaveTextContent("Desbloqueada em 3 de dezembro");
  });

  it("conquistasNoPerfil_Trancada_ARegraEOPlacar", () => {
    // Act
    render(<ConquistasNoPerfil conquistas={CONQUISTAS_DA_ANA} />);

    // Assert: os olhos veem "4 / 10"; o leitor de tela ouve "Trancada, 4 de 10"
    const cinefilo = cartao("Cinéfilo I");
    expect(cinefilo.getByText("Concluir 10 filmes")).toBeVisible();
    expect(cinefilo.getByText("4 / 10")).toHaveAttribute("aria-hidden", "true");
    expect(cinefilo.getByText("Trancada, 4 de 10")).toHaveClass("sr-only");
  });

  it("conquistasNoPerfil_MissaoCumprida_TrancadaComARegraDasSideQuests", () => {
    // Act
    render(<ConquistasNoPerfil conquistas={CONQUISTAS_DA_ANA} />);

    // Assert
    const missao = cartao("Missão Cumprida");
    expect(missao.getByText("Completar a primeira side quest")).toBeVisible();
    expect(missao.getByText("Trancada, 0 de 1")).toBeInTheDocument();
  });
});
