import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { BaixarMeusDados } from "./BaixarMeusDados";

// Critérios em docs/features/ql-12-minha-conta.feature, "dá para baixar tudo o que o app guarda de mim".

it("BaixarMeusDados_Baixar_DizQueOArquivoFoiBaixado", async () => {
  // Arrange
  render(<BaixarMeusDados baixar={async () => {}} />);

  // Act
  await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

  // Assert
  expect(screen.getByRole("status")).toHaveTextContent("Arquivo baixado.");
});

it("BaixarMeusDados_SemConexao_AvisaEDeixaTentarDeNovo", async () => {
  // Arrange
  const baixar = vi.fn().mockRejectedValueOnce(new Error("sem rede")).mockResolvedValueOnce(undefined);
  render(<BaixarMeusDados baixar={baixar} />);

  // Act
  await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
  const aviso = screen.getByRole("alert").textContent;
  await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));

  // Assert
  expect(aviso).toBe("Não deu para baixar agora. Tente de novo.");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Arquivo baixado.");
});
