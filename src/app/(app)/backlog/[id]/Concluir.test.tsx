import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDaMudanca } from "@/lib/backlog/acoes";
import type { Midia } from "@/lib/busca/resultado";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";

vi.mock("@/lib/backlog/acoes", () => ({ mudarStatusDoItem: vi.fn(), darNotaAoItem: vi.fn() }));

const ID = "tmdb-filme-603";

/** O fim da ficha dentro do aviso de XP da página, como no app, com as ações de mentira. */
function desenhar(midia: Midia = "filme", titulo = "Matrix", resposta: RespostaDaMudanca = {}) {
  const concluir = vi.fn().mockResolvedValue(resposta);
  const dar = vi.fn().mockResolvedValue({});
  const item = (status: StatusDoItem) => ({ id: ID, midia, titulo, status, nota: null });
  const ficha = (status: StatusDoItem) => (
    <AvisoDeXpDaPagina>
      <ConcluirEAvaliar item={item(status)} concluir={concluir} dar={dar} />
    </AvisoDeXpDaPagina>
  );
  const { rerender } = render(ficha("em_andamento"));
  // No app, o revalidatePath da conclusão traz o item concluído; aqui, a ficha é desenhada de novo.
  const chegaConcluido = () => rerender(ficha("concluido"));
  return { concluir, chegaConcluido };
}

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature.
describe("ConcluirEAvaliar, o botão de cada mídia", () => {
  it.each<[Midia, string, string, string, string]>([
    ["filme", "Matrix", "Marcar como assistido", "Marcar Matrix como assistido?", "Marcar como assistido · +500 XP"],
    ["jogo", "Hades", "Marcar como jogado", "Marcar Hades como jogado?", "Marcar como jogado · +2.000 XP"],
    ["serie", "Ruptura", "Marcar como assistida", "Marcar Ruptura como assistida?", "Marcar como assistida · +1.500 XP"],
    ["livro", "Duna", "Marcar como lido", "Marcar Duna como lido?", "Marcar como lido · +1.500 XP"],
  ])("concluirEAvaliar_%s_PerguntaComOXpAntes", async (midia, titulo, botao, pergunta, confirmar) => {
    // Arrange
    const { concluir } = desenhar(midia, titulo);

    // Act
    await userEvent.click(screen.getByRole("button", { name: botao }));

    // Assert: a pergunta aparece com o foco nela, e nada foi concluído ainda
    expect(screen.getByRole("heading", { name: pergunta })).toHaveFocus();
    expect(screen.getByRole("button", { name: confirmar })).toBeInTheDocument();
    expect(concluir).not.toHaveBeenCalled();
  });

  it.each<[Midia, string]>([
    ["filme", "botao-principal"],
    ["jogo", "botao-principal"],
    ["serie", "botao-secundario"],
    ["livro", "botao-secundario"],
  ])("concluirEAvaliar_%s_Destaque%s", (midia, classe) => {
    // Act
    desenhar(midia);

    // Assert: no filme e no jogo, que não têm progresso, concluir é a ação principal
    expect(screen.getByRole("button", { name: /^Marcar como/ })).toHaveClass(classe);
  });

  it("concluirEAvaliar_Filme_APerguntaEhH2LogoDepoisDoTitulo", async () => {
    // Arrange: o filme não tem a caixa do progresso, com o seu h2; um h3 pularia um nível (axe)
    desenhar("filme", "Matrix");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Assert
    expect(screen.getByRole("heading", { name: "Marcar Matrix como assistido?", level: 2 })).toBeInTheDocument();
  });

  it("concluirEAvaliar_Cancela_NaoConcluiEOFocoVoltaAoBotao", async () => {
    // Arrange
    const { concluir } = desenhar();
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(concluir).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Marcar Matrix como assistido?" })).not.toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Marcar como assistido" })).toHaveFocus());
  });

  it("concluirEAvaliar_OServidorRecusou_AvisaENadaMuda", async () => {
    // Arrange
    desenhar("filme", "Matrix", { erro: "Não deu para mudar o status agora. Tente de novo." });
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido · +500 XP" }));

    // Assert: a pergunta continua, para tentar de novo
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para concluir agora. Tente de novo.");
    expect(screen.getByRole("heading", { name: "Marcar Matrix como assistido?" })).toBeInTheDocument();
    expect(screen.queryByText("Filme concluído")).not.toBeInTheDocument();
  });
});

describe("ConcluirEAvaliar, sem rede", () => {
  it("concluirEAvaliar_SemRede_AvisaComoFalha", async () => {
    // Arrange: sem rede, a Server Action lança o erro em vez de responder
    const concluir = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    render(
      <AvisoDeXpDaPagina>
        <ConcluirEAvaliar item={{ id: ID, midia: "filme", titulo: "Matrix", status: "em_andamento", nota: null }} concluir={concluir} />
      </AvisoDeXpDaPagina>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido · +500 XP" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para concluir agora. Tente de novo.");
  });
});

