import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Comunidade, Pessoa } from "./tipos";
import { Social } from "./Social";
import { agir, lerComunidade } from "./acoes";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./acoes", () => ({ agir: vi.fn(), lerComunidade: vi.fn(), buscarObras: vi.fn(), buscarPessoas: vi.fn() }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn() }));

const amigo: Pessoa = { chave: "ana", nome: "Ana", avatar: "livro", usuario: "anaa", moldura: "simples", fundo: "fita", biografia: null };
const dados: Comunidade = {
  amigos: [amigo], meuUsuario: "bia", pedidos: [], solicitados: [], enviadas: [], bloqueados: [], ocultas: 0, mais: false,
  preferencias: { amigos: true, notas: true, obras: true, conquistas: true, quests: true },
  atividades: [{
    id: "1", acao: "terminou um livro", autor: amigo, quando: "há 1 h", nota: 9, curti: false, curtidas: 0,
    obra: { id: "ol-OL1W", titulo: "O livro", midia: "livro", autoria: null, tituloOriginal: null, capa: null, ano: null, status: null, nota: null },
    total: 1, respostas: [{ id: "2", spoiler: true, texto: "A última página.", autor: amigo, meu: false }],
  }],
};

describe("Início e Amigos", () => {
  it("inicio_SemIndicacoes_NaoReservaEspaco", () => {
    // Act
    render(<Social indicacoes={[]} />);
    // Assert
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Buscar pessoas")).not.toBeInTheDocument();
  });

  it("feed_ComentarioComSpoiler_SoRevelaAoPedir", async () => {
    // Arrange
    const usuario = userEvent.setup();
    render(<Social inicial={dados} />);
    // Act
    await usuario.click(screen.getByRole("button", { name: "1 comentário" }));
    // Assert
    expect(screen.queryByText("A última página.")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Mostrar spoiler" }));
    expect(screen.getByText("A última página.")).toBeVisible();
    await usuario.click(screen.getByRole("button", { name: "Ocultar spoiler" }));
    expect(screen.queryByText("A última página.")).not.toBeInTheDocument();
  });

  it("perfil_AmigoComImagensProprias_MostraAInicialEAFitaVirgem", async () => {
    // Arrange
    const usuario = userEvent.setup();
    const comImagem: Pessoa = { ...amigo, avatar: "imagem", fundo: "imagem" };
    render(<Social inicial={{ ...dados, amigos: [comImagem], atividades: [{ ...dados.atividades[0], autor: comImagem }] }} />);
    // Act
    await usuario.click(screen.getAllByRole("button", { name: /Ana/ })[0]);
    // Assert
    const cartao = within(screen.getByRole("dialog")).getByRole("region", { name: "Prévia do cartão" });
    expect(cartao.querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    expect(cartao.querySelector("[data-avatar]")).toHaveTextContent("A");
    expect(cartao.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/fita.webp");
  });

  it("feed_FalhaAoCurtir_DesfazACurtida", async () => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(agir).mockResolvedValueOnce(false);
    render(<Social inicial={dados} />);
    // Act
    await usuario.click(screen.getByRole("button", { name: "Curtir, 0 curtidas" }));
    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Tente de novo");
    expect(screen.getByRole("button", { name: "Curtir, 0 curtidas" })).toHaveAttribute("aria-pressed", "false");
  });

  it("feed_Quest_FiltraSemMisturarObras", async () => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(lerComunidade).mockResolvedValueOnce({ ...dados, atividades: [] });
    render(<Social inicial={dados} />);
    const filtro = within(screen.getByRole("group", { name: "Filtrar atividades" }));
    // Act
    await usuario.click(filtro.getByRole("button", { name: "Quests" }));
    // Assert
    expect(lerComunidade).toHaveBeenCalledWith({ filtro: "Quests", limite: 12, comentarios: 12 });
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
