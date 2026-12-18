import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { SalvarNome } from "./SalvarNome";

vi.mock("./acoes", () => ({ salvarNome: vi.fn() }));

// Critérios em docs/features/ql-12-minha-conta.feature, "o nome é opcional".

it("SalvarNome_Salvar_MostraONomeComoFicouGuardado", async () => {
  // Arrange
  const usuario = userEvent.setup();
  const salvar = vi.fn(async () => ({ nome: "Ana" }));
  render(<SalvarNome nome={null} salvar={salvar} />);

  // Act
  await usuario.type(screen.getByLabelText("Seu nome"), " Ana ");
  await usuario.click(screen.getByRole("button", { name: "Salvar nome" }));

  // Assert
  expect(salvar).toHaveBeenCalledWith(" Ana ");
  expect(screen.getByLabelText("Seu nome")).toHaveValue("Ana");
  expect(screen.getByRole("status")).toHaveTextContent("Nome salvo.");
});

it("SalvarNome_Vazio_DizQueFicouSemNome", async () => {
  // Arrange
  const usuario = userEvent.setup();
  render(<SalvarNome nome="Ana" salvar={async () => ({ nome: null })} />);

  // Act
  await usuario.clear(screen.getByLabelText("Seu nome"));
  await usuario.click(screen.getByRole("button", { name: "Salvar nome" }));

  // Assert
  expect(screen.getByRole("status")).toHaveTextContent("Pronto: você está sem nome.");
});

it.each([
  ["nome longo", async () => ({ erroDoNome: "O nome tem no máximo 40 caracteres." }), "O nome tem no máximo 40 caracteres."],
  ["sem rede", async () => Promise.reject(new Error("sem rede")), "Não deu para salvar o nome agora. Tente de novo."],
])("SalvarNome_Recusa_AvisaEMantemOQueFoiDigitado, %s", async (_caso, salvar, aviso) => {
  // Arrange
  const usuario = userEvent.setup();
  render(<SalvarNome nome={null} salvar={salvar} />);

  // Act
  await usuario.type(screen.getByLabelText("Seu nome"), "Ana");
  await usuario.click(screen.getByRole("button", { name: "Salvar nome" }));

  // Assert
  expect(screen.getByRole("alert")).toHaveTextContent(aviso);
  expect(screen.getByLabelText("Seu nome")).toHaveValue("Ana");
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
