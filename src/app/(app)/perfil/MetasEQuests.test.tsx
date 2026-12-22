import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MetasEQuestsNaTela } from "@/lib/perfil/metas-e-quests";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import type { CartaoDaMeta } from "@/lib/quests/tela-das-metas";
import { MetasEQuests } from "./MetasEQuests";

// docs/features/ql-13-perfil.feature, fatia 6.

const META: CartaoDaMeta = {
  id: "meta",
  midia: "filme",
  titulo: "Assistir 24 filmes",
  estado: "ativa",
  selo: "Ativa",
  placar: "18 / 24",
  fracao: 0.75,
  prazo: "Faltam 9 dias",
  ate: "até 31 de dezembro",
  recompensa: "+6.000 XP",
  paginas: null,
  andamentoFalado: "ativa, 18 de 24, faltam 9 dias, até 31 de dezembro, recompensa de 6.000 XP",
};
const QUEST: CartaoDaQuest = {
  id: "quest",
  midia: null,
  titulo: "Concluir 3 itens em 30 dias",
  estado: "ativa",
  selo: "Ativa",
  placar: "1 / 3",
  fracao: 1 / 3,
  prazo: "Termina hoje",
  ate: "às 23:59",
  recompensa: "Recompensa a calcular",
  andamentoFalado: "ativa, 1 de 3, termina hoje, às 23:59, recompensa a calcular",
};
const FEITA = { id: "feita", titulo: "Concluir 2 filmes em 7 dias", dia: "13 de dezembro", xp: "+500 XP" };
const NADA: MetasEQuestsNaTela = { anos: [], ativas: [], completadas: [] };

const titulos = () => screen.queryAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent);
const linhaDe = (titulo: string) => screen.getByText(titulo, { selector: "strong" }).closest("li")!;

describe("MetasEQuests", () => {
  it("MetasEQuests_ComAsTresPartes_MostraCadaUmaEOGerenciar", () => {
    // Act
    render(<MetasEQuests naTela={{ anos: [{ titulo: "Metas de 2026", metas: [META] }], ativas: [QUEST], completadas: [FEITA] }} />);

    // Assert
    expect(titulos()).toEqual(["Metas de 2026", "Side quests ativas", "Já completadas"]);
    expect(screen.getByRole("link", { name: "Gerenciar as metas e as quests" })).toHaveAttribute("href", "/quests");
    expect(within(screen.getByRole("heading", { name: "Já completadas" }).parentElement!).getByRole("listitem")).toHaveTextContent("Concluir 2 filmes em 7 dias 13 de dezembro+500 XP");
  });

  it("MetasEQuests_MetaAtiva_VePlacarPorcentagemPrazoERecompensa", () => {
    // Act
    render(<MetasEQuests naTela={{ ...NADA, anos: [{ titulo: "Metas de 2026", metas: [META] }] }} />);

    // Assert
    const linha = linhaDe("Assistir 24 filmes");
    expect(linha).toHaveTextContent("18 / 24");
    expect(linha).toHaveTextContent("75% · Faltam 9 dias, até 31 de dezembro");
    expect(linha).toHaveTextContent("+6.000 XP");
    // O leitor de tela ouve a frase da tela de Quests, e o desenho fica fora dela.
    expect(within(linha).getByText("Assistir 24 filmes, ativa, 18 de 24, faltam 9 dias, até 31 de dezembro, recompensa de 6.000 XP")).toHaveClass("sr-only");
  });

  it("MetasEQuests_UmTerco_ArredondaParaBaixo", () => {
    // Act
    render(<MetasEQuests naTela={{ ...NADA, ativas: [QUEST] }} />);

    // Assert
    expect(linhaDe("Concluir 3 itens em 30 dias")).toHaveTextContent("33% · Termina hoje, às 23:59");
  });

  it("MetasEQuests_MetaDeLivrosBatida_ODiaEAsPaginasSemPorcentagem", () => {
    // Arrange
    const batida: CartaoDaMeta = { ...META, midia: "livro", titulo: "Ler 2 livros", estado: "completada", placar: "2 / 2", fracao: 1, prazo: "Completada em 5 de dezembro", ate: null, recompensa: "+1.500 XP recebidos", paginas: "830 páginas lidas" };

    // Act
    render(<MetasEQuests naTela={{ ...NADA, anos: [{ titulo: "Metas de 2026", metas: [batida] }] }} />);

    // Assert
    expect(linhaDe("Ler 2 livros")).toHaveTextContent("Completada em 5 de dezembro+1.500 XP recebidos830 páginas lidas");
    expect(linhaDe("Ler 2 livros")).not.toHaveTextContent("%");
  });

  it.each<[string, MetasEQuestsNaTela, string[]]>([
    ["só metas", { ...NADA, anos: [{ titulo: "Metas de 2026", metas: [META] }] }, ["Metas de 2026"]],
    ["só ativas", { ...NADA, ativas: [QUEST] }, ["Side quests ativas"]],
    ["só completadas", { ...NADA, completadas: [FEITA] }, ["Já completadas"]],
  ])("MetasEQuests_%s_SemTituloVazio", (_, naTela, esperados) => {
    // Act
    render(<MetasEQuests naTela={naTela} />);

    // Assert
    expect(titulos()).toEqual(esperados);
  });

  it("MetasEQuests_SemNada_ConvidaACriar", () => {
    // Act
    render(<MetasEQuests naTela={null} />);

    // Assert
    expect(screen.getByRole("region", { name: "Metas e quests" })).toHaveTextContent("Uma meta para o ano ou uma quest de poucos dias: as duas valem XP quando você completa.");
    expect(screen.getByRole("link", { name: "Criar a primeira" })).toHaveAttribute("href", "/quests");
    expect(screen.queryByRole("link", { name: /Gerenciar/ })).not.toBeInTheDocument();
  });
});
