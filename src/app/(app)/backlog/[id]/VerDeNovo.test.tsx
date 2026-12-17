import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RespostaDeRever } from "@/lib/backlog/acoes";
import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import type { Midia } from "@/lib/busca/resultado";
import * as audio from "@/lib/som/som";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { VerDeNovo } from "./VerDeNovo";

vi.mock("@/lib/backlog/acoes", () => ({ verDeNovoOItem: vi.fn(), desfazerVerDeNovoDoItem: vi.fn() }));
vi.mock("@/lib/som/som", async (original) => ({ ...(await original<typeof import("@/lib/som/som")>()), liberarOSom: vi.fn() }));

const SEM_XP = { antes: 800, depois: 800, quests: [], metas: [], descobertas: [] };
const NOVA: RespostaDeRever = { sessao: { nova: true, dia: "2026-08-12", xp: SEM_XP } };
const JA_ESTAVA: RespostaDeRever = { sessao: { nova: false, dia: "2026-08-12", xp: SEM_XP } };

/** O botão dentro do aviso de XP da página, como no app, com o servidor de mentira. */
function desenhar(respostas: RespostaDeRever[] = [NOVA], midia: Midia = "filme") {
  const rever = vi.fn<(id: string) => Promise<RespostaDeRever>>();
  respostas.forEach((resposta) => rever.mockResolvedValueOnce(resposta));
  const desfazer = vi.fn<(id: string, dia: string) => Promise<{ erro?: string }>>().mockResolvedValue({});
  render(
    <AvisoDeXpDaPagina>
      <VerDeNovo item={{ id: "tmdb-filme-990000003", midia }} rever={rever} desfazer={desfazer} />
    </AvisoDeXpDaPagina>,
  );
  return { rever, desfazer };
}

const botao = () => screen.getByRole("button", { name: "Assisti de novo" });
const oDesfazer = () => screen.queryByRole("button", { name: "Desfazer" });

