import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Avaliacoes } from "./Avaliacoes";

vi.mock("./acoes", () => ({ agir: vi.fn(), ler: vi.fn() }));
vi.mock("@/lib/backlog/acoes", () => ({ marcarFavoritoDoItem: vi.fn() }));

const obra = { id: "igdb-1942", titulo: "The Witcher 3", capa: null };
const mural = { total: 0, media: null, notas: 0, histograma: [], minha: null, itens: [], mais: false };
const escrever = () => fireEvent.click(screen.getByRole("button", { name: "Escrever avaliação" }));
const editor = () => screen.getByRole("dialog", { name: "Escrever avaliação" });
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

it("avaliacoes_VisitanteQuerEscrever_PreservaIntencaoNoLogin", () => {
  // Arrange
  render(<Avaliacoes obra={obra} entrou={false} mural={mural} />);
  // Act
  escrever();
  // Assert
  expect(screen.getByRole("link", { name: "Entrar no Quest Log" })).toHaveAttribute(
    "href", "/entrar?proximo=" + encodeURIComponent("/obra/igdb-1942?escrever=1"),
  );
});

it("avaliacoes_FecharComTexto_PermiteContinuarSemPerderOpiniao", () => {
  // Arrange
  render(<Avaliacoes obra={obra} entrou mural={mural} />);
  escrever();
  fireEvent.change(within(editor()).getByRole("textbox"), { target: { value: "O reencontro com Ciri" } });
  // Act
  clicar("Fechar");
  // Assert
  expect(screen.getByRole("dialog", { name: "Guardar rascunho?" })).toBeInTheDocument();
  clicar("Continuar escrevendo");
  expect(within(editor()).getByRole("textbox")).toHaveValue("O reencontro com Ciri");
});
