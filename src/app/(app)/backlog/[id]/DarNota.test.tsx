import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RespostaDaMudanca } from "@/lib/backlog/acoes";
import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import { som } from "@/lib/som/som";
import { AvisoDeXpDaPagina, useXpDaFicha } from "./AvisoDeXp";
import { DarNota } from "./DarNota";

vi.mock("@/lib/backlog/acoes", () => ({ darNotaAoItem: vi.fn(), mudarStatusDoItem: vi.fn(), verDeNovoOItem: vi.fn(), desfazerVerDeNovoDoItem: vi.fn() }));

function grupo() {
  return within(screen.getByRole("group", { name: "Sua nota" }));
}

// Critérios em docs/features/ql-04-backlog.feature (regra da nota).
describe("DarNota", () => {
  it("darNota_SemNota_DezOpcoesDeMeiaACincoEstrelasNenhumaMarcada", () => {
    // Act
    render(<DarNota idNaFonte="igdb-1" nota={null} dar={vi.fn()} />);

    // Assert: de meia em meia, e sem uma opção "sem nota"
    const opcoes = grupo().getAllByRole("radio");
    expect(opcoes.map((opcao) => opcao.closest("label")?.textContent)).toEqual([
      "meia estrela",
      "1 estrela",
      "1 estrela e meia",
      "2 estrelas",
      "2 estrelas e meia",
      "3 estrelas",
      "3 estrelas e meia",
      "4 estrelas",
      "4 estrelas e meia",
      "5 estrelas",
    ]);
    expect(opcoes.filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0);
  });

  it("darNota_Com9_QuatroEstrelasEMeiaMarcada", () => {
    // Act
    render(<DarNota idNaFonte="igdb-1" nota={9} dar={vi.fn()} />);

    // Assert
    expect(grupo().getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
  });

  it("darNota_TrocaDe3Para4Estrelas_GravaANota8", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="igdb-1" nota={6} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas" }));

    // Assert
    expect(dar).toHaveBeenCalledWith("igdb-1", 8);
  });

});

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature: o número, o "Salvando…" e a falha.
// O React junta as transições assíncronas abertas: uma gravação que nunca termina deixaria os
// próximos testes "salvando". Cada teste solta as suas no fim.
const pendentes: (() => void)[] = [];
afterEach(() => pendentes.splice(0).forEach((terminar) => terminar()));

