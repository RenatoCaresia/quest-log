import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DiaDoHistorico, LinhaDoHistorico } from "@/lib/perfil/historico";
import { Historico } from "./Historico";

// O endereço muda com replaceState, e o Next avisa quem lê os parâmetros: aqui, um evento faz esse papel.
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const ouvir = (avisar: () => void) => {
    const original = window.history.replaceState.bind(window.history);
    window.history.replaceState = (...args) => {
      original(...args);
      avisar();
    };
    return () => {
      window.history.replaceState = original;
    };
  };
  return { useSearchParams: () => new URLSearchParams(useSyncExternalStore(ouvir, () => window.location.search)) };
});

afterEach(() => window.history.replaceState(null, "", "/"));

// docs/features/ql-13-perfil.feature, fatia 8: "O histórico completo" e "Os filtros".
const base = { dia: "2026-12-22", em: null };
const obra = (n: number, nota: number | null = null): LinhaDoHistorico => ({ ...base, chave: `obra:${n}`, tipo: "obra", obra: { id: `tmdb-${n}`, midia: "filme", capa: null }, nota, titulo: `Filme ${n}`, detalhe: "Assistiu ao filme" });
const nivel = (n: number): LinhaDoHistorico => ({ ...base, chave: `nivel:${n}`, tipo: "nivel", nivel: n, titulo: `Nível ${n}`, detalhe: "Subiu de nível · Aprendiz" });
const conquista: LinhaDoHistorico = { ...base, chave: "conquista:1", tipo: "conquista", raridade: "rara", titulo: "Três Portas", detalhe: "Conquista Rara" };
const hoje = (...linhas: LinhaDoHistorico[]): DiaDoHistorico[] => [{ dia: "2026-12-22", nome: "Hoje", linhas }];
const obras = (quantas: number) => Array.from({ length: quantas }, (_, i) => obra(i + 1));
const linhas = () => screen.queryAllByRole("listitem");
const filtro = (name: string) => screen.getByRole("button", { name });

describe("Historico", () => {
  it.each([24, 25])("historico_Com%iLinhas_24DeInicio", (quantas) => {
    // Act
    render(<Historico dias={hoje(...obras(quantas))} />);

    // Assert
    expect(linhas()).toHaveLength(24);
    expect(screen.queryAllByRole("button", { name: "Ver mais antigos" })).toHaveLength(quantas > 24 ? 1 : 0);
  });

  it("verMaisAntigos_ComUmaObraDepois_MostraELevaOFocoAteEla", async () => {
    // Arrange
    render(<Historico dias={hoje(...obras(25))} />);

    // Act
    await userEvent.click(filtro("Ver mais antigos"));

    // Assert
    expect(linhas()).toHaveLength(25);
    expect(screen.getByRole("link", { name: /^Filme 25 / })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Ver mais antigos" })).not.toBeInTheDocument();
  });

  it("verMaisAntigos_ComUmaLinhaSemLinkDepois_OFocoVaiParaALinha", async () => {
    // Arrange
    render(<Historico dias={hoje(...obras(24), nivel(2))} />);

    // Act
    await userEvent.click(filtro("Ver mais antigos"));

    // Assert
    expect(linhas()[24]).toHaveFocus();
  });

  it("filtros_Notas_IncluiANotaQueEstaNaConclusao", async () => {
    // Arrange
    render(<Historico dias={hoje(obra(1, 9), obra(2), nivel(2), conquista)} />);

    // Act
    await userEvent.click(filtro("Notas"));

    // Assert
    expect(filtro("Notas")).toHaveAttribute("aria-pressed", "true");
    expect(filtro("Tudo")).toHaveAttribute("aria-pressed", "false");
    expect(linhas()).toHaveLength(1);
    expect(screen.getByRole("link", { name: /^Filme 1 / })).toHaveAttribute("href", "/backlog/tmdb-1?ver=notas&de=historico");
  });

  it("filtros_TrocarDepoisDeVerMais_ComecaDe24", async () => {
    // Arrange
    render(<Historico dias={hoje(...obras(30))} />);
    await userEvent.click(filtro("Ver mais antigos"));

    // Act
    await userEvent.click(filtro("Obras"));

    // Assert
    expect(linhas()).toHaveLength(24);
  });

  it("filtros_SemNada_NadaAquiAinda", async () => {
    // Arrange
    render(<Historico dias={hoje(obra(1))} />);

    // Act
    await userEvent.click(filtro("Níveis"));

    // Assert
    expect(screen.getByText("Nada aqui ainda.")).toBeInTheDocument();
    expect(linhas()).toHaveLength(0);
  });

  it("filtros_SemNenhumaConquista_NaoHaOFiltroNemPeloEndereco", () => {
    // Arrange
    window.history.replaceState(null, "", "/perfil/historico?ver=conquistas");

    // Act
    render(<Historico dias={hoje(obra(1))} />);

    // Assert
    expect(within(screen.getByRole("group", { name: "Mostrar" })).getAllByRole("button").map((botao) => botao.textContent)).toEqual(["Tudo", "Obras", "Notas", "Níveis", "Metas e quests"]);
    expect(filtro("Tudo")).toHaveAttribute("aria-pressed", "true");
    expect(document.body).not.toHaveTextContent(/conquista/i);
  });

  it("filtros_ComUmaConquista_OFiltroMostraSoElas", async () => {
    // Arrange
    render(<Historico dias={hoje(obra(1), conquista)} />);

    // Act
    await userEvent.click(filtro("Conquistas"));

    // Assert
    expect(linhas()).toHaveLength(1);
    expect(linhas()[0]).toHaveTextContent("Três Portas Conquista Rara");
  });
});
