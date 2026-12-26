import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { meuCartaoPublico } from "./acoes";
import { Avaliacoes } from "./Avaliacoes";

vi.mock("./acoes", () => ({ agir: vi.fn(), ler: vi.fn(), meuCartaoPublico: vi.fn() }));
vi.mock("@/lib/backlog/acoes", () => ({ marcarFavoritoDoItem: vi.fn() }));

// Regra "sei quem vê o quê" em docs/features/ql-12-minha-conta.feature.
const mural = { total: 0, media: null, notas: 0, histograma: [], minha: null, itens: [], mais: false };
const CARTAO = {
  nome: "Marina", usuario: "marina", biografia: "Ficção e café.", avatar: null, fundo: "fita", moldura: "simples", titulo: null,
  imagemDoAvatar: null, imagemDoFundo: null,
} as const;
const editor = () => screen.getByRole("dialog", { name: "Escrever avaliação" });

function abrirOCartao() {
  render(<Avaliacoes obra={{ id: "igdb-1942", titulo: "The Witcher 3", capa: null }} conta="a" mural={mural} />);
  fireEvent.click(screen.getByRole("button", { name: "Escrever avaliação" }));
  fireEvent.change(within(editor()).getByRole("textbox"), { target: { value: "Ainda pensando" } });
  fireEvent.click(within(editor()).getByRole("button", { name: "Ver meu cartão" }));
  return screen.getByRole("dialog", { name: "Seu cartão público" });
}

afterEach(() => sessionStorage.clear());

it("avaliacoes_VerMeuCartao_MostraOCartaoEDevolveOQueEuEscrevia", async () => {
  // Arrange
  vi.mocked(meuCartaoPublico).mockResolvedValue({ cartao: CARTAO, xp: 120 });

  // Act
  const janela = abrirOCartao();
  await within(janela).findByRole("region", { name: "Prévia do cartão" });
  fireEvent.click(within(janela).getByRole("button", { name: "Fechar" }));

  // Assert
  expect(screen.queryByRole("dialog", { name: "Seu cartão público" })).not.toBeInTheDocument();
  expect(within(editor()).getByRole("textbox")).toHaveValue("Ainda pensando");
});

it.each([
  ["sem resposta", () => Promise.resolve(null)],
  ["sem conexão", () => Promise.reject(new Error("sem rede"))],
])("avaliacoes_VerMeuCartao %s_AvisaSemPerderOTexto", async (_caso, responder) => {
  vi.mocked(meuCartaoPublico).mockImplementation(responder);
  const janela = abrirOCartao();
  expect(await within(janela).findByRole("alert")).toHaveTextContent("O que você escreveu continua aqui.");
  expect(within(editor()).getByRole("textbox")).toHaveValue("Ainda pensando");
});
