import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { RespostaDaExclusao } from "./acoes";
import { ExcluirConta } from "./ExcluirConta";

vi.mock("./acoes", () => ({ excluirMinhaConta: vi.fn() }));

// Critérios em docs/features/ql-12-minha-conta.feature, "excluir a conta diz o que se perde".

const PERDAS = ["48 títulos do seu backlog", "71.500 XP e o seu nível"];

async function abrir(excluir = vi.fn(async (): Promise<RespostaDaExclusao> => ({ excluida: true }))) {
  const usuario = userEvent.setup();
  const sair = vi.fn();
  render(<ExcluirConta perdas={PERDAS} excluir={excluir} sair={sair} />);
  await usuario.click(screen.getByRole("button", { name: "Excluir minha conta" }));
  return { usuario, excluir, sair };
}

it("ExcluirConta_Abrir_LeOQueSePerdeEOfereceACopiaAntesDeTudo", async () => {
  // Act
  await abrir();

  // Assert
  expect(screen.getAllByRole("listitem").map((linha) => linha.textContent)).toEqual(PERDAS);
  expect(screen.getByRole("button", { name: "Baixar meus dados" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Excluir minha conta" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Excluir para sempre" })).toBeDisabled();
});

it("ExcluirConta_PalavraIncompleta_OBotaoContinuaDesligado", async () => {
  // Arrange
  const { usuario, excluir } = await abrir();
  const palavra = screen.getByLabelText("Escreva EXCLUIR para confirmar");

  // Act: o Enter no campo também não envia.
  await usuario.type(palavra, "EXCLUI{Enter}");

  // Assert
  expect(screen.getByRole("button", { name: "Excluir para sempre" })).toBeDisabled();
  expect(excluir).not.toHaveBeenCalled();
});

it("ExcluirConta_Confirmar_MandaAPalavraEASenhaESaiDaConta", async () => {
  // Arrange
  const { usuario, excluir, sair } = await abrir();

  // Act
  await usuario.type(screen.getByLabelText("Senha de agora"), "senha-de-teste");
  await usuario.type(screen.getByLabelText("Escreva EXCLUIR para confirmar"), "excluir");
  await usuario.click(screen.getByRole("button", { name: "Excluir para sempre" }));

  // Assert
  expect(excluir).toHaveBeenCalledWith("excluir", "senha-de-teste");
  expect(sair).toHaveBeenCalledOnce();
});

it.each<[string, () => Promise<RespostaDaExclusao>, string]>([
  ["SenhaErrada", async () => ({ erroDaSenha: "A senha de agora não confere." }), "A senha de agora não confere."],
  ["SemRede", async () => Promise.reject(new Error("sem rede")), "Não deu para excluir agora. Nada foi apagado."],
])("ExcluirConta_%s_AvisaENadaSeApaga", async (_caso, resposta, aviso) => {
  // Arrange
  const { usuario, sair } = await abrir(vi.fn(resposta));

  // Act
  await usuario.type(screen.getByLabelText("Senha de agora"), "qualquer-uma");
  await usuario.type(screen.getByLabelText("Escreva EXCLUIR para confirmar"), "EXCLUIR");
  await usuario.click(screen.getByRole("button", { name: "Excluir para sempre" }));

  // Assert: o aviso aparece um instante antes de o botão voltar de "Excluindo…"
  expect(screen.getByRole("alert")).toHaveTextContent(aviso);
  expect(await screen.findByRole("button", { name: "Excluir para sempre" })).toBeEnabled();
  expect(sair).not.toHaveBeenCalled();
});

it("ExcluirConta_Cancelar_FechaSemExcluir", async () => {
  // Arrange
  const { usuario, excluir } = await abrir();

  // Act
  await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

  // Assert
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(excluir).not.toHaveBeenCalled();
});
