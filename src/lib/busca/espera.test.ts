import { describe, expect, it, vi } from "vitest";
import type { RespostaDaBusca } from "./buscar";
import { criarBuscaComEspera, type Agendar, type EstadoDaBusca, type PedirBusca } from "./espera";

const VAZIA: RespostaDaBusca = { resultados: [], foraDoAr: [] };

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
    // Deixa as promessas resolvidas andarem (a resposta do pedido, por exemplo).
    await new Promise((pronto) => setTimeout(pronto, 0));
  };
  return { agendar, avancar };
}

function montar(pedir: PedirBusca = vi.fn().mockResolvedValue(VAZIA)) {
  const relogio = relogioDeMentira();
  const estados: EstadoDaBusca[] = [];
  const busca = criarBuscaComEspera({ pedir, aoMudar: (estado) => estados.push(estado), agendar: relogio.agendar });
  return { busca, pedir, estados, avancar: relogio.avancar };
}

// Critérios em docs/features/ql-02-busca.feature ("A busca espera eu parar de digitar").
describe("criarBuscaComEspera", () => {
  it("digitar_Duna_Pede300msDepoisENaoAntes", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();

    // Act
    busca.digitar("duna");
    await avancar(299);
    const aos299 = vi.mocked(pedir).mock.calls.length;
    await avancar(1);

    // Assert: o limite exato, um milissegundo antes e na hora
    expect({ aos299, aos300: vi.mocked(pedir).mock.calls.map(([termo]) => termo) }).toEqual({ aos299: 0, aos300: ["duna"] });
  });

  it("digitar_LetraALetraSemPausa_PedeUmaVezSoComOTermoFinal", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();

    // Act: uma letra a cada 100 ms, e depois a pausa
    for (const termo of ["d", "du", "dun", "duna"]) {
      busca.digitar(termo);
      await avancar(100);
    }
    await avancar(300);

    // Assert
    expect(vi.mocked(pedir).mock.calls.map(([termo]) => termo)).toEqual(["duna"]);
  });

  it("digitar_UmaLetraComEspacos_NaoPedeEFicaCurta", async () => {
    // Arrange
    const { busca, pedir, estados, avancar } = montar();

    // Act
    busca.digitar(" d ");
    await avancar(1000);

    // Assert
    expect({ pedidos: vi.mocked(pedir).mock.calls.length, estados }).toEqual({ pedidos: 0, estados: [{ fase: "curta" }] });
  });

  it("digitar_RespostaChega_BuscandoEDepoisPronta", async () => {
    // Arrange
    const resposta: RespostaDaBusca = { resultados: [], foraDoAr: ["jogo"] };
    const { busca, estados, avancar } = montar(vi.fn().mockResolvedValue(resposta));

    // Act
    busca.digitar(" duna ");
    await avancar(300);

    // Assert: o termo vai sem os espaços em volta
    expect(estados).toEqual([
      { fase: "buscando", termo: "duna" },
      { fase: "pronta", termo: "duna", resposta },
    ]);
  });

  it("digitar_OutroTermoComOPedidoNoAr_CancelaEIgnoraARespostaVelha", async () => {
    // Arrange: a resposta de "duna" só chega quando o teste mandar
    const respostaDune: RespostaDaBusca = { resultados: [], foraDoAr: ["livro"] };
    let responderDuna: (resposta: RespostaDaBusca) => void = () => {};
    const pedir = vi.fn<PedirBusca>((termo) =>
      termo === "duna" ? new Promise((resolver) => (responderDuna = resolver)) : Promise.resolve(respostaDune),
    );
    const { busca, estados, avancar } = montar(pedir);
    busca.digitar("duna");
    await avancar(300);

    // Act: a pessoa muda o termo, e a resposta de "duna" chega atrasada
    busca.digitar("dune");
    await avancar(300);
    responderDuna(VAZIA);
    await avancar(0);

    // Assert
    expect({ cancelado: pedir.mock.calls[0][1].aborted, ultimo: estados.at(-1) }).toEqual({
      cancelado: true,
      ultimo: { fase: "pronta", termo: "dune", resposta: respostaDune },
    });
  });

  it("digitar_RotaDaBuscaFalha_EstadoFalhou", async () => {
    // Arrange: sem internet, nem a nossa rota responde
    const { busca, estados, avancar } = montar(vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    // Act
    busca.digitar("duna");
    await avancar(300);

    // Assert
    expect(estados.at(-1)).toEqual({ fase: "falhou", termo: "duna" });
  });

  it("tentarDeNovo_DepoisDeFalhar_PedeDeNovoNaHora", async () => {
    // Arrange: a primeira tentativa falha
    const pedir = vi.fn<PedirBusca>().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue(VAZIA);
    const { busca, estados, avancar } = montar(pedir);
    busca.digitar("duna");
    await avancar(300);

    // Act: sem esperar os 300 ms, porque a pessoa já parou de digitar
    busca.tentarDeNovo();
    await avancar(0);

    // Assert
    expect({ pedidos: pedir.mock.calls.map(([termo]) => termo), ultimo: estados.at(-1) }).toEqual({
      pedidos: ["duna", "duna"],
      ultimo: { fase: "pronta", termo: "duna", resposta: VAZIA },
    });
  });

  // Bug do relatório de UX: a lista de antes continuava clicável até a busca nova responder.
  it("digitar_OutroTermoComAListaNaTela_BuscandoNaHoraSemEsperarOs300ms", async () => {
    // Arrange
    const { busca, pedir, estados, avancar } = montar();
    busca.digitar("matrix");
    await avancar(300);

    // Act
    busca.digitar("duna");

    // Assert: a lista sai já, e o pedido continua esperando a pessoa parar de digitar
    expect({ ultimo: estados.at(-1), pedidos: vi.mocked(pedir).mock.calls.length }).toEqual({
      ultimo: { fase: "buscando", termo: "duna" },
      pedidos: 1,
    });
  });

  it("confirmar_AntesDos300ms_PedeNaHoraEUmaVezSo", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");

    // Act
    busca.confirmar();
    await avancar(300);

    // Assert
    expect(vi.mocked(pedir).mock.calls.map(([termo]) => termo)).toEqual(["duna"]);
  });

  it("confirmar_ComABuscaJaFeita_NaoPedeDeNovo", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");
    await avancar(300);

    // Act
    busca.confirmar();
    await avancar(300);

    // Assert
    expect(vi.mocked(pedir).mock.calls.length).toBe(1);
  });

  it("retomar_ComAListaNaTela_AtualizaSemTirarALista", async () => {
    // Arrange: a pessoa abriu uma ficha, e o Next guardou a Busca escondida
    const { busca, estados, avancar } = montar();
    busca.digitar("duna");
    await avancar(300);
    busca.parar();
    const antes = estados.length;

    // Act
    busca.retomar();
    await avancar(0);

    // Assert: nenhum "buscando" no caminho
    expect(estados.slice(antes)).toEqual([{ fase: "pronta", termo: "duna", resposta: VAZIA, atualizada: true }]);
  });

  it("retomar_AtualizacaoFalha_AListaContinua", async () => {
    // Arrange
    const pedir = vi.fn<PedirBusca>().mockResolvedValueOnce(VAZIA).mockRejectedValue(new TypeError("Failed to fetch"));
    const { busca, estados, avancar } = montar(pedir);
    busca.digitar("duna");
    await avancar(300);
    busca.parar();

    // Act
    busca.retomar();
    await avancar(0);

    // Assert
    expect(estados.at(-1)).toEqual({ fase: "pronta", termo: "duna", resposta: VAZIA });
  });

  it("retomar_BuscaParadaAntesDeResponder_Recomeca", async () => {
    // Arrange: o modo estrito do React monta, desmonta e monta a tela de novo
    const { busca, estados, avancar } = montar();
    busca.digitar("duna");
    busca.parar();

    // Act
    busca.retomar();
    await avancar(300);

    // Assert
    expect(estados.at(-1)).toEqual({ fase: "pronta", termo: "duna", resposta: VAZIA });
  });

  it("digitar_SoUmEspacoNoFim_NaoBuscaDeNovo", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");
    await avancar(300);

    // Act: o termo limpo continua o mesmo
    busca.digitar("duna ");
    await avancar(300);

    // Assert: as APIs têm limite de pedidos; buscar o mesmo termo de novo seria desperdício
    expect(vi.mocked(pedir).mock.calls.length).toBe(1);
  });

  it("digitar_VoltaAoMesmoTermoDepoisDeApagar_BuscaDeNovo", async () => {
    // Arrange: buscou "duna" e apagou tudo
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");
    await avancar(300);
    busca.digitar("");

    // Act
    busca.digitar("duna");
    await avancar(300);

    // Assert: a tela voltou a "curta", então precisa da busca de novo
    expect(vi.mocked(pedir).mock.calls.length).toBe(2);
  });

  it("parar_ComBuscaEsperando_NaoPedeMais", async () => {
    // Arrange
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");

    // Act: a pessoa saiu da tela antes dos 300 ms
    busca.parar();
    await avancar(300);

    // Assert
    expect(vi.mocked(pedir).mock.calls.length).toBe(0);
  });

  it("parar_DepoisDigitaOMesmoTermo_BuscaDeNovo", async () => {
    // Arrange: o React, no modo estrito, monta, desmonta e monta a tela de novo
    const { busca, pedir, avancar } = montar();
    busca.digitar("duna");
    busca.parar();

    // Act
    busca.digitar("duna");
    await avancar(300);

    // Assert: a busca cancelada não conta como feita
    expect(vi.mocked(pedir).mock.calls.length).toBe(1);
  });

  // Bug visto no ponta a ponta em 14/12/2026: o Next guarda a Busca escondida com a lista na tela;
  // na volta, com o campo da barra limpo, a tela continuava com a lista antiga.
  it("parar_DepoisDeUmaRespostaApagaOCampo_VoltaACurta", async () => {
    // Arrange
    const { busca, estados, avancar } = montar();
    busca.digitar("duna");
    await avancar(300);
    busca.parar();

    // Act
    busca.digitar("");

    // Assert
    expect(estados.at(-1)).toEqual({ fase: "curta" });
  });
});