describe("ConcluirEAvaliar, depois de confirmar", () => {
  it.each<[Midia, number, string, string]>([
    ["filme", 500, "Filme concluído", "+500 XP"],
    ["jogo", 2_000, "Jogo concluído", "+2.000 XP, Você chegou ao nível 2"],
    ["serie", 1_500, "Série concluída", "+1.500 XP, Você chegou ao nível 2"],
    ["livro", 1_500, "Livro concluído", "+1.500 XP, Você chegou ao nível 2"],
  ])("concluirEAvaliar_%s_ResultadoNoLugarDoBotaoComOFoco", async (midia, xp, concluido, aviso) => {
    // Arrange
    const { concluir, chegaConcluido } = desenhar(midia, "Título", { xp: { antes: 0, depois: xp } });
    await userEvent.click(screen.getByRole("button", { name: /^Marcar como/ }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: /· \+/ }));
    chegaConcluido();

    // Assert: o foco vai para o resultado, e o leitor de tela ouve o XP junto
    expect(concluir).toHaveBeenCalledWith(ID, "concluido");
    const resultado = await screen.findByRole("heading", { name: concluido });
    await vi.waitFor(() => expect(resultado).toHaveFocus());
    expect(resultado).toHaveAccessibleDescription(aviso);
    expect(screen.queryByRole("button", { name: /^Marcar como/ })).not.toBeInTheDocument();
  });

  // Critério "Desbloquear ao concluir" de docs/features/ql-06-conquistas.feature.
  it("concluirEAvaliar_PrimeiroItem_OPrimeiroPassoNoAvisoComOVerNoPerfil", async () => {
    // Arrange: 500 XP do filme e 500 do Primeiro Passo
    const { chegaConcluido } = desenhar("filme", "Matrix", { xp: { antes: 0, depois: 1000, conquistas: ["primeiro-passo"] } });
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido · +500 XP" }));
    chegaConcluido();

    // Assert: o leitor de tela ouve o XP do filme, o nível e a conquista, como aparecem
    const resultado = await screen.findByRole("heading", { name: "Filme concluído" });
    expect(resultado).toHaveAccessibleDescription("+500 XP, Você chegou ao nível 2, Conquista desbloqueada: Primeiro Passo, +500 XP");
    expect(screen.getByText("+500 XP", { selector: ".aviso-de-xp-numero" })).toBeVisible();
    expect(screen.getByRole("listitem")).toHaveTextContent("Conquista desbloqueada: Primeiro Passo · , +500 XP");
    expect(screen.getByRole("link", { name: "Ver no Perfil" })).toHaveAttribute("href", "/perfil");
  });

  it("concluirEAvaliar_FilmeConcluido_ANotaOpcionalLogoAbaixo", async () => {
    // Arrange
    const { chegaConcluido } = desenhar("filme", "Matrix", { xp: { antes: 0, depois: 500 } });
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido · +500 XP" }));
    chegaConcluido();

    // Assert
    expect(await screen.findByRole("group", { name: "Sua nota" })).toBeInTheDocument();
    expect(screen.getByText("Opcional · a primeira nota dá +200 XP")).toBeInTheDocument();
  });

  it("concluirEAvaliar_ConcluirDeNovoSemXp_SoOResultado", async () => {
    // Arrange: concluir de novo não dá XP (docs/regras-do-jogo.md)
    const { chegaConcluido } = desenhar("filme", "Matrix", { xp: { antes: 500, depois: 500 } });
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido · +500 XP" }));
    chegaConcluido();

    // Assert
    expect(await screen.findByRole("heading", { name: "Filme concluído" })).not.toHaveAccessibleDescription();
    expect(screen.queryByText(/^\+\d/)).not.toBeInTheDocument();
  });

  it("concluirEAvaliar_AbertoJaConcluido_SoANota", () => {
    // Act
    render(
      <AvisoDeXpDaPagina>
        <ConcluirEAvaliar item={{ id: ID, midia: "filme", titulo: "Matrix", status: "concluido", nota: 9 }} dar={vi.fn()} />
      </AvisoDeXpDaPagina>,
    );

    // Assert: "Filme concluído" é só logo depois de concluir
    expect(screen.queryByText("Filme concluído")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
  });

  it.each<StatusDoItem>(["quero", "pausado", "abandonado"])("concluirEAvaliar_Em%s_Nada", (status) => {
    // Act
    const { container } = render(<ConcluirEAvaliar item={{ id: ID, midia: "filme", titulo: "Matrix", status, nota: null }} />);

    // Assert: concluir de outro status é pela lista de status
    expect(container).toBeEmptyDOMElement();
  });
});
