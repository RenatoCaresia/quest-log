import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { statusPorMidia } from "@/domain/perfil/trajetoria";
import type { Midia } from "@/lib/busca/resultado";
import type { ObraDaTrajetoria, TrajetoriaDeQuemEntrou } from "@/lib/perfil/servidor";
import { Trajetoria } from "./Trajetoria";

// Critérios em docs/features/ql-13-perfil.feature, fatia 5.

let quantas = 0;
const obra = (titulo: string, midia: Midia, dia: string, nota: number | null = null): ObraDaTrajetoria => ({ id: `obra-${(quantas += 1)}`, titulo, midia, dia, nota, capa: null });

/** As conclusões de "Desde sempre", no Gherkin, com 120 episódios e 2.400 páginas. */
const DO_CENARIO = [
  obra("Aftersun", "filme", "2026-02-01", 9),
  obra("Duna", "livro", "2026-01-20", 10),
  obra("Emma", "livro", "2026-01-10", 8),
  obra("Persona", "filme", "2024-12-31", 8),
  obra("Alien", "filme", "2024-05-02", 6),
  obra("Dark", "serie", "2024-04-02"),
  obra("Hades", "jogo", "2024-01-01", 7),
];

const trajetoria = (obras: ObraDaTrajetoria[], novo: Partial<TrajetoriaDeQuemEntrou> = {}): TrajetoriaDeQuemEntrou => ({
  hoje: "2026-11-22",
  obras: [...obras].sort((uma, outra) => outra.dia.localeCompare(uma.dia)),
  status: statusPorMidia(obras.map(({ midia }) => ({ midia, status: "concluido" }))),
  progresso: [{ ano: 2026, paginas: 2400, episodios: 120 }],
  ...novo,
});

function abrir(obras: ObraDaTrajetoria[], novo?: Partial<TrajetoriaDeQuemEntrou>) {
  const usuario = userEvent.setup();
  const { rerender } = render(<Trajetoria trajetoria={trajetoria(obras, novo)} />);
  return { usuario, chegar: (outras: ObraDaTrajetoria[]) => rerender(<Trajetoria trajetoria={trajetoria(outras)} />) };
}

const periodo = (nome: string) => within(screen.getByRole("group", { name: "Período" })).getByRole("button", { name: nome });
const midia = (nome: string) => within(screen.getByRole("group", { name: "Mídia" })).getByRole("button", { name: new RegExp(`^${nome}`) });
const mes = (nome: string) => screen.getByRole("button", { name: new RegExp(`^${nome}:`) });
const capas = () => screen.queryAllByRole("link").map((capa) => capa.textContent);
const anos = () => screen.getAllByRole("group", { name: /^Conclusões de/ }).map((ano) => ano.getAttribute("aria-label"));

