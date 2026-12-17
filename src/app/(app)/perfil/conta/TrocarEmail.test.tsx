import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { RespostaDoEmail } from "./acoes";
import { TrocarEmail } from "./TrocarEmail";

vi.mock("./acoes", () => ({ trocarEmail: vi.fn() }));

// Critérios em docs/features/ql-12-minha-conta.feature, "o e-mail novo só vale depois de confirmado".

async function pedir(trocar: (novo: string, senha: string) => Promise<RespostaDoEmail>) {
  const usuario = userEvent.setup();
  render(<TrocarEmail email="ana@email.com" esperando={null} trocar={trocar} />);
  await usuario.click(screen.getByRole("button", { name: "Trocar e-mail" }));
  await usuario.type(screen.getByLabelText("E-mail novo"), "ana.nova@email.com");
  await usuario.type(screen.getByLabelText("Senha de agora"), "senha-de-teste");
  await usuario.click(screen.getByRole("button", { name: "Mandar os links" }));
}

it("TrocarEmail_Pedir_MandaOEmailEASenhaEFechaAJanela", async () => {
  // Arrange
  const trocar = vi.fn(async () => ({ pedida: true }));

  // Act
  await pedir(trocar);

  // Assert
  expect(trocar).toHaveBeenCalledWith("ana.nova@email.com", "senha-de-teste");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it.each<[string, RespostaDoEmail, string]>([
  ["no e-mail", { erroDoEmail: "Esse e-mail já tem conta." }, "E-mail novo"],
  ["na senha", { erroDaSenha: "A senha de agora não confere." }, "Senha de agora"],
])("TrocarEmail_Recusa_MostraOAvisoJuntoDoCampo, %s", async (_caso, resposta, campo) => {
  // Act
  await pedir(async () => resposta);

  // Assert: a janela continua aberta, com o que a pessoa digitou.
  expect(screen.getByLabelText(campo)).toHaveAccessibleDescription(expect.stringContaining(Object.values(resposta)[0] as string));
  expect(screen.getByLabelText(campo)).toBeInvalid();
  expect(screen.getByLabelText("E-mail novo")).toHaveValue("ana.nova@email.com");
});

it("TrocarEmail_SemRede_AvisaENadaMuda", async () => {
  // Act
  await pedir(async () => Promise.reject(new Error("sem rede")));

  // Assert
  expect(screen.getByRole("alert")).toHaveTextContent("Não deu para pedir a troca agora. Tente de novo.");
});

it("TrocarEmail_TrocaPedida_DizQueFaltaAbrirOsDoisLinks", () => {
  // Act
  render(<TrocarEmail email="ana@email.com" esperando="ana.nova@email.com" />);

  // Assert
  const aviso = screen.getByRole("status");
  expect(aviso).toHaveTextContent("mandamos um link para ana.nova@email.com e outro para ana@email.com");
  expect(screen.getByRole("button", { name: "Pedir de novo" })).toBeVisible();
});
