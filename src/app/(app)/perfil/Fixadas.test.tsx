import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ConquistaNaTela } from "@/lib/conquistas/tela";
import { Fixadas } from "./Fixadas";

vi.mock("./acoes", () => ({ guardarFixadas: vi.fn() }));

// docs/features/ql-13-perfil.feature, fatia 7. As conquistas são inventadas.
const conquista = (id: string, nome: string, raridade: ConquistaNaTela["raridade"] = "incomum"): ConquistaNaTela => ({
  id, nome, raridade, frase: `A frase de ${nome}.`, xp: "+500 XP", data: "3 de março", obras: [{ midia: "filme", titulo: "Farol de Zinco" }],
});
const QUATRO = [conquista("mare", "Maré Cheia"), conquista("luz", "Luz Acesa"), conquista("portas", "Três Portas", "rara"), conquista("farois", "Dois Faróis")];
const salvou = () => vi.fn(async () => ({ salvo: true as const }));

function desenhar(fixadas: string[] | null, guardar: (ids: string[]) => Promise<{ salvo: true } | { erro: string }> = salvou()) {
  render(<Fixadas conquistas={QUATRO} fixadas={fixadas} guardar={guardar} />);
}
const aVista = () => screen.queryAllByRole("listitem").map((item) => item.textContent);
const abrir = async (botao: string) => {
  await userEvent.click(screen.getByRole("button", { name: botao }));
  return within(screen.getByRole("dialog", { name: "Conquistas fixadas" }));
};

describe("Fixadas", () => {
  it("fixadas_Nenhuma_ConvidaAEscolher", () => {
    // Act
    desenhar([]);

    // Assert
    expect(screen.getByText("Escolha até três para deixar à vista.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fixar conquistas" })).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("fixadas_MarcarDuasESalvar_FicamNaOrdemEmQueForamMarcadas", async () => {
    // Arrange
    const guardar = salvou();
    desenhar([], guardar);
    const janela = await abrir("Fixar conquistas");

    // Act
    await userEvent.click(janela.getByRole("checkbox", { name: "Três Portas Rara" }));
    await userEvent.click(janela.getByRole("checkbox", { name: "Dois Faróis Incomum" }));
    expect(janela.getByRole("status")).toHaveTextContent("2 de 3 escolhidas");
    await userEvent.click(janela.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(guardar).toHaveBeenCalledWith(["portas", "farois"]);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(aVista()).toEqual(["Três Portas Rara", "Dois Faróis Incomum"]);
    expect(screen.getByRole("button", { name: "Trocar as fixadas" })).toBeInTheDocument();
  });

  it("fixadas_TocarNumaDelas_AbreODetalhe", async () => {
    // Arrange
    desenhar(["portas"]);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Três Portas Rara" }));

    // Assert
    const detalhe = within(screen.getByRole("dialog", { name: "Três Portas" }));
    expect(detalhe.getByText("A frase de Três Portas.")).toBeInTheDocument();
    expect(detalhe.getByText("Descoberta em 3 de março")).toBeInTheDocument();
  });

  it("fixadas_ComTresMarcadas_AQuartaEsperaUmaSair", async () => {
    // Arrange
    desenhar(["portas", "farois"]);
    const janela = await abrir("Trocar as fixadas");

    // Act + Assert
    await userEvent.click(janela.getByRole("checkbox", { name: /Luz Acesa/ }));
    expect(janela.getByRole("status")).toHaveTextContent("3 de 3 escolhidas");
    expect(janela.getByRole("checkbox", { name: /Maré Cheia/ })).toBeDisabled();
    await userEvent.click(janela.getByRole("checkbox", { name: /Dois Faróis/ }));
    expect(janela.getByRole("checkbox", { name: /Maré Cheia/ })).toBeEnabled();
  });

  it("fixadas_DesmarcarTodasESalvar_VoltaAoConvite", async () => {
    // Arrange
    desenhar(["portas"]);
    const janela = await abrir("Trocar as fixadas");

    // Act
    await userEvent.click(janela.getByRole("checkbox", { name: /Três Portas/ }));
    await userEvent.click(janela.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(await screen.findByRole("button", { name: "Fixar conquistas" })).toBeInTheDocument();
  });

  it("fixadas_Cancelar_NaoGravaNemMuda", async () => {
    // Arrange
    const guardar = salvou();
    desenhar(["portas"], guardar);
    const janela = await abrir("Trocar as fixadas");

    // Act
    await userEvent.click(janela.getByRole("checkbox", { name: /Luz Acesa/ }));
    await userEvent.click(janela.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(guardar).not.toHaveBeenCalled();
    expect(aVista()).toEqual(["Três Portas Rara"]);
  });

  it.each([
    ["SemInternet", () => Promise.reject(new Error("rede"))],
    ["OBancoRecusou", async () => ({ erro: "Não deu para salvar as fixadas agora. Tente de novo." })],
  ])("fixadas_%s_AJanelaFicaComOQueFoiMarcado", async (_, guardar) => {
    // Arrange
    desenhar(["portas"], guardar);
    const janela = await abrir("Trocar as fixadas");

    // Act
    await userEvent.click(janela.getByRole("checkbox", { name: /Luz Acesa/ }));
    await userEvent.click(janela.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(await janela.findByRole("alert")).toHaveTextContent("Não deu para salvar as fixadas agora. Tente de novo.");
    expect(janela.getByRole("checkbox", { name: /Luz Acesa/ })).toBeChecked();
    await userEvent.click(janela.getByRole("button", { name: "Cancelar" }));
    expect(aVista()).toEqual(["Três Portas Rara"]);
  });

  it("fixadas_FecharEnquantoSalvaEFalhar_AvisaNoPerfil", async () => {
    // Arrange
    let recusar = () => {};
    desenhar(["portas"], () => new Promise((_, rejeitar) => (recusar = () => rejeitar(new Error("rede")))));
    const janela = await abrir("Trocar as fixadas");
    await userEvent.click(janela.getByRole("button", { name: "Salvar" }));
    expect(janela.getByRole("button", { name: "Salvando…" })).toBeDisabled();

    // Act
    await userEvent.click(janela.getByRole("button", { name: "Cancelar" }));
    recusar();

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para salvar as fixadas agora. Tente de novo.");
  });

  it("fixadas_OBancoNaoRespondeu_AvisaENaoDeixaTrocar", () => {
    // Act
    desenhar(null);

    // Assert
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para abrir as fixadas agora. Recarregue a página.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