describe("Trajetoria", () => {
  it("Trajetoria_DesdeSempre_MostraOTotalEOsNumerosDeCadaMidia", () => {
    // Act
    abrir(DO_CENARIO);

    // Assert
    expect(periodo("Desde sempre")).toHaveAttribute("aria-pressed", "true");
    expect(midia("Tudo")).toHaveAttribute("aria-pressed", "true");
    expect(midia("Tudo")).toHaveTextContent("Tudo 7 obras concluídas nota média 4,0");
    expect(midia("Filmes")).toHaveTextContent("Filmes 3 1 em 2026 nota média 3,8");
    expect(midia("Séries")).toHaveTextContent("Séries 1 120 episódios sem nota");
    expect(midia("Livros")).toHaveTextContent("Livros 2 2.400 páginas nota média 4,5");
    expect(midia("Jogos")).toHaveTextContent("Jogos 1 0 em 2026 nota média 3,5");
  });

  it("Trajetoria_UmAno_OsTotaisEAsFitasSaoSoDele", async () => {
    // Arrange
    const { usuario } = abrir(DO_CENARIO);

    // Act
    await usuario.click(periodo("2024"));

    // Assert
    expect(anos()).toEqual(["Conclusões de 2024"]);
    expect(midia("Tudo")).toHaveTextContent("Tudo 4 obras concluídas nota média 3,5");
    expect(midia("Filmes")).toHaveTextContent("Filmes 2 assistidos nota média 3,5");
    expect(midia("Livros")).toHaveTextContent("Livros 0 sem páginas registradas sem nota");
    expect(capas()).toEqual(["Persona★, nota 4"]);
  });

  it("Trajetoria_OsAnos_SoOsQueTemConclusoes", () => {
    // Act
    abrir([obra("Alien", "filme", "1998-07-01"), ...DO_CENARIO]);

    // Assert
    const botoes = within(screen.getByRole("group", { name: "Período" })).getAllByRole("button");
    expect(botoes.map((botao) => botao.textContent)).toEqual(["Desde sempre", "2026", "2024", "1998"]);
  });

  it("Trajetoria_EscolherUmaMidia_ApagaAsOutrasFitasEFiltraOMes", async () => {
    // Arrange
    const { usuario } = abrir([obra("Alien", "filme", "2024-03-03"), obra("Aftersun", "filme", "2024-03-10"), obra("Duna", "livro", "2024-03-20")]);
    const apagadas = () => mes("Março de 2024").querySelectorAll("[data-apagada]").length;

    // Act
    await usuario.click(midia("Filmes"));

    // Assert
    expect(mes("Março de 2024")).toHaveAccessibleName("Março de 2024: 2 filmes");
    expect(apagadas()).toBe(1);
    expect(capas()).toEqual(["Aftersun", "Alien"]);

    // Act: tocar de novo volta a mostrar todas
    await usuario.click(midia("Filmes"));

    // Assert
    expect(midia("Tudo")).toHaveAttribute("aria-pressed", "true");
    expect(apagadas()).toBe(0);
    expect(capas()).toHaveLength(3);
  });

  it("Trajetoria_UmMes_UmaFitaPorObraEOLeitorDeTelaOuveQuantas", () => {
    // Act
    abrir([obra("Alien", "filme", "2024-03-03"), obra("Aftersun", "filme", "2024-03-10"), obra("Duna", "livro", "2024-03-20")]);

    // Assert
    expect(mes("Março de 2024")).toHaveAccessibleName("Março de 2024: 2 filmes, 1 livro");
    expect(mes("Março de 2024").querySelectorAll("i")).toHaveLength(3);
  });

  it.each([
    [24, 24],
    [25, 1],
  ])("Trajetoria_UmMesCom%iFilmes_Desenha%iFitas", (quantos, fitas) => {
    // Act
    abrir(Array.from({ length: quantos }, (_, i) => obra(`Filme ${i}`, "filme", "2024-03-03")));

    // Assert
    expect(mes("Março de 2024").querySelectorAll("i")).toHaveLength(fitas);
    expect(mes("Março de 2024")).toHaveAccessibleName(`Março de 2024: ${quantos} filmes`);
  });

  it("Trajetoria_AoAbrir_OMesDaUltimaConclusaoJaVemAberto", () => {
    // Act
    abrir([obra("Alien", "filme", "2026-10-03", 9), obra("Duna", "livro", "2026-02-03")]);

    // Assert
    expect(mes("Outubro de 2026")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: "Outubro de 2026" })).toBeVisible();
    expect(screen.getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^\/backlog\/obra-\d+\?de=perfil$/));
    expect(capas()).toEqual(["Alien★, nota 4,5"]);
  });

  it("Trajetoria_UmMesVazio_AbreEAvisaEOQueNaoChegouNaoAbre", async () => {
    // Arrange: hoje é 22 de novembro de 2026
    const { usuario } = abrir(DO_CENARIO);

    // Act
    await usuario.click(mes("Maio de 2026"));

    // Assert
    expect(screen.getByText("Nenhuma obra neste mês")).toBeVisible();
    expect(mes("Novembro de 2026")).toBeEnabled();
    expect(mes("Dezembro de 2026")).toBeDisabled();
  });

  it.each([
    [12, null],
    [13, "Ver mais 1"],
    [60, "Ver mais 48"],
  ])("Trajetoria_UmMesCom%iObras_Mostra12EOBotao%s", (quantos, botao) => {
    // Act
    abrir(Array.from({ length: quantos }, (_, i) => obra(`Filme ${i}`, "filme", "2024-03-03")));

    // Assert
    expect(capas()).toHaveLength(12);
    expect(screen.queryByRole("button", { name: /^Ver mais \d/ })?.textContent ?? null).toBe(botao);
  });

  it("Trajetoria_VerMais_MostraORestoELevaOFocoParaAPrimeiraNova", async () => {
    // Arrange
    const { usuario } = abrir([
      ...Array.from({ length: 13 }, (_, i) => obra(`Filme ${i}`, "filme", "2024-03-03")),
      ...Array.from({ length: 13 }, (_, i) => obra(`Livro ${i}`, "livro", "2024-02-03")),
    ]);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Ver mais 1" }));

    // Assert
    expect(capas()).toHaveLength(13);
    expect(screen.getByRole("link", { name: "Filme 12" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: /^Ver mais \d/ })).not.toBeInTheDocument();

    // Act: outro mês começa com as 12 primeiras
    await usuario.click(mes("Fevereiro de 2024"));

    // Assert
    expect(capas()).toHaveLength(12);
  });

  it("Trajetoria_QuatroAnos_MostraOsTresMaisRecentesEOBotao", async () => {
    // Arrange
    const { usuario } = abrir([2026, 2025, 2024, 1998].map((ano) => obra(`De ${ano}`, "filme", `${ano}-01-10`)));
    expect(anos()).toEqual(["Conclusões de 2026", "Conclusões de 2025", "Conclusões de 2024"]);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Ver todos os anos" }));

    // Assert
    expect(anos()).toHaveLength(4);

    // Act: com 1998 aberto, voltar aos três mais recentes abre a última conclusão deles
    await usuario.click(mes("Janeiro de 1998"));
    await usuario.click(screen.getByRole("button", { name: "Ver só os 3 mais recentes" }));

    // Assert
    expect(anos()).toHaveLength(3);
    expect(capas()).toEqual(["De 2026"]);
  });

  it("Trajetoria_TresAnos_SemOBotao", () => {
    // Act
    abrir([2026, 2025, 2024].map((ano) => obra(`De ${ano}`, "filme", `${ano}-01-10`)));

    // Assert
    expect(anos()).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Ver todos os anos" })).not.toBeInTheDocument();
  });

  it("Trajetoria_VerMaisNumeros_AsNotasDoRecorteEOBacklogDeAgora", async () => {
    // Arrange
    const status = statusPorMidia([
      ...DO_CENARIO.map((cada) => ({ midia: cada.midia, status: "concluido" as const })),
      { midia: "filme", status: "quero" },
      { midia: "filme", status: "quero" },
      { midia: "livro", status: "pausado" },
    ]);
    const { usuario } = abrir([...DO_CENARIO, obra("Sem nota", "filme", "2026-03-01")], { status });
    await usuario.click(midia("Filmes"));
    await usuario.click(periodo("2026"));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Ver mais números" }));

    // Assert
    const notas = within(screen.getByRole("region", { name: "Suas notas" }));
    expect(notas.getByText("Filmes, em 2026 · 1 sem nota")).toBeVisible();
    expect(notas.getAllByRole("listitem")).toHaveLength(10);
    expect(notas.getByText("Nota 4,5: 1 obra")).toBeInTheDocument();
    expect(notas.getByText("Nota 4: 0 obras")).toBeInTheDocument();
    const agora = within(screen.getByRole("region", { name: "Seu backlog agora" }));
    expect(agora.getByText("Filmes, 5 obras")).toBeVisible();
    expect(agora.getAllByRole("listitem").map((linha) => linha.textContent)).toEqual(["Concluídas  3", "Em andamento  0", "Na lista  2", "Pausadas  0", "Abandonadas  0"]);
    expect(screen.queryByText(/gênero/i)).not.toBeInTheDocument();
  });

  it("Trajetoria_NenhumaConclusao_SoOConvite", () => {
    // Act
    abrir([]);

    // Assert
    expect(screen.getByRole("heading", { name: "Minha trajetória" })).toBeVisible();
    expect(screen.getByText("Cada obra que você concluir vira uma fita nesta estante, no mês em que ela terminou.")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("Trajetoria_OAnoEscolhidoFicouVazio_VoltaParaDesdeSempre", async () => {
    // Arrange
    const { usuario, chegar } = abrir(DO_CENARIO);
    await usuario.click(periodo("2024"));

    // Act: a pessoa desmarcou, na ficha, as conclusões de 2024
    chegar(DO_CENARIO.filter(({ dia }) => dia.startsWith("2026")));

    // Assert
    expect(periodo("Desde sempre")).toHaveAttribute("aria-pressed", "true");
    expect(anos()).toEqual(["Conclusões de 2026"]);
  });
});
