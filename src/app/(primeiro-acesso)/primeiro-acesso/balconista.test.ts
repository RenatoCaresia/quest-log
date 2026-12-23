import { beforeEach, expect, it, vi } from "vitest";
import { comecarIndicacao, prepararBalconista } from "./acoes";

const mocks = vi.hoisted(() => ({
  usuario: vi.fn(), guardar: vi.fn(), listar: vi.fn(), buscar: vi.fn(), mudar: vi.fn(), detalhes: vi.fn(),
}));
vi.mock("@/lib/supabase/servidor", () => ({
  criarClienteDoServidor: async () => ({ auth: { getUser: mocks.usuario, updateUser: mocks.guardar } }),
}));
vi.mock("@/lib/backlog/servidor", () => ({ listarBacklog: mocks.listar, buscarItem: mocks.buscar }));
vi.mock("@/lib/backlog/acoes", () => ({ mudarStatusPelaBusca: mocks.mudar }));
vi.mock("@/lib/backlog/detalhes-da-ficha", () => ({ consultarDetalhes: mocks.detalhes }));
vi.mock("../../(app)/backlog/[id]/NotaDoPublico", () => ({ ambienteDaNota: () => ({}) }));

const livro = { id: "ol-OL893415W", titulo: "Duna", midia: "livro", status: "quero" };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.usuario.mockResolvedValue({ data: { user: { user_metadata: {} } } });
  mocks.guardar.mockResolvedValue({ error: null });
});

it("prepararBalconista_FalhaNoCatalogo_IndicaSoDaListaEPreservaConvite", async () => {
  // Arrange
  mocks.listar.mockResolvedValue([livro, ...["pausado", "abandonado", "em_andamento", "concluido"].map(status => ({ id: status, status }))]);
  mocks.detalhes.mockRejectedValue(Error("Tempo esgotado"));
  // Act
  const resposta = await prepararBalconista();
  // Assert
  expect(resposta.obras?.map(o => o.id)).toEqual([livro.id]);
  expect(mocks.detalhes).toHaveBeenCalledTimes(1);
  expect(mocks.guardar).toHaveBeenCalledWith({ data: { pulou_primeiro_acesso: true } });
});

it("prepararBalconista_EntrouDeNovo_NaoRepeteAIndicacao", async () => {
  mocks.usuario.mockResolvedValue({ data: { user: { user_metadata: { pulou_primeiro_acesso: true } } } });
  expect(await prepararBalconista()).toEqual({});
  expect(mocks.listar).not.toHaveBeenCalled();
});

it("prepararBalconista_ListaVazia_SegueSemIndicar", async () => {
  mocks.listar.mockResolvedValue([]);
  expect(await prepararBalconista()).toEqual({});
  expect(mocks.detalhes).not.toHaveBeenCalled();
});

it("comecarIndicacao_ObraAlteradaEmOutraAba_NaoSobrescreve", async () => {
  mocks.buscar.mockResolvedValue({ ...livro, status: "concluido" });
  expect((await comecarIndicacao(livro.id)).erro).toBeTruthy();
  expect(mocks.mudar).not.toHaveBeenCalled();
});

it("comecarIndicacao_NaLista_IniciaSomenteAEscolhida", async () => {
  mocks.buscar.mockResolvedValue(livro);
  mocks.mudar.mockResolvedValue({});
  expect((await comecarIndicacao(livro.id)).erro).toBeUndefined();
  expect(mocks.mudar).toHaveBeenCalledExactlyOnceWith(livro.id, "em_andamento");
});
