import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { QuestNoInicio } from "@/lib/inicio/quests-e-resumo";
import { QuestsNoInicio } from "./QuestsNoInicio";

// "O Início mostra as quests e as metas ativas" em docs/features/ql-08-inicio-e-perfil.feature.
const JOGOS: QuestNoInicio = {
  id: "jogos",
  titulo: "Concluir 3 jogos em 30 dias",
  midia: "jogo",
  placar: "1 / 3",
  fracao: 1 / 3,
  prazo: "Faltam 29 dias",
  ate: "até 8 de janeiro de 2027",
  recompensa: "+3.000 XP",
  andamentoFalado: "ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP",
};
const LIVROS: QuestNoInicio = {
  id: "livros",
  titulo: "Ler 24 livros",
  midia: "livro",
  placar: "5 / 24",
  fracao: 5 / 24,
  prazo: "Faltam 21 dias",
  ate: "até 31 de dezembro",
  recompensa: "+18.000 XP",
  andamentoFalado: "ativa, 5 de 24, faltam 21 dias, até 31 de dezembro, recompensa de 18.000 XP",
};

describe("QuestsNoInicio", () => {
  it("questsNoInicio_UmaQuest_OLeitorDeTelaOuveOMesmoQueNaTelaDeQuests", () => {
    // Act
    render(<QuestsNoInicio quests={[JOGOS]} />);

    // Assert
    const link = screen.getByRole("link", { name: "Concluir 3 jogos em 30 dias, ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP" });
    expect(link).toHaveAttribute("href", "/quests");
  });

  it("questsNoInicio_QuestEMeta_CadaUmaComABarraOPlacarOPrazoEARecompensa", () => {
    // Act
    render(<QuestsNoInicio quests={[JOGOS, LIVROS]} />);

    // Assert
    const cartoes = within(screen.getByRole("region", { name: "Quests" })).getAllByRole("listitem");
    expect(cartoes).toHaveLength(2);
    expect(cartoes[1]).toHaveTextContent("Ler 24 livros5 / 24Faltam 21 dias+18.000 XPaté 31 de dezembro");
    expect(cartoes[1].querySelector(".barra-do-inicio > span")).toHaveStyle({ width: "21%" });
  });

  it("questsNoInicio_ComQuests_VerTodasAbreAsQuests", () => {
    // Act
    render(<QuestsNoInicio quests={[JOGOS]} />);

    // Assert
    expect(screen.getByRole("link", { name: "Ver todas" })).toHaveAttribute("href", "/quests");
  });

  it("questsNoInicio_Nenhuma_ConvidaACriarUmaQuest", () => {
    // Act
    render(<QuestsNoInicio quests={[]} />);

    // Assert
    const regiao = within(screen.getByRole("region", { name: "Quests" }));
    expect(regiao.getByText("Nenhuma quest ativa")).toBeInTheDocument();
    expect(regiao.getByRole("link", { name: "Criar uma quest" })).toHaveAttribute("href", "/quests");
    expect(regiao.queryByRole("list")).toBeNull();
    expect(regiao.queryByRole("link", { name: "Ver todas" })).toBeNull();
  });
});
