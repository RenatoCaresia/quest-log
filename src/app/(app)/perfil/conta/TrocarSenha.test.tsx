import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { RespostaDaSenha } from "./acoes";
import { TrocarSenha } from "./TrocarSenha";

vi.mock("./acoes", () => ({ trocarSenha: vi.fn() }));

// Critérios em docs/features/ql-12-minha-conta.feature, "trocar a senha pede a de agora".

async function trocarPara(nova: string, trocar: (deAgora: string, nova: string) => Promise<RespostaDaSenha>) {
  const usuario = userEvent.setup();
  render(<TrocarSenha trocar={trocar} />);
  await usuario.click(screen.getByRole("button", { name: "Trocar senha" }));
  await usuario.type(screen.getByLabelText("Senha de agora"), "senha-de-agora");
  await usuario.type(screen.getByLabelText("Senha nova"), nova);
  await usuario.click(screen.getAllByRole("button", { name: "Trocar senha" }).at(-1)!);
}

it("TrocarSenha_Trocar_FechaAJanelaEAvisaDosOutrosAparelhos", async () => {
  // Arrange
  const trocar = vi.fn(async () => ({ trocada: true }));

  // Act
  await trocarPara("senha-nova", trocar);

  // Assert
  expect(trocar).toHaveBeenCalledWith("senha-de-agora", "senha-nova");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Senha trocada. Nos outros aparelhos, entre de novo.");
});

it.each<[string, RespostaDaSenha, string]>([
  ["a de agora não confere", { erroDaSenha: "A senha de agora não confere." }, "Senha de agora"],
  ["a nova é curta", { erroDaSenhaNova: "A senha precisa ter pelo menos 8 caracteres." }, "Senha nova"],
])("TrocarSenha_Recusa_MostraOAvisoJuntoDoCampo, %s", async (_caso, resposta, campo) => {
  // Act
  await trocarPara("curta", async () => resposta);

  // Assert
  expect(screen.getByLabelText(campo)).toBeInvalid();
  expect(screen.getByLabelText(campo)).toHaveAccessibleDescription(expect.stringContaining(Object.values(resposta)[0] as string));
});

it("TrocarSenha_SemRede_Avisa", async () => {
  // Act
  await trocarPara("senha-nova", async () => Promise.reject(new Error("sem rede")));

  // Assert
  expect(screen.getByRole("alert")).toHaveTextContent("Não deu para trocar a senha agora. Tente de novo.");
});
