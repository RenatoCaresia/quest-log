import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { progressoDoCard, textoDaBarra, textoDoProgresso } from "./tela";

const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const serie = (onde: { temporada: number; episodio: number } | null): ProgressoDoItem => ({ midia: "serie", onde, episodios: [10, 8] });

// Critérios em docs/features/ql-10-progresso.feature.
describe("textoDoProgresso", () => {
  it.each<[string, ProgressoDoItem, string]>([
    ["LivroComOTotal_PaginaDeTotal", livro(120, 352), "página 120 de 352"],
    ["LivroSemOTotal_SoAPagina", livro(40, null), "página 40"],
    ["LivroSemPagina_NenhumaPagina", livro(null, 352), "Nenhuma página registrada"],
    ["TotalComMilhar_ComPonto", livro(120, 10_000), "página 120 de 10.000"],
    ["Serie_TemporadaEEpisodio", serie({ temporada: 2, episodio: 5 }), "T2 · E5"],
    ["SerieSemProgresso_NenhumEpisodio", serie(null), "Nenhum episódio marcado"],
  ])("textoDoProgresso_%s", (_cenario, progresso, esperado) => {
    // Act
    const texto = textoDoProgresso(progresso);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("textoDaBarra", () => {
  it("textoDaBarra_34_ComOPorcento", () => {
    // Act
    const texto = textoDaBarra(34);

    // Assert
    expect(texto).toBe("34%");
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("o card da lista do Backlog mostra o progresso").
describe("progressoDoCard", () => {
  it.each<[string, StatusDoItem, ProgressoDoItem | null, boolean]>([
    ["LivroLendo_Mostra", "em_andamento", livro(120, 352), true],
    ["LivroLendoSemOTotal_Mostra", "em_andamento", livro(40, null), true],
    ["SerieAssistindo_Mostra", "em_andamento", serie({ temporada: 2, episodio: 5 }), true],
    ["LivroPausado_Mostra", "pausado", livro(120, 352), true],
    ["LivroAbandonado_Mostra", "abandonado", livro(120, 352), true],
    ["LivroEmQuero_NaoMostra", "quero", livro(120, 352), false],
    ["LivroConcluido_NaoMostra", "concluido", livro(352, 352), false],
    ["LivroSemNenhumaPagina_NaoMostra", "em_andamento", livro(null, 352), false],
    ["SerieSemNenhumEpisodio_NaoMostra", "em_andamento", serie(null), false],
    ["FilmeOuJogo_NaoMostra", "em_andamento", null, false],
  ])("progressoDoCard_%s", (_cenario, status, progresso, mostra) => {
    // Act
    const doCard = progressoDoCard({ status, progresso });

    // Assert
    expect(doCard).toBe(mostra ? progresso : null);
  });
});
