import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ObraDoPerfil } from "@/lib/perfil/favoritos";
import { Favoritos } from "./Favoritos";

vi.mock("./acoes", () => ({ guardarFavoritos: vi.fn() }));

// Critérios em docs/features/ql-13-perfil.feature, fatia 2: "até seis obras, de qualquer mídia, na ordem que eu
// quiser" e "arrumar troca a ordem e tira, com o dedo, o mouse ou o teclado".

const obra = (id: string, titulo: string, extra: Partial<ObraDoPerfil> = {}): ObraDoPerfil => ({
  id,
  idNaFonte: `tmdb-${id}`,
  titulo,
  midia: "filme",
  capa: `https://image.tmdb.org/t/p/w342/${id}.jpg`,
  status: "concluido",
  coracao: false,
  ...extra,
});
const DUNA = obra("duna", "Duna", { midia: "livro", capa: null });
const MATRIX = obra("matrix", "Matrix", { coracao: true });
const RUPTURA = obra("ruptura", "Ruptura", { midia: "serie", status: "em_andamento", coracao: true });
const ORBITA = obra("orbita", "Órbita Zero", { midia: "jogo" });
const OBRAS = [DUNA, MATRIX, RUPTURA, ORBITA];

type Resposta = { salvo: true } | { erro: string };

function abrir({ favoritos = [] as ObraDoPerfil[], obras = OBRAS, resposta = { salvo: true } as Resposta, amigosVeem = false } = {}) {
  const usuario = userEvent.setup();
  const guardar = vi.fn<(ids: string[]) => Promise<Resposta>>(async () => resposta);
  render(<Favoritos favoritos={favoritos} obras={obras} amigosVeem={amigosVeem} guardar={guardar} />);
  const prateleira = () => screen.getByRole("region", { name: "Meus favoritos" });
  const naPrateleira = () => within(prateleira()).queryAllByRole("link").map((link) => link.textContent);
  return { usuario, guardar, prateleira, naPrateleira };
}

