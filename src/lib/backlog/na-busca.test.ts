import { describe, expect, it, vi } from "vitest";
import type { Agendar } from "@/lib/busca/espera";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";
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
    mudar: vi.fn().mockResolvedValue({}),
    tirar: vi.fn().mockResolvedValue(true),
    ...acoes,
  };
  const gravacoes = criarGravacoes();
  const aoMudarOXp = vi.fn();
  const backlog = criarBacklogDaBusca({ acoes: todas, aoMudar: (estado) => estados.push(estado), aoMudarOXp, agendar: relogio.agendar, gravacoes });
  return { backlog, aoMudarOXp, acoes: todas, estados, ultimo: () => estados.at(-1), avancar: relogio.avancar, gravacoes };
}

// Critérios em docs/features/ql-03-adicionar.feature.
describe("criarBacklogDaBusca", () => {
  it("adicionar_FilmeDuna_ACapaMarcaQueroEAvisaNaHora", () => {
    // Arrange: o servidor ainda não respondeu
    const { backlog, ultimo } = montar({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(() => new Promise(() => {})) });

    // Act
    backlog.adicionar(DUNA);

    // Assert: a resposta na tela não espera o servidor
    expect(ultimo()).toMatchObject({ marcas: { "tmdb-filme-438631": "quero" }, aviso: { tipo: "adicionado", resultado: DUNA, status: "quero" } });
  });

  it("adicionar_ServidorFalha_ACapaVoltaAoAdicionarEAvisa", async () => {
    // Arrange: sem conexão na hora de adicionar
    const { backlog, ultimo, avancar } = montar({ adicionar: vi.fn().mockResolvedValue({ resultado: "falhou" }) });

    // Act
    backlog.adicionar(DUNA);
    await avancar(0);

    // Assert: a marca sai, e a capa volta a mostrar "Adicionar"
    expect(ultimo()).toMatchObject({ marcas: {}, aviso: { tipo: "nao_adicionou", resultado: DUNA } });
    expect(ultimo()?.marcas).toEqual({});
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
    expect(ultimo()).toMatchObject({ marcas: { "tmdb-filme-438631": "em_andamento" }, aviso: null });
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
    expect({ tirou: vi.mocked(acoes.tirar).mock.calls, estado: ultimo() }).toMatchObject({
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
    expect(ultimo()).toMatchObject({ marcas: { "tmdb-filme-438631": "quero" }, aviso: { tipo: "nao_desfez", resultado: DUNA } });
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
    expect({ continuaDepoisDe5s, marcas: ultimo()?.marcas, aviso: ultimo()?.aviso }).toEqual({
      continuaDepoisDe5s: "nao_adicionou",
      marcas: {},
      aviso: null,
    });
  });
});

// A regra "o toque simples adiciona como Quero, e a seta ao lado deixa escolher outro status".
describe("criarBacklogDaBusca, com outro status", () => {
  const ID = DUNA.id;
  /** 500 XP do filme, sem subir de nível. */
  const SO_O_FILME: MudancaDeXp = { antes: 1000, depois: 1500 };
  /** Os mesmos 500 e os 250 de uma quest. */
  const COM_QUEST: MudancaDeXp = { antes: 1000, depois: 1750, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 250 })] };
  const entrouCom = (xp: MudancaDeXp) => ({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado", xp }) });

  it("adicionar_ComoConcluido_MarcaEAvisaNaHoraEMandaOStatus", async () => {
    // Arrange
    const { backlog, acoes, ultimo, avancar } = montar();

    // Act
    backlog.adicionar(DUNA, "concluido");
    const naHora = ultimo();
    await avancar(0);

    // Assert
    expect(naHora).toMatchObject({ marcas: { [ID]: "concluido" }, aviso: { tipo: "adicionado", status: "concluido", xp: null } });
    expect(vi.mocked(acoes.adicionar).mock.calls).toEqual([[DUNA, "concluido"]]);
  });

  it("adicionar_ConcluidoSimples_OXpEntraNoAvisoSemComemoracao", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar(entrouCom(SO_O_FILME));

    // Act
    backlog.adicionar(DUNA, "concluido");
    await avancar(0);

    // Assert: quem adiciona vários não para
    expect(ultimo()).toMatchObject({ aviso: { tipo: "adicionado", xp: SO_O_FILME }, comemoracoes: [] });
  });

  it("adicionar_OXpChegaDepoisDoAvisoSumir_OAvisoVoltaComEle", async () => {
    // Arrange: uma resposta que demora mais que os 5 s do aviso
    let responder: () => void = () => {};
    const { backlog, ultimo, avancar } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(
        () => new Promise((pronto) => (responder = () => pronto({ resultado: "adicionado", xp: SO_O_FILME }))),
      ),
    });
    backlog.adicionar(DUNA, "concluido");
    await avancar(TEMPO_DO_AVISO);
    const sumiu = ultimo()?.aviso;

    // Act
    responder();
    await avancar(0);

    // Assert
    expect(sumiu).toBeNull();
    expect(ultimo()?.aviso).toMatchObject({ tipo: "adicionado", xp: SO_O_FILME });
  });

  it("adicionar_JaHaOAvisoDeOutroTitulo_OXpNaoTomaOLugarDele", async () => {
    // Arrange: dois seguidos; o primeiro responde com o segundo na tela
    const outro = { ...DUNA, id: "tmdb-filme-1", titulo: "Matrix" };
    const { backlog, ultimo, avancar } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(async ({ id }) =>
        id === ID ? { resultado: "adicionado", xp: SO_O_FILME } : new Promise(() => {}),
      ),
    });

    // Act
    backlog.adicionar(DUNA, "concluido");
    backlog.adicionar(outro, "quero");
    await avancar(0);

    // Assert
    expect(ultimo()?.aviso).toMatchObject({ resultado: outro, xp: null });
  });

  it("adicionar_ConcluidoQueCompletaUmaQuest_ComemoraEOAvisoEsperaEla", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar(entrouCom(COM_QUEST));

    // Act: a comemoração fica aberta por mais tempo que o aviso
    backlog.adicionar(DUNA, "concluido");
    await avancar(0);
    const comemorando = ultimo()?.comemoracoes;
    await avancar(TEMPO_DO_AVISO * 2);
    const durante = ultimo()?.aviso?.tipo;
    backlog.fecharComemoracao();
    const aoFechar = ultimo();
    await avancar(TEMPO_DO_AVISO);

    // Assert: ao fechar, ainda dá para desfazer
    expect(comemorando).toEqual([{ resultado: DUNA, status: "concluido", xp: COM_QUEST }]);
    expect(durante).toBe("adicionado");
    expect(aoFechar).toMatchObject({ comemoracoes: [], aviso: { tipo: "adicionado" } });
    expect(ultimo()?.aviso).toBeNull();
  });

  it("adicionar_DoisQueComemoram_UmaComemoracaoDeCadaVez", async () => {
    // Arrange
    const outro = { ...DUNA, id: "tmdb-filme-1", titulo: "Matrix" };
    const { backlog, ultimo, avancar } = montar(entrouCom(COM_QUEST));
    backlog.adicionar(DUNA, "concluido");
    backlog.adicionar(outro, "concluido");
    await avancar(0);

    // Act
    backlog.fecharComemoracao();

    // Assert: a segunda não se perde
    expect(ultimo()?.comemoracoes.map(({ resultado }) => resultado.titulo)).toEqual(["Matrix"]);
  });

  it("desfazer_AntesDeOXpChegar_NaoComemoraOQueSaiu", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar(entrouCom(COM_QUEST));
    backlog.adicionar(DUNA, "concluido");

    // Act
    backlog.desfazer();
    await avancar(0);

    // Assert
    expect(ultimo()).toMatchObject({ marcas: { [ID]: null }, aviso: null, comemoracoes: [] });
  });

  it("desfazer_ConcluidoEOServidorFalha_OSeloVoltaComOStatusDele", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar({ tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(false) });
    backlog.adicionar(DUNA, "concluido");
    await avancar(0);

    // Act
    backlog.desfazer();
    await avancar(0);

    // Assert
    expect(ultimo()).toMatchObject({ marcas: { [ID]: "concluido" }, aviso: { tipo: "nao_desfez" } });
  });

  it("adicionar_DeNovoComODesfazerACaminho_EsperaEleTerminar", async () => {
    // Arrange: entrar antes de sair daria "já estava", e depois o título sumiria
    const ordem: string[] = [];
    const { backlog, avancar } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(async () => (ordem.push("entrou"), { resultado: "adicionado" })),
      tirar: vi.fn<AcoesDoBacklog["tirar"]>(async () => (ordem.push("saiu"), true)),
    });

    // Act
    backlog.adicionar(DUNA);
    backlog.desfazer();
    backlog.adicionar(DUNA, "em_andamento");
    await avancar(0);

    // Assert
    expect(ordem).toEqual(["entrou", "saiu", "entrou"]);
  });

  // O nível na barra do computador mostra o mesmo número (as Regras de UX, "resposta na hora em todos os lugares").
  it.each([
    ["ComXp", { resultado: "adicionado", xp: SO_O_FILME }, 1],
    ["SemMudarOXp", { resultado: "adicionado", xp: { antes: 1000, depois: 1000 } }, 0],
    ["ComoQuero", { resultado: "adicionado" }, 0],
  ] as const)("adicionar_%s_AvisaQueOXpMudou", async (_cenario, resposta, vezes) => {
    // Arrange
    const { backlog, aoMudarOXp, avancar } = montar({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue(resposta) });

    // Act
    backlog.adicionar(DUNA, "concluido");
    await avancar(0);

    // Assert
    expect(aoMudarOXp).toHaveBeenCalledTimes(vezes);
  });

  it.each([
    ["UmConcluido", SO_O_FILME, true, 2],
    ["UmConcluidoQueNaoSaiu", SO_O_FILME, false, 1],
    ["UmSemXp", undefined, true, 0],
  ])("desfazer_%s_AvisaQueOXpMudou", async (_cenario, xp, tirou, vezes) => {
    // Arrange
    const { backlog, aoMudarOXp, avancar } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado", xp }),
      tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(tirou),
    });
    backlog.adicionar(DUNA, "concluido");
    await avancar(0);

    // Act
    backlog.desfazer();
    await avancar(0);

    // Assert: uma vez ao entrar e outra ao sair
    expect(aoMudarOXp).toHaveBeenCalledTimes(vezes);
  });

  it("trocar_DeuXp_AvisaQueOXpMudou", async () => {
    // Arrange
    const { backlog, aoMudarOXp, avancar } = montar({ mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({ xp: SO_O_FILME }) });

    // Act
    backlog.trocar(DUNA, "quero", "concluido");
    await avancar(0);

    // Assert
    expect(aoMudarOXp).toHaveBeenCalledTimes(1);
  });

  it("trocar_DeQueroParaEmAndamento_OSeloEOAvisoMudamNaHora", async () => {
    // Arrange: o servidor ainda não respondeu
    const { backlog, acoes, ultimo, avancar } = montar({ mudar: vi.fn<AcoesDoBacklog["mudar"]>(() => new Promise(() => {})) });

    // Act
    backlog.trocar(DUNA, "quero", "em_andamento");
    await avancar(0);

    // Assert
    expect(ultimo()).toMatchObject({ marcas: { [ID]: "em_andamento" }, aviso: { tipo: "mudou", resultado: DUNA, status: "em_andamento" } });
    expect(vi.mocked(acoes.mudar).mock.calls).toEqual([[ID, "em_andamento"]]);
  });

  it("trocar_ServidorRecusa_OSeloVoltaEAvisa", async () => {
    // Arrange
    const { backlog, ultimo, avancar } = montar({ mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({ erro: "Não deu" }) });

    // Act
    backlog.trocar(DUNA, "quero", "em_andamento");
    await avancar(TEMPO_DO_AVISO);

    // Assert: o aviso de falha não some sozinho
    expect(ultimo()).toMatchObject({ marcas: { [ID]: "quero" }, aviso: { tipo: "nao_mudou", resultado: DUNA } });
  });

  it("trocar_LogoDepoisDeAdicionar_SoMudaDepoisQueEntrou", async () => {
    // Arrange
    const ordem: string[] = [];
    const { backlog, avancar, gravacoes } = montar({
      adicionar: vi.fn<AcoesDoBacklog["adicionar"]>(async () => (ordem.push("entrou"), { resultado: "adicionado" })),
      mudar: vi.fn<AcoesDoBacklog["mudar"]>(async () => (ordem.push("mudou"), {})),
    });

    // Act
    backlog.adicionar(DUNA);
    backlog.trocar(DUNA, "quero", "abandonado");
    const aCaminho = gravacoes.pendente();
    await avancar(0);

    // Assert
    expect({ ordem, aCaminho, depois: gravacoes.pendente() }).toEqual({ ordem: ["entrou", "mudou"], aCaminho: true, depois: false });
  });

  it.each([
    ["SoOXp", SO_O_FILME, 0],
    ["ComQuest", COM_QUEST, 1],
  ])("trocar_ParaConcluido_%s", async (_cenario, xp, comemoracoes) => {
    // Arrange
    const { backlog, ultimo, avancar } = montar({ mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({ xp }) });

    // Act
    backlog.trocar(DUNA, "em_andamento", "concluido");
    await avancar(0);

    // Assert
    expect(ultimo()?.comemoracoes).toHaveLength(comemoracoes);
    expect(ultimo()?.aviso).toMatchObject({ tipo: "mudou", xp: comemoracoes ? null : xp });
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
