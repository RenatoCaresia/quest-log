import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resultado } from "@/app/(app)/busca/resultados-de-teste";
import { adicionarAoBacklog } from "@/lib/backlog/acoes";
import { Adicionar } from "./Adicionar";

const navegacao = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navegacao }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("@/lib/perfil/marcar-itens", () => ({ marcarItens: vi.fn(async () => {}) }));

const DUNA = resultado("tmdb-filme-438631", "filme", "Duna", { ano: 2021 });
const FICHA = "/backlog/tmdb-filme-438631?de=busca";
const adicionar = vi.mocked(adicionarAoBacklog);

/** Abre a seta ao lado do botão e escolhe um status. */
async function escolher(status: string) {
  await userEvent.click(screen.getByRole("button", { name: "Adicionar Duna (filme) com outro status" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: status }));
}

// A página de um título fora do backlog (docs/features/ql-02-busca.feature e ql-03-adicionar.feature):
// a seta de status fica em todo lugar que adiciona.
describe("Adicionar, na página da mídia", () => {
  beforeEach(() => {
    navegacao.replace.mockClear();
    adicionar.mockReset().mockResolvedValue({ resultado: "adicionado" });
    render(<Adicionar obra={DUNA} destino={FICHA} />);
  });

  it("adicionar_UmToque_EntraNaListaEAbreAFicha", async () => {
    // Act
    await userEvent.click(screen.getByRole("button", { name: "Adicionar ao backlog" }));

    // Assert
    expect(adicionar).toHaveBeenCalledWith(DUNA, "quero");
    expect(navegacao.replace).toHaveBeenCalledWith(FICHA);
  });

  it("adicionar_ComOutroStatusPelaSeta_EntraComEle", async () => {
    // Act
    await escolher("Assistindo");

    // Assert
    expect(adicionar).toHaveBeenCalledWith(DUNA, "em_andamento");
    expect(navegacao.replace).toHaveBeenCalledWith(FICHA);
  });

  it("adicionar_JaConcluido_ComemoraAntesDeAbrirAFicha", async () => {
    // Arrange
    adicionar.mockResolvedValue({ resultado: "adicionado", xp: { antes: 0, depois: 500 } });

    // Act
    await escolher("Concluído");
    const festa = await screen.findByRole("dialog", { name: "Duna: Filme concluído" });
    const antes = navegacao.replace.mock.calls.length;
    await userEvent.click(screen.getByRole("button", { name: "Abrir a ficha" }));

    // Assert
    expect(festa).toHaveTextContent("+500 XP");
    expect(antes).toBe(0);
    expect(navegacao.replace).toHaveBeenCalledWith(FICHA);
  });

  it("adicionar_NaoGravou_FicaNaPaginaComOAviso", async () => {
    // Arrange
    adicionar.mockResolvedValue({ resultado: "falhou" });

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Adicionar ao backlog" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível adicionar. Tente de novo.");
    expect(navegacao.replace).not.toHaveBeenCalled();
  });
});
