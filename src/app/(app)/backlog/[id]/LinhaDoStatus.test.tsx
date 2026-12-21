import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import { LinhaDoStatus } from "./LinhaDoStatus";

vi.mock("@/lib/backlog/acoes", () => ({ mudarDataDoItem: vi.fn() }));
vi.mock("@/lib/fuso", () => ({ useFuso: () => "America/Sao_Paulo" }));

// Critérios em docs/features/ql-04-backlog.feature ("a data do status é da pessoa"). Hoje é 17 de
// dezembro de 2026, em São Paulo.
beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-17T15:00:00Z") }));
afterEach(() => vi.useRealTimers());

const DUNA = { id: "ol-OL893415W", status: "concluido" as StatusDoItem, midia: "livro" as const, statusDesde: "2026-12-17T14:00:00Z", dataDoStatus: null as string | null };

/** A linha de "Duna", com a resposta do servidor; `gravar` devolve o item com a data nova, como no app. */
function desenhar(extra: Partial<typeof DUNA> = {}, resposta: (id: string, dia: string) => Promise<{ erro?: string }> = async () => ({})) {
  const mudar = vi.fn(resposta);
  function Ficha() {
    const [item, setItem] = useState({ ...DUNA, ...extra });
    const gravar = async (id: string, dia: string) => {
      const volta = await mudar(id, dia);
      if (!volta.erro) setItem((antes) => ({ ...antes, dataDoStatus: dia }));
      return volta;
    };
    return <LinhaDoStatus item={item} mudar={gravar as typeof mudar} />;
  }
  render(<Ficha />);
  return { mudar };
}

const abrir = () => userEvent.click(screen.getByRole("button", { name: "Mudar data" }));
const janela = () => within(screen.getByRole("dialog"));
const dia = (nome: string) => janela().getByRole("button", { name: nome });
const campoDoAno = () => janela().getByRole("textbox", { name: "Ano" });

