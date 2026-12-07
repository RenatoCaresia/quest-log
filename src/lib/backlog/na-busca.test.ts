import { describe, expect, it, vi } from "vitest";
import type { Agendar } from "@/lib/busca/espera";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { criarGravacoes } from "./gravacoes";
import { criarBacklogDaBusca, statusNaTela, TEMPO_DO_AVISO, type AcoesDoBacklog, type EstadoDoBacklog } from "./na-busca";

const DUNA: ResultadoDaBusca = {
  id: "tmdb-filme-438631",
  midia: "filme",
  titulo: "Duna",
  tituloOriginal: "Dune",
  ano: 2021,
  autoria: null,
  capa: null,
  nota: 3.9,
};

/** Um relógio de mentira: o teste decide quanto tempo passa. */
function relogioDeMentira() {
  let agora = 0;
  let tarefas: { quando: number; acao: () => void }[] = [];
  const agendar: Agendar = (acao, ms) => {
    const tarefa = { quando: agora + ms, acao };
    tarefas.push(tarefa);
    return () => {
      tarefas = tarefas.filter((t) => t !== tarefa);
    };
  };
  const avancar = async (ms: number) => {
    agora += ms;
    const vencidas = tarefas.filter((t) => t.quando <= agora);
    tarefas = tarefas.filter((t) => t.quando > agora);
    vencidas.forEach((t) => t.acao());
    await new Promise((pronto) => setTimeout(pronto, 0));
  };
  return { agendar, avancar };
}

function montar(acoes: Partial<AcoesDoBacklog> = {}) {
  const relogio = relogioDeMentira();
  const estados: EstadoDoBacklog[] = [];
  const todas: AcoesDoBacklog = {
    adicionar: vi.fn().mockResolvedValue({ resultado: "adicionado" }),
    tirar: vi.fn().mockResolvedValue(true),
    ...acoes,
  };
  const gravacoes = criarGravacoes();
  const backlog = criarBacklogDaBusca({ acoes: todas, aoMudar: (estado) => estados.push(estado), agendar: relogio.agendar, gravacoes });
  return { backlog, acoes: todas, estados, ultimo: () => estados.at(-1), avancar: relogio.avancar, gravacoes };
}