// Critérios em docs/features/ql-06-conquistas.feature, regra ""Assisti de novo" registra uma nova
// sessão". Descobrir uma conquista por aqui é uma linha de comemorar-sempre.test.tsx.
describe("VerDeNovo", () => {
  beforeEach(() => vi.mocked(audio.liberarOSom).mockClear());

  it.each<[Midia, string]>([
    ["filme", "Assisti de novo"],
    ["serie", "Assisti de novo"],
    ["livro", "Li de novo"],
    ["jogo", "Joguei de novo"],
  ])("verDeNovo_%s_OVerboDaMidia", (midia, rotulo) => {
    // Act
    desenhar([], midia);

    // Assert
    expect(screen.getByRole("button", { name: rotulo })).toBeInTheDocument();
  });

  it("verDeNovo_NumDiaComum_RegistraComDesfazerESemComemorar", async () => {
    // Arrange
    const { rever } = desenhar();

    // Act
    await userEvent.click(botao());

    // Assert: o leitor de tela ouve o aviso, e o foco não sai do lugar
    expect((await screen.findByText("A sessão de hoje foi registrada.")).closest("[role=status]")).toBeInTheDocument();
    expect(rever).toHaveBeenCalledExactlyOnceWith("tmdb-filme-990000003");
    expect(oDesfazer()).toBeInTheDocument();
    expect(document.querySelector(".comemoracao")).not.toBeInTheDocument();
    expect(botao()).toHaveFocus();
  });

  it("verDeNovo_HojeJaTinhaUmaSessao_AvisaSemDesfazer", async () => {
    // Arrange
    desenhar([JA_ESTAVA]);

    // Act
    await userEvent.click(botao());

    // Assert: a de hoje pode ser a da conclusão, que não se desfaz por aqui
    expect(await screen.findByText("A sessão de hoje já está registrada.")).toBeInTheDocument();
    expect(oDesfazer()).not.toBeInTheDocument();
  });

  it("verDeNovo_OutroToqueDepoisDeRegistrar_OAvisoMudaEODesfazerContinua", async () => {
    // Arrange
    const { desfazer } = desenhar([NOVA, JA_ESTAVA]);
    await userEvent.click(botao());
    await screen.findByText("A sessão de hoje foi registrada.");

    // Act
    await userEvent.click(botao());
    await screen.findByText("A sessão de hoje já está registrada.");
    await userEvent.click(oDesfazer()!);

    // Assert
    expect(desfazer).toHaveBeenCalledExactlyOnceWith("tmdb-filme-990000003", "2026-08-12");
  });

  // A ficha ficou aberta de um dia para o outro, e a sessão de hoje foi registrada em outra aba.
  it("verDeNovo_OutroDiaJaRegistradoEmOutraAba_ODesfazerDeOntemSai", async () => {
    // Arrange
    desenhar([NOVA, { sessao: { ...JA_ESTAVA.sessao!, dia: "2026-08-13" } }]);
    await userEvent.click(botao());
    await screen.findByText("A sessão de hoje foi registrada.");

    // Act
    await userEvent.click(botao());

    // Assert: desfazer tiraria a sessão de ontem
    await screen.findByText("A sessão de hoje já está registrada.");
    expect(oDesfazer()).not.toBeInTheDocument();
  });

  it("verDeNovo_DoisToquesSeguidos_UmPedidoSo", async () => {
    // Arrange
    const { rever } = desenhar([]);
    let responder!: (resposta: RespostaDeRever) => void;
    rever.mockReturnValueOnce(new Promise((resolver) => (responder = resolver)));

    // Act
    await userEvent.click(botao());
    await userEvent.click(botao());

    // Assert: e a volta da ficha espera por ele (P3)
    expect(rever).toHaveBeenCalledTimes(1);
    expect(botao()).toHaveAttribute("aria-disabled", "true");
    expect(gravacoesDoBacklog.pendente()).toBe(true);
    await act(async () => responder(NOVA));
    expect(botao()).not.toHaveAttribute("aria-disabled");
    expect(gravacoesDoBacklog.pendente()).toBe(false);
  });

  it("verDeNovo_Descobre_SoATelinhaSemAvisoDeSessaoNemConta", async () => {
    // Arrange
    const obras = [{ midia: "filme" as const, titulo: "Farol de Sal" }];
    const descobertas = [{ id: "1", nome: "Luz Acesa", frase: "Era pra ser só mais uma noite de agosto.", raridade: "incomum" as const, xp: 500, obras }];
    desenhar([{ sessao: { nova: true, dia: "2026-08-12", xp: { ...SEM_XP, depois: 1300, descobertas } } }]);

    // Act
    await userEvent.click(botao());

    // Assert: a telinha já mostra os 500 XP, então não repete a soma
    const telinha = await screen.findByRole("dialog", { name: "Conquista desbloqueada Luz Acesa" });
    expect(telinha).not.toHaveTextContent("no total");
    expect(screen.getByRole("heading", { name: "Filme assistido de novo" })).toBeInTheDocument();
    expect(document.querySelector(".aviso-de-registro")).not.toBeInTheDocument();
  });

  it("desfazer_ASessaoDeHoje_OAvisoMudaEOFocoVoltaAoBotao", async () => {
    // Arrange
    desenhar();
    await userEvent.click(botao());
    await screen.findByText("A sessão de hoje foi registrada.");

    // Act
    await userEvent.click(oDesfazer()!);

    // Assert
    expect(await screen.findByText("Sessão desfeita.")).toBeInTheDocument();
    expect(oDesfazer()).not.toBeInTheDocument();
    expect(botao()).toHaveFocus();
  });

  it.each<[string, () => Promise<{ erro?: string }>]>([
    ["OServidorRecusa", async () => ({ erro: "Não deu para desfazer agora. Tente de novo." })],
    ["SemRede", async () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("desfazer_%s_OErroEODesfazerContinua", async (_cenario, falhar) => {
    // Arrange
    const { desfazer } = desenhar();
    desfazer.mockImplementationOnce(falhar);
    await userEvent.click(botao());
    await screen.findByText("A sessão de hoje foi registrada.");

    // Act
    await userEvent.click(oDesfazer()!);

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para desfazer agora. Tente de novo.");
    expect(oDesfazer()).toBeInTheDocument();
  });

  it.each<[string, () => Promise<RespostaDeRever>]>([
    ["OServidorRecusa", async () => ({ erro: "Não deu para registrar agora. Tente de novo." })],
    ["SemRede", async () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("verDeNovo_%s_OErroENenhumAviso", async (_cenario, falhar) => {
    // Arrange
    const { rever } = desenhar([]);
    rever.mockImplementationOnce(falhar);

    // Act
    await userEvent.click(botao());

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para registrar agora. Tente de novo.");
    expect(document.querySelector(".aviso-de-registro")).not.toBeInTheDocument();
  });

  // O celular só libera o som dentro do toque: esperar a resposta do servidor seria tarde demais.
  it("verDeNovo_OToque_LiberaOSomAntesDeOServidorResponder", async () => {
    // Arrange
    const { rever } = desenhar();

    // Act
    await userEvent.click(botao());

    // Assert
    await waitFor(() => expect(rever).toHaveBeenCalled());
    expect(vi.mocked(audio.liberarOSom).mock.invocationCallOrder[0]).toBeLessThan(rever.mock.invocationCallOrder[0]);
  });
});
