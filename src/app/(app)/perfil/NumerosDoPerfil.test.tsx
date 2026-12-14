import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { NumerosDeQuemEntrou } from "@/lib/perfil/servidor";
import { NumerosDoPerfil } from "./NumerosDoPerfil";

// Os números do Perfil, como no Gherkin: docs/features/ql-08-inicio-e-perfil.feature.
const NUMEROS: NumerosDeQuemEntrou = {
  ano: 2026,
  midias: {
    filme: { noBacklog: 20, concluidos: 15, concluidosNoAno: 6, media: 3.8 },
    serie: { noBacklog: 8, concluidos: 3, concluidosNoAno: 1, media: null },
    jogo: { noBacklog: 6, concluidos: 2, concluidosNoAno: 2, media: 5 },
    livro: { noBacklog: 8, concluidos: 4, concluidosNoAno: 3, media: 3.8 },
  },
  status: { quero: 8, em_andamento: 7, pausado: 1, abandonado: 2, concluido: 24 },
  progresso: { noAno: { paginas: 1830, episodios: 64 }, desdeSempre: { paginas: 2400, episodios: 120 } },
};

function regiao() {
  return within(screen.getByRole("region", { name: "Seus números" }));
}

describe("NumerosDoPerfil", () => {
  it("numerosDoPerfil_Filmes_OLeitorDeTelaOuveAFraseEVeOsPedacos", () => {
    // Act
    render(<NumerosDoPerfil numeros={NUMEROS} />);

    // Assert
    const filmes = regiao().getByText("Filmes: 20 no backlog, 15 concluídos, 6 em 2026, nota 3,8").closest("li")!;
    expect(filmes).toHaveTextContent("Filmes20no backlog15 concluídos · 6 em 2026nota 3,8");
  });

  it("numerosDoPerfil_SerieSemNota_MostraSemNota", () => {
    // Act
    render(<NumerosDoPerfil numeros={NUMEROS} />);

    // Assert
    const series = regiao().getByText("Séries: 8 no backlog, 3 concluídos, 1 em 2026, sem nota").closest("li")!;
    expect(series).toHaveTextContent(/sem nota$/);
    expect(series.querySelector("svg")).toBeNull();
  });

  it("numerosDoPerfil_Status_CadaUmComONumero", () => {
    // Act
    render(<NumerosDoPerfil numeros={NUMEROS} />);

    // Assert
    const status = regiao().getByRole("heading", { name: "Por status" }).nextElementSibling as HTMLElement;
    expect(within(status).getAllByRole("listitem").map((linha) => linha.textContent)).toEqual([
      "8 Quero",
      "7 Em andamento",
      "1 Pausado",
      "2 Abandonado",
      "24 Concluído",
    ]);
  });

  it("numerosDoPerfil_PaginasEEpisodios_DesdeSempreComOAno", () => {
    // Act
    render(<NumerosDoPerfil numeros={NUMEROS} />);

    // Assert
    expect(regiao().getByText("páginas lidas").closest("li")).toHaveTextContent("2.400páginas lidas1.830 em 2026");
    expect(regiao().getByText("episódios vistos").closest("li")).toHaveTextContent("120episódios vistos64 em 2026");
  });
});