// Critérios em docs/features/ql-03-adicionar.feature.
describe("criarBacklogDaBusca", () => {
  it("adicionar_FilmeDuna_ACapaMarcaQueroEAvisaNaHora", () => {
    // Arrange: o servidor ainda não respondeu
    const { backlog, ultimo } = montar({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(() => new Promise(() => {})) });

    // Act
    backlog.adicionar(DUNA);

    // Assert: a resposta na tela não espera o servidor
    expect(ultimo()).toEqual({ marcas: { "tmdb-filme-438631": "quero" }, aviso: { tipo: "adicionado", resultado: DUNA } });
  });

  it("adicionar_ServidorFalha_ACapaVoltaAoAdicionarEAvisa", async () => {
    // Arrange: sem conexão na hora de adicionar
    const { backlog, ultimo, avancar } = montar({ adicionar: vi.fn().mockResolvedValue({ resultado: "falhou" }) });

    // Act
    backlog.adicionar(DUNA);
    await avancar(0);

    // Assert: a marca sai, e a capa volta a mostrar "Adicionar"
    expect(ultimo()).toEqual({ marcas: {}, aviso: { tipo: "nao_adicionou", resultado: DUNA } });
  });

  it("adicionar_JaEstavaEmOutraAba_MostraOStatusDeLaSemAvisarQueEntrou", async () => {
    // Arrange: em outra aba, a pessoa já tinha adicionado e começado a ver
    const { backlog, ultimo, avancar } = montar({
      adicionar: vi.fn().mockResolvedValue({ resultado: "ja_estava", status: "em_andamento" }),
    });

    // Act
    backlog.adicionar(DUNA);
    await avancar(0);

    // Assert
    expect(ultimo()).toEqual({ marcas: { "tmdb-filme-438631": "em_andamento" }, aviso: null });
  });

  it.each([
    [4999, true],
    [5000, false],
  ])("aviso_Passam%ims_ContinuaNaTela%s", async (ms, naTela) => {
    // Arrange
    const { backlog, ultimo, avancar } = montar();
    backlog.adicionar(DUNA);

    // Act
    await avancar(ms);

    // Assert: o aviso some, e o filme continua no backlog
    expect({ aviso: ultimo()?.aviso !== null, marca: ultimo()?.marcas["tmdb-filme-438631"] }).toEqual({
      aviso: naTela,
      marca: "quero",
    });
  });

  it("desfazer_DepoisDeAdicionar_TiraDoBacklogEACapaVoltaAoAdicionar", async () => {
    // Arrange
    const { backlog, acoes, ultimo, avancar } = montar();
    backlog.adicionar(DUNA);
    await avancar(0);

    // Act
    backlog.desfazer();
    await avancar(0);

    // Assert: null quer dizer "saiu do backlog", mesmo que a busca tenha dito que estava
    expect({ tirou: vi.mocked(acoes.tirar).mock.calls, estado: ultimo() }).toEqual({
      tirou: [["tmdb-filme-438631"]],
      estado: { marcas: { "tmdb-filme-438631": null }, aviso: null },
    });
  });

  it("desfazer_AntesDoServidorConfirmar_TiraSoDepoisQueEntrou", async () => {
    // Arrange: o servidor demora para confirmar que entrou
    let confirmar: () => void = () => {};
    const ordem: string[] = [];
    const { backlog, avancar } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(
        () => new Promise((pronto) => (confirmar = () => (ordem.push("entrou"), pronto({ resultado: "adicionado" })))),
      ),
      tirar: vi.fn<AcoesDoBacklog["tirar"]>(async () => (ordem.push("saiu"), true)),
    });
    backlog.adicionar(DUNA);

    // Act: a pessoa desfaz na hora, antes da confirmação
    backlog.desfazer();
    await avancar(0);
    confirmar();
    await avancar(0);

    // Assert: tirar antes de entrar não apagaria nada, e o filme ficaria no backlog
    expect(ordem).toEqual(["entrou", "saiu"]);
  });

  // Os links para o Backlog esperam essas gravações (gravacoes.ts): o item tem que estar lá.
  it("adicionar_ServidorAindaNaoConfirmou_AGravacaoFicaPendenteAteEle", async () => {
    // Arrange
    let confirmar: () => void = () => {};
    const { backlog, avancar, gravacoes } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(() => new Promise((pronto) => (confirmar = () => pronto({ resultado: "adicionado" })))),
    });

    // Act
    backlog.adicionar(DUNA);
    const antes = gravacoes.pendente();
    confirmar();
    await avancar(0);

    // Assert
    expect({ antes, depois: gravacoes.pendente() }).toEqual({ antes: true, depois: false });
  });

  it("desfazer_ServidorAindaNaoTirou_AGravacaoFicaPendenteAteEle", async () => {
    // Arrange
    let tirou: () => void = () => {};
    const { backlog, avancar, gravacoes } = montar({
      tirar: vi.fn<AcoesDoBacklog["tirar"]>(() => new Promise((pronto) => (tirou = () => pronto(true)))),
    });
    backlog.adicionar(DUNA);
    await avancar(0);

    // Act
    backlog.desfazer();
    await avancar(0);
    const antes = gravacoes.pendente();
    tirou();
    await avancar(0);

    // Assert
    expect({ antes, depois: gravacoes.pendente() }).toEqual({ antes: true, depois: false });
  });

  it("desfazer_ServidorFalha_ACapaVoltaAoBacklogEAvisa", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar({ tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(false) });
    backlog.adicionar(DUNA);
    await avancar(0);

    // Act
    backlog.desfazer();
    await avancar(0);

    // Assert: o filme continua no backlog, e a tela não pode dizer o contrário
    expect(ultimo()).toEqual({ marcas: { "tmdb-filme-438631": "quero" }, aviso: { tipo: "nao_desfez", resultado: DUNA } });
  });

  it("segurarAviso_MouseOuFocoNoAviso_ORelogioParaEDepoisRecomeca", async () => {
    // Arrange: quem lê devagar ou usa o teclado precisa de mais que 5 s (WCAG 2.2.1)
    const { backlog, ultimo, avancar } = montar();
    backlog.adicionar(DUNA);
    await avancar(3000);

    // Act: o mouse ou o foco ficam no aviso por 10 s, e depois saem
    backlog.segurarAviso();
    await avancar(10_000);
    const segurando = ultimo()?.aviso !== null;
    backlog.soltarAviso();
    await avancar(4999);
    const quaseSumindo = ultimo()?.aviso !== null;
    await avancar(1);

    // Assert: soltar dá de novo os 5 s inteiros
    expect({ segurando, quaseSumindo, sumiu: ultimo()?.aviso === null }).toEqual({
      segurando: true,
      quaseSumindo: true,
      sumiu: true,
    });
  });

  it("adicionar_ToqueDuplo_PedeAoServidorUmaVezSo", async () => {
    // Arrange
    const { backlog, acoes, avancar } = montar();

    // Act: dois toques seguidos no mesmo "Adicionar"
    backlog.adicionar(DUNA);
    backlog.adicionar(DUNA);
    await avancar(0);

    // Assert: o banco também barraria, mas não precisa nem pedir
    expect(vi.mocked(acoes.adicionar).mock.calls.length).toBe(1);
  });

  it("fecharAviso_AvisoDeFalha_SomeEACapaFicaComoEstava", async () => {
    // Arrange: o aviso de falha não some sozinho, para dar tempo de ler e tentar de novo
    const { backlog, ultimo, avancar } = montar({ adicionar: vi.fn().mockResolvedValue({ resultado: "falhou" }) });
    backlog.adicionar(DUNA);
    await avancar(TEMPO_DO_AVISO);
    const continuaDepoisDe5s = ultimo()?.aviso?.tipo;

    // Act
    backlog.fecharAviso();

    // Assert
    expect({ continuaDepoisDe5s, estado: ultimo() }).toEqual({
      continuaDepoisDe5s: "nao_adicionou",
      estado: { marcas: {}, aviso: null },
    });
  });
});

describe("statusNaTela", () => {
  it.each<[string, StatusDoItem | null | undefined, StatusDoItem | undefined, StatusDoItem | null]>([
    ["a busca disse que está, sem mudança na tela", undefined, "em_andamento", "em_andamento"],
    ["fora do backlog, sem mudança na tela", undefined, undefined, null],
    ["adicionado agora", "quero", undefined, "quero"],
    ["desfeito agora, mesmo a busca dizendo que estava", null, "quero", null],
  ])("statusNaTela_%s", (_caso, marca, daBusca, esperado) => {
    // Arrange
    const marcas = marca === undefined ? {} : { [DUNA.id]: marca };

    // Act
    const status = statusNaTela(DUNA.id, daBusca ? { [DUNA.id]: daBusca } : undefined, marcas);

    // Assert
    expect(status).toBe(esperado);
  });
});
