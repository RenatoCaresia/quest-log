import { describe, expect, it } from "vitest";
import { escolhaDaPagina, passoDaObra, type EscolhaDaPagina, type PassoDaObra } from "./passo";
import type { ProgressoDoItem } from "./progresso";

const serie = (temporada: number | null, episodio = 1, episodios: number[] = [10, 8]): ProgressoDoItem => ({
  midia: "serie",
  onde: temporada === null ? null : { temporada, episodio },
  episodios,
});
const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const marcar = (temporada: number, episodio: number): PassoDaObra => ({ tipo: "episodio", proximo: { temporada, episodio } });

describe("passoDaObra", () => {
  it.each<[string, ProgressoDoItem | null, PassoDaObra]>([
    ["SerieSemProgresso_MarcaOPrimeiro", serie(null), marcar(1, 1)],
    ["SerieSemProgressoNemEpisodios_MarcaOPrimeiro", serie(null, 1, []), marcar(1, 1)],
    ["FimDaTemporada_MarcaAProxima", serie(1, 10), marcar(2, 1)],
    ["DoisAntesDoFim_MarcaOPenultimo", serie(2, 6), marcar(2, 7)],
    ["UmAntesDoFim_TerminaNaFicha", serie(2, 7), { tipo: "terminar" }],
    ["NoUltimoEpisodio_TerminaNaFicha", serie(2, 8), { tipo: "terminar" }],
    ["SerieDeUmEpisodioSo_TerminaNaFicha", serie(null, 1, [1]), { tipo: "terminar" }],
    ["SerieSemOsEpisodiosDaFonte_AbreAFicha", serie(1, 3, []), { tipo: "ficha" }],
    ["Livro_MudaAPagina", livro(120, 605), { tipo: "pagina" }],
    ["LivroSemNada_MudaAPagina", livro(null, null), { tipo: "pagina" }],
    ["FilmeOuJogo_AbreAFicha", null, { tipo: "ficha" }],
  ])("passoDaObra_%s", (_nome, progresso, esperado) => {
    // Act
    const passo = passoDaObra(progresso);
    // Assert
    expect(passo).toEqual(esperado);
  });
});

describe("escolhaDaPagina", () => {
  it.each<[string, string, number | null, number | null, EscolhaDaPagina]>([
    ["PaginaSalva_NaoMudaNada", "590", 590, 605, "igual"],
    ["Zero_NaoExiste", "0", 590, 605, "nao-existe"],
    ["Primeira_Salva", "1", 590, 605, "salvar"],
    ["Penultima_Salva", "604", 590, 605, "salvar"],
    ["Ultima_TerminaNaFicha", "605", 590, 605, "terminar"],
    ["JaNaUltima_TerminaNaFicha", "605", 605, 605, "terminar"],
    ["DepoisDaUltima_NaoExiste", "606", 590, 605, "nao-existe"],
    ["CampoVazioComPagina_NaoExiste", "", 590, 605, "nao-existe"],
    ["CampoVazioSemPagina_NaoMudaNada", "", null, 605, "igual"],
    ["PrimeiroRegistro_Salva", "12", null, 605, "salvar"],
    ["SemTotalNoLimite_Salva", "10000", 40, null, "salvar"],
    ["SemTotalDepoisDoLimite_NaoExiste", "10001", 40, null, "nao-existe"],
  ])("escolhaDaPagina_%s", (_nome, digitada, pagina, totalDePaginas, esperado) => {
    // Act
    const escolha = escolhaDaPagina(digitada, { pagina, totalDePaginas });
    // Assert
    expect(escolha).toBe(esperado);
  });
});
