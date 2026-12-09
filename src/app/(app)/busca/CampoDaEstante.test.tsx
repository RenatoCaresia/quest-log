import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { PedirBusca } from "@/lib/busca/espera";
import { CampoDaEstante } from "./CampoDaEstante";
import { BUSCA_COM_14, BUSCA_DUNA } from "./resultados-de-teste";

const navegacao = vi.hoisted(() => ({ caminho: "/inicio" }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.caminho }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

function backlogDeMentira(): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
  };
}

async function buscar(resposta: RespostaDaBusca, acoes: AcoesDoBacklog = backlogDeMentira()) {
  navegacao.caminho = "/inicio";
  const pedir = vi.fn<PedirBusca>().mockResolvedValue(resposta);
  const tela = render(<CampoDaEstante atual={false} pedir={pedir} acoes={acoes} />);
  const campo = screen.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" });
  await userEvent.type(campo, "duna");
  const painel = screen.getByRole("dialog", { name: "Resultados da busca" });
  await within(painel).findByRole("list", { name: "Fitas encontradas" });
  /** Troca o endereço, como um link do app faz, e desenha a barra de novo. */
  function irPara(caminho: string) {
    navegacao.caminho = caminho;
    act(() => tela.rerender(<CampoDaEstante atual={false} pedir={pedir} acoes={acoes} />));
  }
  return { campo, painel, irPara };
}

// Critérios em docs/features/ql-02-busca.feature ("no computador, os resultados descem da barra").
describe("CampoDaEstante", () => {
  it("campoDaEstante_MaisDe12Resultados_12NoPainelEVerTodas", async () => {
    // Arrange e Act
    const { painel } = await buscar(BUSCA_COM_14);

    // Assert
    const linhas = within(painel).getAllByRole("button", { name: /^Adicionar Filme \d+/ });
    const verTodas = within(painel).getByRole("link", { name: "Ver todas as 14 →" });
    expect({ linhas: linhas.length, verTodas: verTodas.getAttribute("href") }).toEqual({
      linhas: 12,
      verTodas: "/busca?q=duna",
    });
  });

  it("campoDaEstante_SoComOTeclado_SetasAndamNaGradeEEscFecha", async () => {
    // Arrange: 4 resultados em 2 colunas
    const { campo } = await buscar(BUSCA_DUNA);
    const emFoco = () => document.activeElement?.getAttribute("aria-label");

    // Act
    await userEvent.keyboard("{ArrowDown}");
    const primeiro = emFoco();
    await userEvent.keyboard("{ArrowRight}");
    const doLado = emFoco();
    await userEvent.keyboard("{ArrowDown}");
    const embaixo = emFoco();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    const voltouAoCampo = document.activeElement === campo;
    await userEvent.keyboard("{Escape}");

    // Assert
    expect({ primeiro, doLado, embaixo, voltouAoCampo, fechou: screen.queryByRole("dialog") === null }).toEqual({
      primeiro: "Adicionar Duna (filme) ao backlog",
      doLado: "Adicionar Duna: A Profecia (série) ao backlog",
      embaixo: "Adicionar O Messias de Duna (livro) ao backlog",
      voltouAoCampo: true,
      fechou: true,
    });
  });

  it("campoDaEstante_Aberta_ComboboxDizQueEstaAberta", async () => {
    // Arrange e Act
    const { campo } = await buscar(BUSCA_DUNA);

    // Assert
    expect(campo).toHaveAttribute("aria-expanded", "true");
  });

  it("campoDaEstante_EnterNoAdicionarEmFoco_Adiciona", async () => {
    // Arrange
    const acoes = backlogDeMentira();
    await buscar(BUSCA_DUNA, acoes);
    await userEvent.keyboard("{ArrowDown}");

    // Act
    await userEvent.keyboard("{Enter}");

    // Assert
    expect(acoes.adicionar).toHaveBeenCalledWith(BUSCA_DUNA.resultados[0]);
    expect(await screen.findByText("Duna entrou no backlog como Quero.")).toBeInTheDocument();
  });

  it("campoDaEstante_FuiParaOBacklogPeloAviso_FechaOPainel", async () => {
    // Arrange: bug de 04/12/2026; o "Ver o backlog" fica dentro da busca, então o foco não
    // sai dela, e o painel continuava aberto por cima do Backlog
    const { irPara } = await buscar(BUSCA_DUNA);

    // Act
    irPara("/backlog");

    // Assert
    expect(screen.queryByRole("dialog", { name: "Resultados da busca" })).not.toBeInTheDocument();
  });

  // O atalho para o "Em alta" (docs/features/ql-11-em-alta.feature, "no computador, o painel vazio leva ao Em alta").
  it("campoDaEstante_CliqueNoCampoVazio_PainelComOAtalhoParaOEmAlta", async () => {
    // Arrange
    navegacao.caminho = "/inicio";
    render(<CampoDaEstante atual={false} pedir={vi.fn<PedirBusca>()} acoes={backlogDeMentira()} />);

    // Act
    await userEvent.click(screen.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" }));

    // Assert
    const painel = screen.getByRole("dialog", { name: "Resultados da busca" });
    expect(within(painel).getByRole("link", { name: "Ver o que está em alta →" })).toHaveAttribute("href", "/busca");
  });

  it("campoDaEstante_SetaParaBaixoNoCampoVazio_FocoNoAtalhoParaOEmAlta", async () => {
    // Arrange: o foco chega ao campo pelo teclado, com o painel fechado
    navegacao.caminho = "/inicio";
    render(<CampoDaEstante atual={false} pedir={vi.fn<PedirBusca>()} acoes={backlogDeMentira()} />);
    const campo = screen.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" });
    campo.focus();

    // Act
    await userEvent.keyboard("{ArrowDown}");

    // Assert: o Enter, daqui, segue o link
    expect(screen.getByRole("link", { name: "Ver o que está em alta →" })).toHaveFocus();
  });

  it("campoDaEstante_NenhumLivro_DicaNoFimDoPainel", async () => {
    // Arrange e Act: só filmes, nenhum livro
    const { painel } = await buscar(BUSCA_COM_14);

    // Assert
    expect(within(painel).getByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.")).toBeInTheDocument();
  });

  it("campoDaEstante_ComLivros_SemADica", async () => {
    // Arrange e Act
    const { painel } = await buscar(BUSCA_DUNA);

    // Assert
    expect(within(painel).queryByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.")).not.toBeInTheDocument();
  });
});
