import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SecaoQueFalhou } from "./SecaoQueFalhou";

// "Uma grade só por tela" (docs/principios-de-design.md): toda seção tem o seu título, também quando
// o banco não responde. Achado pelo Renato em 18/12/2026, com o "Em andamento" sem título.
describe("SecaoQueFalhou", () => {
  it.each([
    ["em-andamento", "Em andamento", "o que está em andamento"],
    ["quests-no-inicio", "Quests", "as suas quests"],
    ["seu-resumo", "Seu resumo", "o seu resumo"],
  ])("secaoQueFalhou_%s_MantemOTituloEAvisa", (id, titulo, oQue) => {
    // Act
    render(<SecaoQueFalhou id={id} titulo={titulo} oQue={oQue} />);

    // Assert
    const secao = within(screen.getByRole("region", { name: titulo }));
    expect(secao.getByRole("heading", { name: titulo, level: 2 })).toBeInTheDocument();
    expect(secao.getByRole("alert")).toHaveTextContent(`Não deu para abrir ${oQue} agora. Recarregue a página.`);
  });
});
