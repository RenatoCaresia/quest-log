import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { Avatar } from "@/domain/conta/avatar";
import { AvatarDaConta } from "../../AvatarDaConta";
import { EscolherAvatar } from "./EscolherAvatar";

vi.mock("./acoes", () => ({ escolherAvatar: vi.fn() }));

// Critérios em docs/features/ql-12-minha-conta.feature, "o avatar é um desenho do app, e não uma foto".

/**
 * Uma gravação que só termina quando o teste manda. Ela precisa terminar sempre: o React espera todas
 * as ações em andamento, e uma sem fim prenderia as dos testes seguintes.
 */
function gravacaoNaMao() {
  let terminar = () => {};
  const resposta = new Promise<{ erro?: string }>((resolve) => (terminar = () => resolve({})));
  return { escolher: vi.fn(() => resposta), terminar: () => act(async () => terminar()) };
}

/** A página com o círculo da barra ao lado, que é do servidor e só muda sozinho pela prévia. */
function abrir(avatar: Avatar | null, escolher: (novo: Avatar | null) => Promise<{ erro?: string }>) {
  const { container } = render(
    <>
      <div data-testid="barra">
        <AvatarDaConta avatar={avatar} inicial="A" />
      </div>
      <EscolherAvatar avatar={avatar} inicial="A" escolher={escolher} />
    </>,
  );
  return () => container.querySelector("[data-testid=barra] .avatar-da-conta")!.getAttribute("data-avatar");
}

it("EscolherAvatar_Tocar_MudaABarraAntesDaResposta", async () => {
  // Arrange
  const usuario = userEvent.setup();
  const { escolher, terminar } = gravacaoNaMao();
  const naBarra = abrir(null, escolher);

  // Act
  await usuario.click(screen.getByRole("radio", { name: "Claquete" }));

  // Assert
  expect(escolher).toHaveBeenCalledWith("claquete");
  expect(naBarra()).toBe("claquete");
  expect(screen.getByRole("radio", { name: "Claquete" })).toBeChecked();
  await terminar();
});

it("EscolherAvatar_UsarAInicial_VoltaParaALetra", async () => {
  // Arrange
  const usuario = userEvent.setup();
  const { escolher, terminar } = gravacaoNaMao();
  const naBarra = abrir("estrela", escolher);

  // Act
  await usuario.click(screen.getByRole("radio", { name: "Usar a inicial" }));

  // Assert
  expect(escolher).toHaveBeenCalledWith(null);
  expect(naBarra()).toBe("inicial");
  await terminar();
});

it.each([
  ["o banco recusou", async () => ({ erro: "Não deu para salvar o avatar agora. Tente de novo." })],
  ["sem rede", async () => Promise.reject(new Error("sem rede"))],
])("EscolherAvatar_Falha_VoltaParaODeAntesEAvisa, %s", async (_caso, escolher) => {
  // Arrange
  const usuario = userEvent.setup();
  const naBarra = abrir("estrela", escolher);

  // Act
  await usuario.click(screen.getByRole("radio", { name: "Livro" }));

  // Assert
  expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para salvar o avatar agora. Tente de novo.");
  expect(screen.getByRole("radio", { name: "Estrela" })).toBeChecked();
  expect(naBarra()).toBe("estrela");
});