describe("DarNota, salvar a nota", () => {
  it("darNota_SemNota_OpcionalComOXpDaPrimeira", () => {
    // Act
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={vi.fn()} />);

    // Assert
    expect(screen.getByText("Opcional · a primeira nota dá +200 XP")).toBeInTheDocument();
  });

  it("darNota_Escolhe4EMeia_ONumeroAoLadoESalvandoAteConfirmar", async () => {
    // Arrange: o servidor ainda não respondeu
    const dar = vi.fn(() => new Promise<RespostaDaMudanca>((terminar) => pendentes.push(() => terminar({}))));
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(dar).toHaveBeenCalledWith("tmdb-filme-603", 9);
    expect(screen.getByText("4,5")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Salvando…");
  });

  it("darNota_PrimeiraNotaGravada_NotaSalvaEMais200Xp", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({ xp: { antes: 500, depois: 700 } });
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert: o XP aparece junto da nota, e não no aviso do fim da página
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Nota salva+200 XP"));
  });

  it("darNota_LogoDepoisDeConcluir_OXpVaiParaABarraDaComemoracao", async () => {
    // Arrange: a ficha de um filme concluído agora, de 3.700 para 4.200 XP
    const dar = vi.fn().mockResolvedValue({ xp: { antes: 4200, depois: 4400 } });
    function FilmeConcluidoAgora() {
      const { conclusao, mostrarConclusao } = useXpDaFicha();
      useEffect(() => mostrarConclusao({ antes: 3700, depois: 4200 }), [mostrarConclusao]);
      return <p>{conclusao?.nota ? `barra em ${conclusao.nota.depois}` : "sem a nota"}</p>;
    }
    render(
      <AvisoDeXpDaPagina>
        <FilmeConcluidoAgora />
        <DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />
      </AvisoDeXpDaPagina>,
    );
    expect(screen.getByText("sem a nota")).toBeInTheDocument();

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(await screen.findByText("barra em 4400")).toBeInTheDocument();
  });

  it("darNota_TecladoComOMouseParadoNasEstrelas_ONumeroEhODaEscolhida", async () => {
    // Arrange: o mouse ficou em cima de 2 estrelas, e a prévia mostra o número delas
    const dar = vi.fn(() => new Promise<RespostaDaMudanca>((terminar) => pendentes.push(() => terminar({}))));
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    fireEvent.mouseEnter(grupo().getByRole("radio", { name: "2 estrelas" }).closest("label")!);
    expect(screen.getByText("2")).toBeInTheDocument();

    // Act: a escolha vem pelo teclado, que marca o rádio sem mexer no mouse
    fireEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(await screen.findByText("4,5")).toBeInTheDocument();
  });

  // A telinha diz tudo numa frase só (QL-06): o aviso da nota por baixo não fala junto.
  it("darNota_ANotaDescobreUmaConquista_SoOXpDaNota", async () => {
    // Arrange: 200 da nota e 1.000 da conquista, com o nível 2 no meio
    const obras = [{ midia: "filme", titulo: "Farol de Zinco" }];
    const descobertas = [{ id: "1", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum", xp: 1000, obras }];
    const dar = vi.fn().mockResolvedValue({ xp: { antes: 500, depois: 1700, descobertas } });
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/^Nota salva\+200 XP$/));
  });

  it("darNota_TrocaANota_NotaSalvaSemXp", async () => {
    // Arrange: trocar a nota não muda o XP
    const dar = vi.fn().mockResolvedValue({ xp: { antes: 700, depois: 700 } });
    const { rerender } = render(<DarNota idNaFonte="tmdb-filme-603" nota={9} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas" }));

    // Assert
    expect(dar).toHaveBeenCalledWith("tmdb-filme-603", 8);
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/^Nota salva$/));
    // No app, o revalidatePath traz a nota gravada; aqui, a ficha é desenhada de novo.
    rerender(<DarNota idNaFonte="tmdb-filme-603" nota={8} dar={dar} />);
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("darNota_ServidorNaoGravou_AvisaEMantemA4EMeiaParaTentarDeNovo", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({ erro: "Não deu para salvar a nota agora. Tente de novo." });
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert: a escolha continua na tela, com o botão de tentar de novo junto
    expect(await screen.findByText("Não deu para salvar a sua nota.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
    expect(grupo().getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
    expect(screen.getByText("4,5")).toBeInTheDocument();
  });

  it("darNota_SemRede_AvisaComoFalha", async () => {
    // Arrange: sem rede, a Server Action lança o erro em vez de responder
    const dar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(await screen.findByText("Não deu para salvar a sua nota.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
  });

  it("darNota_NotaNaoSalva_AVoltaDaFichaFica", async () => {
    // Arrange: a nota não grava (P3, a volta espera e fica na ficha)
    let responder: (resposta: RespostaDaMudanca) => void = () => {};
    const dar = vi.fn(() => new Promise<RespostaDaMudanca>((pronto) => (responder = pronto)));
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));
    const aCaminho = gravacoesDoBacklog.pendente();
    const espera = gravacoesDoBacklog.esperar();
    responder({ erro: "Não deu para salvar a nota agora. Tente de novo." });
    const deuCerto = await espera;

    // Assert
    expect({ aCaminho, deuCerto }).toEqual({ aCaminho: true, deuCerto: false });
  });

  it("darNota_TentarNovamente_GravaAMesmaNota", async () => {
    // Arrange: a primeira tentativa falha, a segunda grava
    const dar = vi
      .fn()
      .mockResolvedValueOnce({ erro: "Não deu para salvar a nota agora. Tente de novo." })
      .mockResolvedValueOnce({ xp: { antes: 500, depois: 700 } });
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Act
    await userEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));

    // Assert
    expect(dar).toHaveBeenNthCalledWith(2, "tmdb-filme-603", 9);
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Nota salva+200 XP"));
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).not.toBeInTheDocument();
  });
});

// A regra "ganhar XP comemora sempre" de docs/features/ql-04-concluir-e-avaliar.feature, pedida pelo
// Renato em 16/12/2026: as estrelas respondem a cada toque, e não só logo depois de concluir.
describe("DarNota, o som das estrelas", () => {
  const estrelas = vi.spyOn(som, "estrelas");
  afterEach(() => estrelas.mockClear());

  it("darNota_ItemConcluidoHaTempos_AsEstrelasTocam", async () => {
    // Arrange: a ficha aberta já concluída, sem comemoração na tela
    render(<DarNota idNaFonte="tmdb-filme-603" nota={6} dar={vi.fn().mockResolvedValue({})} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert: a meia estrela também é uma estrela
    expect(estrelas).toHaveBeenCalledExactlyOnceWith(5);
  });

  it("darNota_MesmaNotaComOMouse_TocamSemGravarDeNovo", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={9} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(estrelas).toHaveBeenCalledExactlyOnceWith(5);
    expect(dar).not.toHaveBeenCalled();
  });

  it("darNota_MesmaNotaComODedo_TocamSemGravarDeNovo", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={9} dar={dar} />);
    const noDedo = { pointerType: "touch", pointerId: 1, clientX: 305 };

    // Act
    fireEvent.pointerDown(faixa(), noDedo);
    fireEvent.pointerUp(faixa(), noDedo);

    // Assert
    expect(estrelas).toHaveBeenCalledExactlyOnceWith(5);
    expect(dar).not.toHaveBeenCalled();
  });

  it("darNota_NotaNaoSalvaTocadaDeNovoComOMouse_Grava", async () => {
    // Arrange: a nota falhou, e a estrela dela ficou marcada
    const dar = vi.fn().mockResolvedValueOnce({ erro: "Não deu para salvar a nota agora. Tente de novo." }).mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));
    await screen.findByRole("button", { name: "Tentar novamente" });

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(dar).toHaveBeenCalledTimes(2);
  });
});

