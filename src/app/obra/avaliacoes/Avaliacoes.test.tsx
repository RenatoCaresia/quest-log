import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { agir, ler } from "./acoes";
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
  vi.clearAllMocks();
});

it("avaliacoes_VisitanteQuerEscrever_PreservaIntencaoNoLogin", () => {
  // Arrange
  render(<Avaliacoes obra={obra} mural={mural} />);
  // Act
  escrever();
  // Assert
  expect(screen.getByRole("link", { name: "Entrar no Quest Log" })).toHaveAttribute(
    "href", "/entrar?proximo=" + encodeURIComponent("/obra/igdb-1942?escrever=1"),
  );
});

it("avaliacoes_FecharComTexto_PermiteContinuarSemPerderOpiniao", () => {
  // Arrange
  render(<Avaliacoes obra={obra} conta="conta-A" mural={mural} />);
  escrever();
  fireEvent.change(within(editor()).getByRole("textbox"), { target: { value: "O reencontro com Ciri" } });
  // Act
  clicar("Fechar");
  // Assert
  expect(screen.getByRole("dialog", { name: "Guardar rascunho?" })).toBeInTheDocument();
  clicar("Continuar escrevendo");
  expect(within(editor()).getByRole("textbox")).toHaveValue("O reencontro com Ciri");
});

it("avaliacoes_SairSemAlterar_FechaDireto", () => {
  render(<Avaliacoes obra={obra} conta="a" mural={mural} />);
  escrever();
  clicar("Fechar");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("avaliacoes_RascunhoNaAba_SeparaContasEObrasEAceitaDescarte", () => {
  const montar = (conta: string, id = obra.id) =>
    render(<Avaliacoes obra={{ ...obra, id }} conta={conta} mural={mural} />);
  const primeira = montar("a");
  escrever();
  fireEvent.change(within(editor()).getByRole("textbox"), { target: { value: "Ainda pensando" } });
  clicar("4,5 de 5");
  clicar("Fechar");
  clicar("Guardar nesta aba");
  primeira.unmount();
  for (const [conta, id] of [["b", obra.id], ["a", "igdb-10"]]) {
    const outra = montar(conta, id);
    escrever();
    expect(within(editor()).getByRole("textbox")).toHaveValue("");
    outra.unmount();
  }
  montar("a");
  escrever();
  expect(within(editor()).getByRole("textbox")).toHaveValue("Ainda pensando");
  fireEvent.click(editor());
  clicar("Descartar rascunho");
  escrever();
  expect(within(editor()).getByRole("textbox")).toHaveValue("");
  expect(sessionStorage.length).toBe(0);
  expect(agir).not.toHaveBeenCalled();
});

it("avaliacoes_FalhaAoPublicar_SoApagaQuandoServidorConfirma", async () => {
  vi.mocked(agir).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  vi.mocked(ler).mockResolvedValue(mural);
  render(<Avaliacoes obra={obra} conta="a" mural={mural} />);
  escrever();
  clicar("4,5 de 5");
  clicar("Publicar avaliação");
  await screen.findByText(/Não foi possível salvar/);
  expect(sessionStorage.length).toBe(1);
  clicar("Publicar avaliação");
  await screen.findByText("Avaliação publicada");
  expect(sessionStorage.length).toBe(0);
});

it("avaliacoes_ArmazenamentoBloqueado_MantemAConfirmacaoEOTexto", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Sem espaço"); });
  render(<Avaliacoes obra={obra} conta="a" mural={mural} />);
  escrever();
  fireEvent.change(within(editor()).getByRole("textbox"), { target: { value: "No celular" } });
  clicar("Fechar");
  expect(screen.queryByText("Guardar nesta aba")).toBeNull();
  clicar("Continuar escrevendo");
  expect(within(editor()).getByRole("textbox")).toHaveValue("No celular");
});

it("avaliacoes_EditarEDescartar_PreservaNotaETextoPublicados", () => {
  const minha = {
    id: "minha", nota: 8, texto: "Já publicada", spoiler: true,
    obra: obra.id, titulo: obra.titulo, capa: null, criado: "", curtidas: 0, curti: false, comentarios: 0,
  } as NonNullable<import("./tipos").Mural["minha"]>;
  render(<Avaliacoes obra={obra} conta="a" mural={{ ...mural, minha }} />);
  clicar("Editar avaliação");
  clicar("Remover nota");
  clicar("Fechar");
  clicar("Descartar rascunho");
  clicar("Editar avaliação");
  expect(screen.getByRole("textbox")).toHaveValue("Já publicada");
  expect(screen.getByRole("button", { name: "4 de 5" })).toHaveAttribute("aria-pressed", "true");
  clicar("Fechar");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(agir).not.toHaveBeenCalled();
});