describe("LinhaDoStatus, quando a data é da pessoa", () => {
  it.each([
    ["quero", "Na lista · desde 17 de dezembro", false],
    ["em_andamento", "Lendo · desde 17 de dezembro", true],
    ["pausado", "Pausado · desde 17 de dezembro", true],
    ["concluido", "Concluído · em 17 de dezembro", true],
    ["abandonado", "Abandonado · em 17 de dezembro", true],
  ] as const)("linhaDoStatus_%s_%sEMudarData%s", (status, texto, aparece) => {
    // Act
    desenhar({ status });

    // Assert
    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: "Mudar data" })).toHaveLength(aparece ? 1 : 0);
  });

  it.each([
    ["concluido", "Concluído em que dia?"],
    ["em_andamento", "Lendo desde que dia?"],
  ] as const)("mudarData_%s_AJanelaPergunta%s", async (status, pergunta) => {
    // Arrange
    desenhar({ status });

    // Act
    await abrir();

    // Assert: já vem com a data que a linha mostra
    expect(screen.getByRole("dialog", { name: pergunta })).toBeInTheDocument();
    expect(dia("17 de dezembro, hoje")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("LinhaDoStatus, mudar a data", () => {
  it("mudarData_ParaTresDeMarcoDe2024_ApareceNaHoraEFecha", async () => {
    // Arrange: o servidor ainda não respondeu
    const servidor = Promise.withResolvers<{ erro?: string }>();
    const { mudar } = desenhar({}, () => servidor.promise);
    await abrir();

    // Act: o ano pelo campo, o mês pelas setas e o dia
    await userEvent.clear(campoDoAno());
    await userEvent.type(campoDoAno(), "2024");
    for (let passo = 0; passo < 9; passo++) await userEvent.click(janela().getByRole("button", { name: "Mês anterior" }));
    await userEvent.click(dia("3 de março de 2024"));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Concluído · em 3 de março de 2024")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvando…" })).toHaveAttribute("aria-disabled", "true");
    expect(mudar).toHaveBeenCalledExactlyOnceWith("ol-OL893415W", "2024-03-03");

    // Act: o servidor grava
    servidor.resolve({});

    // Assert
    expect(await screen.findByText("Data mudada para 3 de março de 2024.")).toBeInTheDocument();
    expect(screen.getByText("Concluído · em 3 de março de 2024")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Mudar data" })).toBeInTheDocument();
  });

  it.each([
    ["recusou", async () => ({ erro: "Não deu para mudar a data agora. Tente de novo." })],
    ["ficou sem rede", async () => Promise.reject(new Error("sem rede"))],
  ])("mudarData_OServidor_%s_AvisaEVoltaParaADeAntes", async (_, resposta) => {
    // Arrange
    desenhar({ dataDoStatus: "2026-12-10" }, resposta);
    await abrir();

    // Act
    await userEvent.click(dia("16 de dezembro"));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para mudar a data agora. Tente de novo.");
    expect(await screen.findByText("Concluído · em 10 de dezembro")).toBeInTheDocument();
  });

  it("mudarData_OMesmoDiaOuCancelar_FechaSemGravar", async () => {
    // Arrange
    const { mudar } = desenhar();

    // Act
    await abrir();
    await userEvent.click(dia("17 de dezembro, hoje"));
    await abrir();
    await userEvent.click(janela().getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mudar).not.toHaveBeenCalled();
  });
});

describe("CalendarioDaData", () => {
  it("calendario_NoMesDeHoje_AmanhaNaoDaParaEscolherNemOMesSeguinte", async () => {
    // Arrange
    desenhar();

    // Act
    await abrir();

    // Assert
    expect(dia("17 de dezembro, hoje")).toBeEnabled();
    expect(dia("18 de dezembro")).toBeDisabled();
    expect(janela().getByRole("button", { name: "Próximo mês" })).toHaveAttribute("aria-disabled", "true");
    expect(janela().getByRole("button", { name: "Próximo ano" })).toHaveAttribute("aria-disabled", "true");
  });

  it("calendario_DiaPrimeiro_EscritoComoSeOuve", async () => {
    // Arrange
    desenhar();

    // Act
    await abrir();

    // Assert: quem fala com o computador diz o que está escrito no botão
    expect(dia("1º de dezembro")).toHaveTextContent(/^1º$/);
    expect(dia("2 de dezembro")).toHaveTextContent(/^2$/);
  });

  it("calendario_EmJaneiroDe1900_ComecaNoDia1ENaoVaiAntes", async () => {
    // Arrange
    const { mudar } = desenhar({ dataDoStatus: "1900-01-20" });
    await abrir();

    // Assert
    expect(janela().getByRole("button", { name: "Mês anterior" })).toHaveAttribute("aria-disabled", "true");
    expect(janela().getByRole("button", { name: "Ano anterior" })).toHaveAttribute("aria-disabled", "true");

    // Act
    await userEvent.click(dia("1º de janeiro de 1900"));

    // Assert
    expect(mudar).toHaveBeenCalledWith("ol-OL893415W", "1900-01-01");
  });

  it.each(["1899", "2027", "20"])("calendario_Ano%s_OCalendarioNaoSaiDoLugarEOCampoVolta", async (ano) => {
    // Arrange
    desenhar();
    await abrir();

    // Act
    await userEvent.clear(campoDoAno());
    await userEvent.type(campoDoAno(), ano);

    // Assert
    expect(campoDoAno()).toHaveValue(ano);
    expect(dia("17 de dezembro, hoje")).toBeInTheDocument();

    // Act
    await userEvent.tab();

    // Assert
    expect(campoDoAno()).toHaveValue("2026");
  });

  it("calendario_SetasDoTeclado_AndamPelosDiasEAtravessamOMes", async () => {
    // Arrange
    const { mudar } = desenhar({ dataDoStatus: "2026-12-02" });
    await abrir();
    dia("2 de dezembro").focus();

    // Act / Assert
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}");
    expect(dia("24 de novembro")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    expect(dia("2 de dezembro")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(mudar).toHaveBeenCalledWith("ol-OL893415W", "2026-12-03");
  });

  it("calendario_DataDeAmanhaDepoisDeViajar_AbreEmHoje", async () => {
    // Arrange: marcada num fuso adiantado, vista de São Paulo
    desenhar({ dataDoStatus: "2026-12-18" });

    // Act
    await abrir();

    // Assert: um dia só recebe o foco do Tab, e ele dá para escolher
    expect(dia("17 de dezembro, hoje")).toHaveAttribute("tabindex", "0");
  });
});
