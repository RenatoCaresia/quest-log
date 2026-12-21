import { describe, expect, it } from "vitest";
import { RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { calcularNivel, xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import { FRASES, NOTAS_DAS_FRASES } from "@/lib/som/frases";
import { teclaDaNota } from "@/lib/som/piano";
import { estadoEm, montarPartitura, musicaParada, NOTAS_DAS_DESCOBERTAS, type CenaDaDescoberta, type Partitura } from "./partitura";

// Critérios em docs/features/ql-06-conquistas.feature. As conquistas são as inventadas de lá.
const LUZ_ACESA = { raridade: "incomum", xp: 500 } as const;
const DOIS_FAROIS = { raridade: "incomum", xp: 1000 } as const;
const TRES_PORTAS = { raridade: "rara", xp: 1500 } as const;
const MARE_CHEIA = { raridade: "epica", xp: 2500 } as const;
const ULTIMO_FAROL = { raridade: "lendaria", xp: 5000 } as const;
const DE_CADA: Record<Raridade, { raridade: Raridade; xp: number }> = { incomum: DOIS_FAROIS, rara: TRES_PORTAS, epica: MARE_CHEIA, lendaria: ULTIMO_FAROL };

/** Concluir um filme no nível 15, longe do próximo, a não ser que o teste diga outra coisa. */
const cena = (mudanca: Partial<CenaDaDescoberta>): CenaDaDescoberta => ({ antes: 106_000, acao: 500, descobertas: [DOIS_FAROIS], ...mudanca });

const caminho = ({ barra }: Partitura) => barra.map(({ de, ate }) => [de, ate]);
/** A ordem dos momentos, sem os da estrela, que seguem a música. */
const tipos = ({ momentos }: Partitura) => momentos.map(({ tipo }) => tipo).filter((tipo) => tipo !== "pulso" && tipo !== "juntar");

/** As raridades, com e sem XP da ação, longe de um nível, em cima dele, já no seguinte e do zero. */
const combinacoes = RARIDADES.flatMap((raridade) => [0, 106_000, 119_300, 119_800].flatMap((antes) => [0, 500].map((acao) => ({ nome: `${raridade}_De${antes}Mais${acao}`, raridade, antes, acao }))));

describe("montarPartitura, a barra", () => {
  it("montarPartitura_ACenaCompleta_PassaPorCadaParadaUmaVezSo", () => {
    // Act: 115.000 XP no nível 15, um filme e O Último Farol
    const partitura = montarPartitura(cena({ antes: 115_000, descobertas: [ULTIMO_FAROL] }));

    // Assert
    expect(caminho(partitura)).toEqual([
      [115_000, 115_500],
      [115_500, 120_000],
      [120_000, 120_500],
    ]);
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([15, 16]);
    expect(partitura.contar).toMatchObject({ de: 0, ate: 500 });
  });

  it("montarPartitura_VariosNiveis_SoOUltimoPassaPorCimaDaTela", () => {
    // Act: de 2.900 a 7.900 XP, do nível 2 ao 4
    const partitura = montarPartitura(cena({ antes: 2400, descobertas: [ULTIMO_FAROL] }));

    // Assert: a barra para no limite de cada nível
    expect(caminho(partitura)).toEqual([
      [2400, 2900],
      [2900, 3000],
      [3000, 6000],
      [6000, 7900],
    ]);
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual([2, 3, 4]);
    expect(partitura.momentos.filter(({ tipo }) => tipo === "degrau")).toHaveLength(1);
    expect(partitura.momentos.filter(({ tipo }) => tipo === "nivel")).toEqual([expect.objectContaining({ nivel: 4, naTelinha: true })]);
  });

  // O limite do nível 16 é 120.000.
  it.each([
    ["UmXpAntesDoLimite", 118_499, [15]],
    ["NoLimiteExato", 118_500, [15, 16]],
  ])("montarPartitura_%s_SobeSoQuandoChega", (_cenario, antes, niveis) => {
    // Act: 1.500 XP no total
    const partitura = montarPartitura(cena({ antes }));

    // Assert
    expect(partitura.niveis.map(({ nivel }) => nivel)).toEqual(niveis);
    expect(partitura.barra.at(-1)!.ate).toBe(antes + 1500);
  });

  it("montarPartitura_ANotaNoMeioDaCena_SegueSemRepetirAConclusao", () => {
    // Act: os 200 XP da nota
    const partitura = montarPartitura(cena({ acao: 200, continua: true }));

    // Assert
    expect(tipos(partitura)).toEqual(["noite", "telinha", "auge"]);
    expect(partitura.contar).toBeNull();
    expect(caminho(partitura)).toEqual([
      [106_000, 106_200],
      [106_200, 107_200],
    ]);
  });

  it("montarPartitura_SoADescoberta_VaiDiretoParaATelinha", () => {
    // Act
    const partitura = montarPartitura(cena({ acao: 0 }));

    // Assert
    expect(tipos(partitura)).toEqual(["noite", "telinha", "auge"]);
    expect(caminho(partitura)).toEqual([[106_000, 107_000]]);
  });

  // Em qualquer combinação, a barra anda sem pular, sem voltar e sem duas contagens ao mesmo tempo.
  it.each(combinacoes)("montarPartitura_$nome", ({ raridade, antes, acao }) => {
    // Act
    const { barra, niveis, momentos, auge, fim } = montarPartitura({ antes, acao, descobertas: [DE_CADA[raridade], LUZ_ACESA] });

    // Assert: de ponta a ponta, uma contagem por vez
    const depois = antes + acao + DE_CADA[raridade].xp + LUZ_ACESA.xp;
    expect([barra[0].de, barra.at(-1)!.ate]).toEqual([antes, depois]);
    barra.slice(1).forEach((trecho, i) => {
      expect(trecho.de).toBe(barra[i].ate);
      expect(trecho.em).toBeGreaterThanOrEqual(barra[i].fim - 1e-9);
    });
    for (const { em, fim: acaba, de, ate } of barra) {
      expect(acaba).toBeGreaterThan(em);
      expect(ate).toBeGreaterThan(de);
      // Cada trecho cabe num nível só, e o número do nível já é o dele.
      const nivel = calcularNivel(de);
      expect(ate).toBeLessThanOrEqual(xpParaAlcancarNivel(nivel + 1));
      expect(niveis.findLast((troca) => troca.em <= em + 1e-9)!.nivel).toBe(nivel);
    }
    // A telinha abre antes da estrela, o XP todo já entrou no fim, e nada fica para depois.
    expect(momentos).toEqual([...momentos].sort((a, b) => a.em - b.em));
    expect(momentos.findLast(({ tipo }) => tipo === "telinha")!.em).toBeLessThan(auge);
    expect(Math.max(auge, barra.at(-1)!.fim, ...momentos.map(({ em }) => em))).toBeLessThan(fim);
  });
});

describe("montarPartitura, a música", () => {
  /** Onde o tema do nível começa na partitura: o instante em que as sete notas dele aparecem juntas. */
  const temas = ({ notas }: Partitura) =>
    notas
      .map(({ em }) => em - FRASES.nivel[0].em)
      .filter((comeca, i, todos) => todos.indexOf(comeca) === i)
      .filter((comeca) => FRASES.nivel.every(({ nome, em }) => notas.some((nota) => nota.nome === nome && Math.abs(nota.em - comeca - em) < 1e-6)));
  const pulsos = ({ momentos }: Partitura) => momentos.filter(({ tipo }) => tipo === "pulso").map((momento) => momento.em);

  it("montarPartitura_Concluir_OCarimboEOEcoDeSempre", () => {
    // Act
    const { notas, encaixes } = montarPartitura(cena({}));

    // Assert: o mesmo começo de toda comemoração
    expect(notas.slice(0, 2)).toEqual(FRASES.carimbo);
    expect(notas.slice(2, 6).map(({ nome }) => nome)).toEqual(FRASES.eco.map(({ nome }) => nome));
    expect(notas[2].em).toBeCloseTo(0.82);
    expect(encaixes[0]).toEqual({ em: 0, volume: 0.5 });
  });

  it.each([
    ["UmNivel", 115_000],
    ["VariosNiveis", 2400],
  ])("montarPartitura_%s_OTemaDoNivelTocaInteiroUmaVezSo", (_cenario, antes) => {
    // Act
    const partitura = montarPartitura(cena({ antes, descobertas: [ULTIMO_FAROL] }));

    // Assert: na hora em que o número passa pela tela
    const [nivel] = partitura.momentos.filter(({ tipo }) => tipo === "nivel");
    expect(temas(partitura)).toEqual([expect.closeTo(nivel.em, 6)]);
  });

  it("montarPartitura_UmNivelDoMeio_SoUmaNota", () => {
    // Act: de 2.400 a 7.900 XP, do nível 2 ao 4
    const { notas, momentos } = montarPartitura(cena({ antes: 2400, descobertas: [ULTIMO_FAROL] }));

    // Assert
    const degrau = momentos.find(({ tipo }) => tipo === "degrau")!;
    expect(notas.filter(({ em }) => Math.abs(em - degrau.em) < 0.08)).toHaveLength(1);
  });

  // "Nenhuma melodia toca por cima de outra, e nenhuma é cortada no meio."
  it.each(RARIDADES)("montarPartitura_DoNivelParaA_%s_UmaFraseSo", (raridade) => {
    // Act
    const { notas, momentos } = montarPartitura(cena({ antes: 119_800, descobertas: [DE_CADA[raridade]] }));

    // Assert: o tema toca inteiro, e só então vem a conquista, que o acorde do nível não atravessa
    const nivel = momentos.find((momento) => momento.tipo === "nivel")!;
    const doTema = notas.slice(6, 6 + FRASES.nivel.length);
    expect(doTema.map(({ nome }) => nome)).toEqual(FRASES.nivel.map(({ nome }) => nome));
    const daConquista = notas.slice(6 + FRASES.nivel.length);
    expect(Math.min(...daConquista.map(({ em }) => em))).toBeGreaterThanOrEqual(nivel.pousa - 1e-9);
    for (const { em, ate } of doTema) {
      expect(ate).toBeGreaterThan(em + 0.25);
      expect(ate).toBeLessThanOrEqual(nivel.pousa + 0.42 + 1e-9);
    }
  });

  it.each([
    ["incomum", 1, false],
    ["rara", 3, false],
    ["epica", 2, true],
    ["lendaria", 3, true],
  ] as const)("montarPartitura_%s_AEstrelaAcendeComAMusica", (raridade, quantos, comPoeira) => {
    // Act
    const partitura = montarPartitura(cena({ descobertas: [DE_CADA[raridade]] }));

    // Assert: cada pulso cai numa nota, o auge tem o acorde e a batida, e só as duas maiores juntam a poeira
    expect(pulsos(partitura)).toHaveLength(quantos);
    for (const em of pulsos(partitura)) expect(partitura.notas.some((nota) => Math.abs(nota.em - em) < 0.07)).toBe(true);
    expect(partitura.notas.filter((nota) => Math.abs(nota.em - partitura.auge) < 0.06).length).toBeGreaterThanOrEqual(5);
    expect(partitura.encaixes.at(-1)!.em).toBe(partitura.auge);
    expect(partitura.puxadas.length > 0).toBe(comPoeira);
    expect(partitura.momentos.some(({ tipo }) => tipo === "juntar")).toBe(comPoeira);
    for (const { fim } of partitura.puxadas) expect(fim).toBe(partitura.auge);
  });

  it("montarPartitura_QuantoMaisRara_MaiorARevelacao", () => {
    // Act
    const revelacoes = RARIDADES.map((raridade) => {
      const partitura = montarPartitura(cena({ acao: 0, descobertas: [DE_CADA[raridade]] }));
      return { dura: partitura.auge, melodia: partitura.notas.map(({ nome }) => nome).join(" ") };
    });

    // Assert: cada uma com a sua música, e cada uma mais longa que a anterior
    expect(new Set(revelacoes.map(({ melodia }) => melodia)).size).toBe(4);
    expect(revelacoes.map(({ dura }) => dura)).toEqual(revelacoes.map(({ dura }) => dura).sort((a, b) => a - b));
    expect(new Set(revelacoes.map(({ dura }) => dura)).size).toBe(4);
  });

  it("montarPartitura_AMaisRaraConduz_UmaMusicaSo", () => {
    // Act: uma Lendária, uma Rara e uma Incomum na mesma ação
    const tres = montarPartitura(cena({ descobertas: [ULTIMO_FAROL, TRES_PORTAS, LUZ_ACESA] }));
    const uma = montarPartitura(cena({ descobertas: [ULTIMO_FAROL] }));

    // Assert
    expect(tres.notas).toEqual(uma.notas);
    expect(tres.auge).toBe(uma.auge);
  });

  it.each(combinacoes)("montarPartitura_TodaNotaExisteETocaNaHora_$nome", ({ raridade, antes, acao }) => {
    // Act
    const { notas, encaixes, puxadas, fim } = montarPartitura({ antes, acao, descobertas: [DE_CADA[raridade]] });

    // Assert
    for (const nome of [...notas.map((nota) => nota.nome), ...puxadas.flatMap(({ nomes }) => nomes)]) expect(teclaDaNota(nome)).toBeGreaterThan(30);
    for (const { forca, em, ate = fim } of notas) {
      expect(forca).toBeGreaterThan(0.1);
      expect(forca).toBeLessThan(0.6);
      expect(em).toBeGreaterThanOrEqual(0);
      expect(ate).toBeGreaterThan(em);
      expect(em).toBeLessThan(fim);
    }
    for (const { em } of encaixes) expect(em).toBeGreaterThanOrEqual(0);
    // Todas são calculadas antes de a pessoa concluir: no meio da cena, a conta faria a tela engasgar.
    const prontas = new Set([...NOTAS_DAS_FRASES, ...NOTAS_DAS_DESCOBERTAS]);
    expect([...notas.map((nota) => nota.nome), ...puxadas.flatMap(({ nomes }) => nomes)].filter((nome) => !prontas.has(nome))).toEqual([]);
  });
});

// A tela pergunta onde tudo está a cada quadro: um quadro perdido não perde nada.
describe("estadoEm", () => {
  const completa = montarPartitura(cena({ antes: 115_000, descobertas: [ULTIMO_FAROL] }));

  it.each([
    ["NoComeco", 0, { acao: 0, cores: 0, xp: 115_000, nivel: 15 }],
    ["UmInstanteAntesDeContar", 0.199, { acao: 0, cores: 0, xp: 115_000, nivel: 15 }],
    ["OXpDaAcaoChegou", 0.82, { acao: 500, cores: 1, xp: 115_500, nivel: 15 }],
    ["AsQuatroCoresDoEco", 1.05, { acao: 500, cores: 4, xp: 115_500, nivel: 15 }],
    ["NoFim", completa.fim, { acao: 500, cores: 4, xp: 120_500, nivel: 16 }],
    ["MuitoDepois", 99, { acao: 500, cores: 4, xp: 120_500, nivel: 16 }],
  ])("estadoEm_%s_MostraOQueJaEntrou", (_cenario, t, esperado) => {
    // Act
    const estado = estadoEm(completa, t);

    // Assert
    expect(estado).toEqual(esperado);
  });

  it("estadoEm_NoMeioDaContagem_RapidoNoComecoEDevagarNoFim", () => {
    // Act: a metade do tempo de 0 a 500
    const { acao, xp } = estadoEm(completa, 0.51);

    // Assert: já passou da metade, como em toda comemoração
    expect(acao).toBe(405);
    expect(xp).toBe(115_405);
  });

  it("estadoEm_ONumeroDoNivel_TrocaQuandoPousa", () => {
    // Arrange
    const { em } = completa.niveis[1];

    // Act
    const [antes, depois] = [estadoEm(completa, em - 0.001), estadoEm(completa, em)];

    // Assert: até ele pousar, a barra fica cheia no nível antigo
    expect(antes).toMatchObject({ nivel: 15, xp: 120_000 });
    expect(depois).toMatchObject({ nivel: 16, xp: 120_000 });
  });

  it("estadoEm_ANotaNoMeioDaCena_NaoMexeNoXpDaConclusao", () => {
    // Act
    const estado = estadoEm(montarPartitura(cena({ acao: 200, continua: true })), 99);

    // Assert: sem o XP da ação, que já está na caixa
    expect(estado).toEqual({ xp: 107_200, nivel: 15 });
  });
});

// O cenário "Com o movimento reduzido": tudo já aparece pronto, e o som toca.
describe("musicaParada", () => {
  const nomes = (notas: { nome: string }[]) => notas.map(({ nome }) => nome).join(" ");

  it.each(RARIDADES)("musicaParada_%s_OCarimboOEcoEARevelacaoDela", (raridade) => {
    // Act
    const { notas, encaixes, fim } = musicaParada(cena({ descobertas: [DE_CADA[raridade]] }));

    // Assert: o mesmo pouso da cena inteira, sem a espera
    const inteira = montarPartitura(cena({ descobertas: [DE_CADA[raridade]] }));
    const noAuge = inteira.notas.filter(({ em }) => em >= inteira.auge);
    expect(nomes(notas)).toMatch(new RegExp(`^${nomes([...FRASES.carimbo, ...FRASES.eco])}`));
    expect(nomes(notas)).toContain(nomes(noAuge));
    expect(encaixes).toHaveLength(2);
    expect(fim).toBeLessThanOrEqual(inteira.fim);
  });

  it("musicaParada_SobeDeNivel_SemOTemaDele", () => {
    // Act
    const { notas } = musicaParada(cena({ antes: 119_000 }));

    // Assert: sem o número passando pela tela, quem resolve a frase é a conquista
    expect(nomes(notas)).toContain(nomes([...FRASES.eco, { nome: "Bb4" }]));
    expect(nomes(notas)).not.toContain(nomes(FRASES.nivel));
  });

  it("musicaParada_SoADescoberta_SemOCarimbo", () => {
    // Act
    const { notas } = musicaParada(cena({ acao: 0 }));

    // Assert
    expect(notas[0]).toMatchObject({ nome: "Bb4" });
    expect(notas[0].em).toBeLessThan(0.1);
  });

  it("musicaParada_ANotaNoMeioDaCena_SemOCarimbo", () => {
    // Act
    const { notas } = musicaParada(cena({ acao: 200, continua: true }));

    // Assert
    expect(notas[0]).toMatchObject({ nome: "Bb4" });
  });
});
