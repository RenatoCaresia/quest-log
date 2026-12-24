import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";
import { Progresso } from "./Progresso";

vi.mock("@/lib/backlog/acoes", () => ({
  registrarPaginaDoItem: vi.fn(),
  registrarEpisodioDoItem: vi.fn(),
  maisUmEpisodioDoItem: vi.fn(async () => ({})),
  voltarOProgressoDoItem: vi.fn(),
  mudarStatusDoItem: vi.fn(),
  darNotaAoItem: vi.fn(),
  verDeNovoOItem: vi.fn(),
  desfazerVerDeNovoDoItem: vi.fn(),
}));

const RUPTURA: ProgressoDoItem = { midia: "serie", onde: { temporada: 2, episodio: 9 }, episodios: [9, 10] };
const DUNA: ProgressoDoItem = { midia: "livro", pagina: 351, totalDePaginas: 352 };

/** O progresso e o botão de concluir na mesma ficha, como no app. */
function desenharAFicha(progresso: ProgressoDoItem) {
  const titulo = progresso.midia === "serie" ? "Ruptura" : "Duna";
  const item = { id: "tmdb-serie-95396", midia: progresso.midia, titulo, status: "em_andamento", nota: null, progresso } as const;
  render(
    <AvisoDeXpDaPagina>
      <Progresso item={item} status={null} />
      <ConcluirEAvaliar item={item} />
    </AvisoDeXpDaPagina>,
  );
}

const tocar = (nome: string) => userEvent.click(screen.getByRole("button", { name: nome }));
const confirmar = () => screen.getAllByRole("button", { name: "Confirmar +1.500 XP" });

// Bug achado pelo Renato no iPhone em 24/12/2026: as duas perguntas ficavam abertas, com dois "Confirmar".
// Critérios em docs/features/ql-04-concluir-e-avaliar.feature.
describe("a ficha pergunta uma coisa de cada vez", () => {
  it("concluir_PerguntaAbertaEOUltimoEpisodio_FicaSoADoEpisodio", async () => {
    // Arrange
    desenharAFicha(RUPTURA);
    await tocar("Marcar como assistida");

    // Act
    await tocar("Marcar T2 E10 como visto");

    // Assert
    expect(confirmar()).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "T2 E10 é o último episódio. Terminou?" })).toHaveFocus();
    expect(screen.queryByRole("heading", { name: "Marcar Ruptura como assistida?" })).not.toBeInTheDocument();
  });

  it("concluir_PerguntaDaUltimaPagina_OBotaoDeConcluirEspera", async () => {
    // Arrange
    desenharAFicha(DUNA);
    await tocar("Avançar 1 página");

    // Act
    await tocar("Salvar página 352");

    // Assert: a pergunta do fim já conclui, e outro botão ao lado dela abriria a segunda
    expect(confirmar()).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Marcar como lido" })).not.toBeInTheDocument();
  });

  it("concluir_PerguntaAbertaEUmEpisodioComum_APerguntaContinua", async () => {
    // Arrange
    desenharAFicha({ ...RUPTURA, onde: { temporada: 2, episodio: 3 } });
    await tocar("Marcar como assistida");

    // Act
    await tocar("Marcar T2 E4 como visto");

    // Assert
    expect(await screen.findByText("T2 E4 marcado como visto.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Marcar Ruptura como assistida?" })).toBeInTheDocument();
  });

  it("concluir_SoMarcarOEpisodio_OBotaoVoltaFechado", async () => {
    // Arrange
    desenharAFicha(RUPTURA);
    await tocar("Marcar como assistida");
    await tocar("Marcar T2 E10 como visto");

    // Act
    await tocar("Só marcar o episódio");

    // Assert
    expect(await screen.findByRole("button", { name: "Marcar como assistida" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar +1.500 XP" })).not.toBeInTheDocument();
  });
});