// A faixa das estrelas tem 240 px (5 estrelas de 48 px): cada metade tem 24 px.
function faixa() {
  const elemento = document.querySelector(".dar-nota-estrelas") as HTMLElement;
  elemento.getBoundingClientRect = () => ({ left: 100, width: 240, top: 0, height: 48, right: 340, bottom: 48, x: 100, y: 0, toJSON: () => ({}) });
  return elemento;
}

// Critério "Meia estrela com o dedo" em docs/features/ql-04-concluir-e-avaliar.feature.
describe("DarNota, com o dedo", () => {
  it("darNota_DeslizaAteAMetadeDaQuinta_ONumeroAcompanhaESoltarGrava4EMeia", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    const estrelas = faixa();

    // Act: o dedo entra na primeira estrela e desliza até a metade esquerda da quinta
    fireEvent.pointerDown(estrelas, { pointerType: "touch", pointerId: 1, clientX: 110 });
    fireEvent.pointerMove(estrelas, { pointerType: "touch", pointerId: 1, clientX: 240 });
    const noMeio = screen.getByText("3");
    fireEvent.pointerMove(estrelas, { pointerType: "touch", pointerId: 1, clientX: 310 });
    const noFim = screen.getByText("4,5");
    fireEvent.pointerUp(estrelas, { pointerType: "touch", pointerId: 1, clientX: 310 });

    // Assert: o número acompanhou o dedo, e só o soltar gravou
    expect(noMeio).toBeTruthy();
    expect(noFim).toBeTruthy();
    expect(dar).toHaveBeenCalledTimes(1);
    expect(dar).toHaveBeenCalledWith("tmdb-filme-603", 9);
  });

  it("darNota_UmToqueNaMetadeEsquerdaDaQuinta_Grava4EMeia", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    const estrelas = faixa();

    // Act
    fireEvent.pointerDown(estrelas, { pointerType: "touch", pointerId: 1, clientX: 305 });
    fireEvent.pointerUp(estrelas, { pointerType: "touch", pointerId: 1, clientX: 305 });

    // Assert
    expect(dar).toHaveBeenCalledWith("tmdb-filme-603", 9);
  });

  it("darNota_ODedoViraRolagem_NaoGrava", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    const estrelas = faixa();

    // Act: o navegador cancela o toque quando a pessoa rola a página
    fireEvent.pointerDown(estrelas, { pointerType: "touch", pointerId: 1, clientX: 305 });
    fireEvent.pointerCancel(estrelas, { pointerType: "touch", pointerId: 1 });

    // Assert
    expect(dar).not.toHaveBeenCalled();
    expect(screen.queryByText("4,5")).not.toBeInTheDocument();
  });

  it("darNota_OCliqueDepoisDeSoltar_NaoGravaDeNovo", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    const estrelas = faixa();

    // Act: depois de soltar o dedo, o navegador ainda manda o clique no rádio de baixo
    fireEvent.pointerDown(estrelas, { pointerType: "touch", pointerId: 1, clientX: 305 });
    fireEvent.pointerUp(estrelas, { pointerType: "touch", pointerId: 1, clientX: 305 });
    fireEvent.click(grupo().getByRole("radio", { name: "4 estrelas e meia" }));

    // Assert
    expect(dar).toHaveBeenCalledTimes(1);
  });

  it("darNota_Mouse_NaoUsaAFaixa", () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="tmdb-filme-603" nota={null} dar={dar} />);
    const estrelas = faixa();

    // Act: o mouse clica no rádio da metade, e não grava pela faixa
    fireEvent.pointerDown(estrelas, { pointerType: "mouse", pointerId: 1, clientX: 305 });
    fireEvent.pointerUp(estrelas, { pointerType: "mouse", pointerId: 1, clientX: 305 });

    // Assert
    expect(dar).not.toHaveBeenCalled();
  });
});