describe("Favoritos", () => {
  it("Favoritos_Prateleira_CadaCapaLevaAFichaComOTituloEAMidia", () => {
    // Arrange
    const favoritos = [MATRIX, DUNA];

    // Act
    const { naPrateleira } = abrir({ favoritos });

    // Assert
    expect(naPrateleira()).toEqual(["Matrix, Filme", "Duna, Livro"]);
    expect(screen.getByRole("link", { name: "Matrix, Filme" })).toHaveAttribute("href", "/backlog/tmdb-matrix?de=perfil");
    // Duna não tem capa: o símbolo da mídia fica no lugar.
    expect(screen.getByRole("link", { name: "Duna, Livro" }).querySelector("img")).toBeNull();
    expect(screen.getByRole("link", { name: "Matrix, Filme" }).querySelector("img")).not.toBeNull();
  });

  it.each([
    [0, "Escolher o primeiro"],
    [1, "Escolher mais um"],
    [3, "Escolher mais um"],
  ])("Favoritos_Com %i_OConviteDoPrimeiroLugarVazio", (quantos, convite) => {
    // Arrange
    const favoritos = OBRAS.slice(0, quantos);

    // Act
    const { prateleira } = abrir({ favoritos });

    // Assert
    const itens = within(prateleira()).getAllByRole("listitem");
    expect(within(itens[quantos]).getByRole("button", { name: convite })).toBeInTheDocument();
    expect(itens).toHaveLength(6);
  });

  it("Favoritos_Nenhum_ConvidaComOsSeisLugaresESemArrumar", () => {
    // Act
    abrir();

    // Assert
    expect(screen.getByText("Seis lugares para o que mais marcou você: filme, série, livro ou jogo.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Arrumar" })).not.toBeInTheDocument();
  });

  it("Favoritos_Seis_SemConvite", () => {
    // Arrange
    const seis = [...OBRAS, obra("farol", "Farol"), obra("vidro", "Vidro")];

    // Act
    abrir({ favoritos: seis, obras: seis });

    // Assert
    expect(screen.queryByRole("button", { name: /^Escolher/ })).not.toBeInTheDocument();
  });

  it("Favoritos_EscolherUm_MostraPrimeiroOsDoCoracaoSemOsQueJaEstao", async () => {
    // Arrange
    const { usuario } = abrir({ favoritos: [ORBITA] });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Escolher mais um" }));

    // Assert
    const janela = screen.getByRole("dialog", { name: "Escolher um favorito" });
    const grupo = (nome: string) => within(within(janela).getByRole("region", { name: nome })).getAllByRole("button").map((botao) => botao.getAttribute("aria-label"));
    expect(grupo("Com o coração")).toEqual(["Matrix, Filme", "Ruptura, Série"]);
    expect(grupo("Outras que você concluiu")).toEqual(["Duna, Livro"]);
  });

  it.each([
    ["orbita", ["Órbita Zero, Jogo"], null],
    ["xyz", [], "Nenhuma obra sua com “xyz”."],
  ])("Favoritos_Procurar %s_SoAsObrasComOTexto", async (termo, achadas, semNada) => {
    // Arrange
    const { usuario } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Escolher o primeiro" }));
    const janela = screen.getByRole("dialog", { name: "Escolher um favorito" });

    // Act
    await usuario.type(within(janela).getByRole("searchbox", { name: "Procurar entre as suas obras" }), termo);

    // Assert
    const botoes = within(janela)
      .queryAllByRole("button")
      .map((botao) => botao.getAttribute("aria-label") ?? botao.textContent)
      .filter((texto) => texto !== "Cancelar");
    expect(botoes).toEqual(achadas);
    if (semNada) expect(within(janela).getByText(semNada)).toBeInTheDocument();
  });

  it("Favoritos_SemObraParaEscolher_ExplicaELevaABusca", async () => {
    // Arrange
    const { usuario } = abrir({ obras: [] });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Escolher o primeiro" }));

    // Assert
    const janela = screen.getByRole("dialog", { name: "Escolher um favorito" });
    expect(within(janela).getByText("Seus favoritos saem das obras que você concluiu ou marcou com o coração.")).toBeInTheDocument();
    expect(within(janela).getByRole("link", { name: "Buscar uma obra" })).toHaveAttribute("href", "/busca");
  });

  it("Favoritos_Escolher_EntraNaHoraNoProximoLugarEGravaALista", async () => {
    // Arrange
    const { usuario, guardar, naPrateleira } = abrir({ favoritos: [DUNA, ORBITA] });
    await usuario.click(screen.getByRole("button", { name: "Escolher mais um" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Matrix, Filme" }));

    // Assert
    expect(naPrateleira()).toEqual(["Duna, Livro", "Órbita Zero, Jogo", "Matrix, Filme"]);
    expect(guardar).toHaveBeenCalledWith(["duna", "orbita", "matrix"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Favoritos_LevarComASeta_MudaAOrdemEAvisaOLugar", async () => {
    // Arrange
    const { usuario, guardar } = abrir({ favoritos: [MATRIX, DUNA, RUPTURA] });
    await usuario.click(screen.getByRole("button", { name: "Arrumar" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Levar Matrix para a direita" }));

    // Assert
    expect(guardar).toHaveBeenCalledWith(["duna", "matrix", "ruptura"]);
    expect(screen.getByRole("status")).toHaveTextContent("Matrix: lugar 2 de 3.");
    expect(screen.getByRole("button", { name: "Levar Duna para a esquerda" })).toBeDisabled();
  });

  it("Favoritos_Tirar_OsOutrosFicamSemBuraco", async () => {
    // Arrange
    const { usuario, guardar } = abrir({ favoritos: [MATRIX, DUNA, RUPTURA] });
    await usuario.click(screen.getByRole("button", { name: "Arrumar" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Tirar Duna dos favoritos" }));
    await usuario.click(screen.getByRole("button", { name: "Pronto" }));

    // Assert
    expect(guardar).toHaveBeenCalledWith(["matrix", "ruptura"]);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Matrix, Filme", "Ruptura, Série"]);
  });

  it("Favoritos_NaoDeuParaSalvar_APrateleiraVoltaEAvisa", async () => {
    // Arrange
    const { usuario, naPrateleira } = abrir({
      favoritos: [MATRIX, DUNA],
      resposta: { erro: "Não deu para salvar os favoritos agora. Tente de novo." },
    });
    await usuario.click(screen.getByRole("button", { name: "Arrumar" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Tirar Duna dos favoritos" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para salvar os favoritos agora. Tente de novo.");
    await usuario.click(screen.getByRole("button", { name: "Pronto" }));
    expect(naPrateleira()).toEqual(["Matrix, Filme", "Duna, Livro"]);
  });

  // "o Perfil conta que os amigos veem" (23/12/2026).
  it.each([
    ["um amigo vê e há um favorito", true, [MATRIX], true],
    ["um amigo vê, mas não há nenhum favorito", true, [], false],
    ["ninguém vê", false, [MATRIX], false],
  ])("Favoritos_Aviso_%s", (_, amigosVeem, favoritos, esperado) => {
    // Act
    abrir({ favoritos, amigosVeem });

    // Assert
    expect(Boolean(screen.queryByText(/Seus amigos veem esta prateleira\./))).toBe(esperado);
    const caminho = screen.queryByRole("link", { name: "Privacidade" });
    expect(caminho?.getAttribute("href") ?? null).toBe(esperado ? "/inicio/amigos?janela=privacidade" : null);
  });
});
