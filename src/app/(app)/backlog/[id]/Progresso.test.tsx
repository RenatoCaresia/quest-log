import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { RespostaDaMudanca, RespostaDoProgresso } from "@/lib/backlog/acoes";
import { AvisoDeXpDaPagina, useXpDaFicha } from "./AvisoDeXp";
import { Progresso } from "./Progresso";

vi.mock("@/lib/backlog/acoes", () => ({
  registrarPaginaDoItem: vi.fn(),
  registrarEpisodioDoItem: vi.fn(),
  maisUmEpisodioDoItem: vi.fn(),
  voltarOProgressoDoItem: vi.fn(),
  mudarStatusDoItem: vi.fn(),
}));

const ID = "ol-OL893415W";
const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const serie = (onde: { temporada: number; episodio: number } | null, episodios = [10, 8]): ProgressoDoItem => ({
  midia: "serie",
  onde,
  episodios,
});

// O React junta as transições assíncronas abertas: uma gravação que nunca termina deixaria os
// próximos testes "gravando". Cada teste solta as suas no fim.
const pendentes: (() => void)[] = [];
afterEach(() => pendentes.splice(0).forEach((terminar) => terminar()));

const STATUS = <p>Lendo · desde 20 de novembro</p>;

/** O item de mentira: um livro (Duna), uma série (Ruptura) ou, sem progresso, um filme. */
function itemCom(progresso: ProgressoDoItem | null, status: StatusDoItem) {
  const midia = progresso?.midia ?? "filme";
  return { id: ID, status, progresso, midia, titulo: midia === "serie" ? "Ruptura" : "Duna" } as const;
}

/** A conclusão de agora, que a ficha mostra no lugar do botão (ConcluirEAvaliar). */
function ConclusaoDeAgora() {
  const { conclusao } = useXpDaFicha();
  if (!conclusao) return null;
  const { xp } = conclusao;
  if (!xp) return <p data-testid="conclusao">concluído, sem XP</p>;
  const partes = [`+${(xp.depois - xp.antes).toLocaleString("pt-BR")} XP`, ...(xp.descobertas ?? []).map(({ nome }) => nome)];
  return <p data-testid="conclusao">{partes.join(", ")}</p>;
}

/** O progresso dentro do aviso de XP da página, como no app, com as ações de mentira. */
function desenhar(
  progresso: ProgressoDoItem | null,
  status: StatusDoItem = "em_andamento",
  respostas: { progresso?: RespostaDoProgresso | "pendente"; concluir?: RespostaDaMudanca } = {},
) {
  // "pendente" segura a gravação, para ver o progresso otimista: no app, quando ela acaba, o
  // revalidatePath traz o progresso do banco; aqui, sem ele, a tela volta ao de antes.
  const gravacao = () =>
    respostas.progresso === "pendente"
      ? new Promise<RespostaDoProgresso>((terminar) => pendentes.push(() => terminar({})))
      : Promise.resolve(respostas.progresso ?? {});
  const acoes = {
    registrarPagina: vi.fn(gravacao),
    registrarEpisodio: vi.fn(gravacao),
    maisUm: vi.fn(gravacao),
    voltar: vi.fn(gravacao),
    concluir: vi.fn().mockResolvedValue(respostas.concluir ?? {}),
  };
  render(
    <AvisoDeXpDaPagina>
      <Progresso item={itemCom(progresso, status)} status={STATUS} {...acoes} />
      <ConclusaoDeAgora />
    </AvisoDeXpDaPagina>,
  );
  return acoes;
}

/** A caixa do progresso: "Progresso" no livro, "Último visto" na série. */
const regiao = (nome = "Progresso") => within(screen.getByRole("region", { name: nome }));
const daSerie = () => regiao("Último visto");

/** Troca o valor dos campos e envia o formulário. */
async function preencher(caixa: ReturnType<typeof within>, campos: Record<string, string>, botao: string) {
  for (const [rotulo, valor] of Object.entries(campos)) {
    const campo = caixa.getByLabelText(rotulo);
    await userEvent.clear(campo);
    if (valor) await userEvent.type(campo, valor);
  }
  // O botão do livro diz também a página: "Salvar página 200".
  await userEvent.click(caixa.getByRole("button", { name: new RegExp(`^${botao}`) }));
}

/** Abre "Corrigir episódio", escolhe na grade e salva. */
async function corrigirPara(temporada: number, episodio: number) {
  await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));
  await userEvent.click(daSerie().getByRole("radio", { name: `Temporada ${temporada}` }));
  await userEvent.click(daSerie().getByRole("button", { name: new RegExp(`^Episódio ${episodio}(, visto)?$`) }));
}

// Critérios em docs/features/ql-10-progresso.feature (versão B, 08/12/2026).
describe("Progresso, onde aparece e onde muda", () => {
  it.each<[string, ProgressoDoItem | null, StatusDoItem]>([
    ["LivroEmQuero", livro(120, 352), "quero"],
    ["LivroConcluido", livro(352, 352), "concluido"],
    ["FilmeOuJogo", null, "em_andamento"],
  ])("progresso_%s_SoOStatus", (_cenario, progresso, status) => {
    // Arrange
    desenhar(progresso, status);

    // Act
    const caixa = screen.queryByRole("region");

    // Assert
    expect(caixa).not.toBeInTheDocument();
    expect(screen.getByText("Lendo · desde 20 de novembro")).toBeInTheDocument();
  });

  it.each<StatusDoItem>(["pausado", "abandonado"])("progresso_Livro_%s_SoMostraOndeParou", (status) => {
    // Arrange
    desenhar(livro(120, 352), status);

    // Act
    const caixa = regiao();

    // Assert
    expect(screen.getByText("Página 120 de 352")).toBeInTheDocument();
    expect(caixa.queryByRole("button")).not.toBeInTheDocument();
    expect(caixa.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it.each<StatusDoItem>(["pausado", "abandonado"])("progresso_Serie_%s_SoMostraOndeParou", (status) => {
    // Arrange
    desenhar(serie({ temporada: 1, episodio: 3 }), status);

    // Act
    const caixa = daSerie();

    // Assert
    expect(caixa.getByText("T1 E3")).toBeInTheDocument();
    expect(caixa.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Progresso, a ficha do livro", () => {
  it("progresso_LivroLendo_APaginaLogoAbaixoDoTituloEAntesDoStatus", () => {
    // Arrange
    desenhar(livro(120, 605));

    // Act
    const pagina = screen.getByText("Página 120 de 605");
    const status = screen.getByText("Lendo · desde 20 de novembro");

    // Assert: a página vem antes do status, e o campo já vem com ela
    expect(pagina.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(regiao().getByLabelText("Em que página você está?")).toHaveValue(120);
    expect(regiao().getByRole("progressbar", { name: "Páginas lidas" })).toHaveAttribute("aria-valuenow", "19");
    expect(regiao().getByText("19% lido")).toBeInTheDocument();
  });

  it("progresso_LivroComOTotal_OTotalFicaAtrasDeCorrigir", async () => {
    // Arrange
    desenhar(livro(120, 352));
    expect(regiao().queryByLabelText("Total de páginas")).not.toBeInTheDocument();

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "Corrigir total de páginas" }));

    // Assert
    expect(regiao().getByLabelText("Total de páginas")).toHaveValue(352);
  });

  it("progresso_LivroSemOTotal_SemBarraEComOCampoDoTotal", () => {
    // Arrange
    desenhar(livro(40, null));

    // Act
    const caixa = regiao();

    // Assert
    expect(screen.getByText("Página 40")).toBeInTheDocument();
    expect(caixa.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(caixa.getByLabelText("Total de páginas")).toHaveValue(null);
  });

  it("progresso_SalvarAPagina200_MostraNaHoraEnquantoGrava", async () => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352), "em_andamento", { progresso: "pendente" });

    // Act
    await preencher(regiao(), { "Em que página você está?": "200" }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 200, 352);
    expect(screen.getByText("Página 200 de 352")).toBeInTheDocument();
    expect(regiao().getByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(regiao().queryByRole("button", { name: "Salvo" })).not.toBeInTheDocument();
  });

  it("progresso_SalvarAPagina200_AvisaComDesfazer", async () => {
    // Arrange
    desenhar(livro(120, 352));

    // Act
    await preencher(regiao(), { "Em que página você está?": "200" }, "Salvar página");

    // Assert
    const aviso = await regiao().findByText("Página 200 de 352 salva.");
    expect(aviso.closest("[role=status]")).toBeInTheDocument();
    const botao = await regiao().findByRole("button", { name: "Salvo" });
    expect(botao.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(regiao().getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("progresso_AvancarDepoisDeSalvar_OfereceANovaPaginaNaHora", async () => {
    // Arrange
    desenhar(livro(120, 352));
    await preencher(regiao(), { "Em que página você está?": "130" }, "Salvar página");
    await regiao().findByRole("button", { name: "Salvo" });

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "+5 páginas" }));

    // Assert
    expect(regiao().getByRole("button", { name: "Salvar página 135" })).toBeEnabled();
  });

  it("progresso_EditarEnquantoGrava_NaoConfirmaAPaginaQueAindaNaoEnviei", async () => {
    // Arrange
    desenhar(livro(120, 352), "em_andamento", { progresso: "pendente" });
    await preencher(regiao(), { "Em que página você está?": "130" }, "Salvar página");

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "+5 páginas" }));
    pendentes.splice(0).forEach((terminar) => terminar());

    // Assert
    expect(await regiao().findByText("Página 130 de 352 salva.")).toBeInTheDocument();
    await waitFor(() => expect(regiao().getByRole("button", { name: "Salvar página 135" })).toBeEnabled());
  });

  it("progresso_Atalhos_SomamNoCampoESoGravamNoBotao", async () => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352));

    // Act
    for (const nome of ["+10 páginas", "+5 páginas", "Avançar 1 página", "Avançar 1 página", "Avançar 1 página", "Voltar 1 página"]) {
      await userEvent.click(regiao().getByRole("button", { name: nome }));
    }

    // Assert
    expect(regiao().getByLabelText("Em que página você está?")).toHaveValue(137);
    expect(regiao().getByText("+17 páginas desde a última vez")).toBeInTheDocument();
    expect(registrarPagina).not.toHaveBeenCalled();
    await userEvent.click(regiao().getByRole("button", { name: "Salvar página 137" }));
    expect(registrarPagina).toHaveBeenCalledWith(ID, 137, 352);
  });

  it.each<[string, number, string[], string[]]>([
    ["NaPrimeira_SoAvanca", 1, ["Voltar 1 página"], ["Avançar 1 página", "+5 páginas", "+50 páginas"]],
    ["NaUltima_SoVolta", 352, ["Avançar 1 página", "+5 páginas", "+50 páginas"], ["Voltar 1 página"]],
  ])("progresso_Atalhos%s", (_cenario, pagina, parados, ligados) => {
    // Arrange
    desenhar(livro(pagina, 352));

    // Act
    const botao = (nome: string) => regiao().getByRole("button", { name: nome });

    // Assert
    parados.forEach((nome) => expect(botao(nome)).toBeDisabled());
    ligados.forEach((nome) => expect(botao(nome)).toBeEnabled());
  });

  it("progresso_AtalhoComOTotalCorrigido_ParaNoTotalNovo", async () => {
    // Arrange
    desenhar(livro(340, 352));
    await userEvent.click(regiao().getByRole("button", { name: "Corrigir total de páginas" }));
    await userEvent.clear(regiao().getByLabelText("Total de páginas"));
    await userEvent.type(regiao().getByLabelText("Total de páginas"), "380");

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "+50 páginas" }));

    // Assert
    expect(regiao().getByLabelText("Em que página você está?")).toHaveValue(380);
  });

  it("progresso_PrimeiroRegistro_SemDesdeAUltimaVez", async () => {
    // Arrange
    desenhar(livro(null, 352));

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "+20 páginas" }));

    // Assert
    expect(regiao().getByRole("button", { name: "Salvar página 20" })).toBeInTheDocument();
    expect(regiao().queryByText(/desde a última vez/)).not.toBeInTheDocument();
  });

  it("progresso_SoAPaginaSemOTotal_GravaComOTotalNulo", async () => {
    // Arrange
    const { registrarPagina } = desenhar(livro(null, null));

    // Act
    await preencher(regiao(), { "Em que página você está?": "40" }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 40, null);
  });

  // Valores-limite da página e do total, num livro na página 120 de 352.
  it.each<[string, Record<string, string>, string, string]>([
    ["Pagina0", { "Em que página você está?": "0" }, "Em que página você está?", "A página vai de 1 a 10.000."],
    ["PaginaUmaAcimaDoTotal", { "Em que página você está?": "353" }, "Em que página você está?", "A página vai de 1 a 352."],
    ["PaginaVazia", { "Em que página você está?": "" }, "Em que página você está?", "A página vai de 1 a 10.000."],
    ["TotalUmAbaixoDaPagina", { "Total de páginas": "119" }, "Total de páginas", "O total não pode ser menor que a página em que você está."],
    ["Total10001", { "Total de páginas": "10001" }, "Total de páginas", "O total vai de 1 a 10.000 páginas."],
  ])("progresso_%s_RecusaNoCampoSemGravar", async (_cenario, campos, rotulo, aviso) => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352));
    await userEvent.click(regiao().getByRole("button", { name: "Corrigir total de páginas" }));

    // Act
    await preencher(regiao(), campos, "Salvar página");

    // Assert
    const campo = regiao().getByLabelText(rotulo);
    expect(registrarPagina).not.toHaveBeenCalled();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription(aviso);
    expect(campo).toHaveFocus();
  });

  it.each<[string, string, number]>([
    ["Total121", "121", 121],
    ["Total10000", "10000", 10_000],
  ])("progresso_%s_Grava", async (_cenario, total, esperado) => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352));
    await userEvent.click(regiao().getByRole("button", { name: "Corrigir total de páginas" }));

    // Act
    await preencher(regiao(), { "Total de páginas": total }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 120, esperado);
  });

  it("progresso_OBancoRecusa_OAvisoEAPaginaDeAntes", async () => {
    // Arrange
    desenhar(livro(120, 352), "em_andamento", { progresso: { erro: "Não deu para salvar a página agora. Tente de novo." } });

    // Act
    await preencher(regiao(), { "Em que página você está?": "200" }, "Salvar página");

    // Assert
    expect(await regiao().findByRole("alert")).toHaveTextContent("Não deu para salvar a página agora. Tente de novo.");
    expect(await screen.findByText("Página 120 de 352")).toBeInTheDocument();
    expect(regiao().getByRole("button", { name: "Salvar página 200" })).toBeEnabled();
  });
});

describe("Progresso, o Desfazer", () => {
  it("progresso_DesfazerAPaginaSalva_VoltaAPaginaDeAntes", async () => {
    // Arrange: salvou a 150 por engano
    const { voltar } = desenhar(livro(120, 605));
    await preencher(regiao(), { "Em que página você está?": "150" }, "Salvar página");

    // Act
    await userEvent.click(await regiao().findByRole("button", { name: "Desfazer" }));

    // Assert: volta a página, o campo e o aviso, que não tem mais o Desfazer
    expect(voltar).toHaveBeenCalledWith(ID, livro(120, 605));
    expect(await regiao().findByText("Desfeito: Página 120 de 605.")).toBeInTheDocument();
    // O aviso chega um instante antes de a gravação terminar e o botão voltar.
    await vi.waitFor(() => expect(regiao().getByRole("button", { name: "Salvar página" })).toBeEnabled());
    expect(regiao().getByLabelText("Em que página você está?")).toHaveValue(120);
    expect(regiao().queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
  });

  it("progresso_DesfazerOEpisodioMarcado_VoltaAoDeAntes", async () => {
    // Arrange
    const { voltar } = desenhar(serie({ temporada: 1, episodio: 3 }, [9, 10]));
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" }));

    // Act
    await userEvent.click(await daSerie().findByRole("button", { name: "Desfazer" }));

    // Assert
    expect(voltar).toHaveBeenCalledWith(ID, serie({ temporada: 1, episodio: 3 }, [9, 10]));
    expect(await daSerie().findByText("Desfeito: T1 E3.")).toBeInTheDocument();
  });

  it("progresso_DesfazerOPrimeiroEpisodio_VoltaANenhum", async () => {
    // Arrange
    const { voltar } = desenhar(serie(null));
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E1 como visto" }));

    // Act
    await userEvent.click(await daSerie().findByRole("button", { name: "Desfazer" }));

    // Assert
    expect(voltar).toHaveBeenCalledWith(ID, serie(null));
    expect(await daSerie().findByText("Desfeito: Nenhum episódio marcado.")).toBeInTheDocument();
  });

  it("progresso_ONaoDeuParaDesfazer_OAviso", async () => {
    // Arrange
    const { voltar } = desenhar(livro(120, 605));
    await preencher(regiao(), { "Em que página você está?": "150" }, "Salvar página");
    voltar.mockResolvedValue({ erro: "Não deu para desfazer agora. Tente de novo." });

    // Act
    await userEvent.click(await regiao().findByRole("button", { name: "Desfazer" }));

    // Assert
    expect(await regiao().findByRole("alert")).toHaveTextContent("Não deu para desfazer agora. Tente de novo.");
  });
});

describe("Progresso, a pergunta no fim", () => {
  // Valores-limite: só a última página pergunta; sem o total, o fim não é conhecido.
  it.each<[string, ProgressoDoItem, string, boolean]>([
    ["LivroUmaPaginaAntesDoFim_Grava", livro(340, 352), "351", false],
    ["LivroNaUltimaPagina_Pergunta", livro(340, 352), "352", true],
    ["LivroSemOTotal_Grava", livro(340, null), "352", false],
  ])("progresso_%s", async (_cenario, progresso, pagina, pergunta) => {
    // Arrange
    const { registrarPagina } = desenhar(progresso);

    // Act
    await preencher(regiao(), { "Em que página você está?": pagina }, "Salvar página");

    // Assert
    expect(screen.queryByRole("heading", { name: `Página ${pagina} é a última. Terminou?` }) !== null).toBe(pergunta);
    expect(registrarPagina).toHaveBeenCalledTimes(pergunta ? 0 : 1);
  });

  it("progresso_LivroNaUltimaPagina_PerguntaComOFocoNaPergunta", async () => {
    // Arrange
    desenhar(livro(340, 352));

    // Act
    await preencher(regiao(), { "Em que página você está?": "352" }, "Salvar página");

    // Assert
    const pergunta = within(screen.getByRole("region", { name: "Página 352 é a última. Terminou?" }));
    expect(pergunta.getByRole("heading")).toHaveFocus();
    expect(pergunta.getByRole("button", { name: "Confirmar +1.500 XP" })).toBeInTheDocument();
    expect(pergunta.getByRole("button", { name: "Só salvar a página" })).toBeInTheDocument();
  });

  it("progresso_ConcluirNaPergunta_GravaOFimEConcluiComOXp", async () => {
    // Arrange
    const { registrarPagina, concluir } = desenhar(livro(340, 352), "em_andamento", { concluir: { xp: { antes: 0, depois: 1_500 } } });
    await preencher(regiao(), { "Em que página você está?": "352" }, "Salvar página");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Confirmar +1.500 XP" }));

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 352, 352);
    expect(concluir).toHaveBeenCalledWith(ID, "concluido");
    // O resultado aparece no lugar do botão de concluir, com o XP
    expect(await screen.findByTestId("conclusao")).toHaveTextContent("+1.500 XP");
  });

  // Toda ação que grava pode descobrir (docs/features/ql-06-conquistas.feature): a telinha é da ficha.
  it("progresso_ConcluirNoFimDescobreUmaConquista_ADescobertaVaiParaAFicha", async () => {
    // Arrange
    const obras = [{ midia: "livro" as const, titulo: "Farol de Sal" }];
    const descobertas = [{ id: "1", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum" as const, xp: 1000, obras }];
    desenhar(livro(340, 352), "em_andamento", { concluir: { xp: { antes: 0, depois: 2_500, descobertas } } });
    await preencher(regiao(), { "Em que página você está?": "352" }, "Salvar página");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Confirmar +1.500 XP" }));

    // Assert
    expect(await screen.findByTestId("conclusao")).toHaveTextContent("+2.500 XP, Dois Faróis");
  });

  it("progresso_SoSalvarAPagina_GravaSemConcluir", async () => {
    // Arrange
    const { registrarPagina, concluir } = desenhar(livro(340, 352));
    await preencher(regiao(), { "Em que página você está?": "352" }, "Salvar página");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Só salvar a página" }));

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 352, 352);
    expect(concluir).not.toHaveBeenCalled();
    expect(await regiao().findByText("Página 352 de 352 salva.")).toBeInTheDocument();
  });

  it("progresso_MarcarOUltimoEpisodio_Pergunta", async () => {
    // Arrange
    const { maisUm } = desenhar(serie({ temporada: 2, episodio: 7 }));

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));

    // Assert
    expect(maisUm).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "T2 E8 é o último episódio. Terminou?" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Confirmar +1.500 XP" })).toBeInTheDocument();
  });

  it("progresso_SoMarcarOEpisodio_GravaEContinua", async () => {
    // Arrange
    const { maisUm, concluir } = desenhar(serie({ temporada: 2, episodio: 7 }));
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Só marcar o episódio" }));

    // Assert
    expect(maisUm).toHaveBeenCalledWith(ID);
    expect(concluir).not.toHaveBeenCalled();
    expect(await daSerie().findByText("T2 E8 marcado como visto.")).toBeInTheDocument();
    expect(daSerie().getByRole("button", { name: "Salvo" })).toBeInTheDocument();
  });

  it("progresso_PausadoNaUltimaPagina_NaoPergunta", () => {
    // Arrange
    desenhar(livro(352, 352), "pausado");

    // Act
    const pergunta = screen.queryByText(/Terminou\?/);

    // Assert
    expect(pergunta).not.toBeInTheDocument();
  });
});

describe("Progresso, a ficha da série", () => {
  it("progresso_SerieEmT1E3_OUltimoVistoEOProximo", () => {
    // Arrange
    desenhar(serie({ temporada: 1, episodio: 3 }, [9, 10]));

    // Act
    const caixa = daSerie();

    // Assert
    expect(caixa.getByRole("heading", { name: "Último visto" })).toBeInTheDocument();
    expect(caixa.getByText("T1 E3")).toBeInTheDocument();
    expect(caixa.getByText("Próximo: T1 E4")).toBeInTheDocument();
    expect(caixa.getByRole("button", { name: "Marcar T1 E4 como visto" })).toBeInTheDocument();
  });

  it("progresso_SerieSemProgresso_NenhumEOPrimeiro", () => {
    // Arrange
    desenhar(serie(null));

    // Act
    const caixa = daSerie();

    // Assert
    expect(caixa.getByText("Nenhum episódio marcado")).toBeInTheDocument();
    expect(caixa.getByRole("button", { name: "Marcar T1 E1 como visto" })).toBeInTheDocument();
  });

  it.each<[string, ProgressoDoItem, string]>([
    ["SemProgresso_T1E1", serie(null), "T1 E1"],
    ["NoMeioDaTemporada_OSeguinte", serie({ temporada: 1, episodio: 5 }), "T1 E6"],
    ["NoFimDaTemporada_OPrimeiroDaProxima", serie({ temporada: 1, episodio: 10 }), "T2 E1"],
  ])("progresso_Marcar%s", async (_cenario, progresso, esperado) => {
    // Arrange
    const { maisUm } = desenhar(progresso, "em_andamento", { progresso: "pendente" });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: `Marcar ${esperado} como visto` }));

    // Assert
    expect(maisUm).toHaveBeenCalledWith(ID);
    expect(daSerie().getByText(esperado)).toBeInTheDocument();
    expect(daSerie().getByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(daSerie().queryByRole("button", { name: "Salvo" })).not.toBeInTheDocument();
  });

  it("progresso_MarcarEpisodio_ConfirmaSoDepoisDaResposta", async () => {
    // Arrange
    desenhar(serie({ temporada: 1, episodio: 3 }), "em_andamento", { progresso: "pendente" });
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" }));

    // Act
    pendentes.splice(0).forEach((terminar) => terminar());

    // Assert
    const botao = await daSerie().findByRole("button", { name: "Salvo" });
    expect(botao.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // A resposta pode chegar um render antes do fim da transição que libera o Desfazer.
    await waitFor(() => expect(daSerie().getByRole("button", { name: "Desfazer" })).toBeEnabled());
  });

  it("progresso_RecusarEpisodio_VoltaAoAnteriorSemConfirmar", async () => {
    // Arrange
    desenhar(serie({ temporada: 1, episodio: 3 }), "em_andamento", { progresso: { erro: "Tente de novo." } });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" }));

    // Assert
    expect(await daSerie().findByRole("alert")).toHaveTextContent("Tente de novo.");
    expect(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" })).toBeEnabled();
    expect(daSerie().queryByRole("button", { name: "Salvo" })).not.toBeInTheDocument();
  });

  it("progresso_SerieNoUltimoEpisodio_SemMarcarEComOFim", () => {
    // Arrange
    desenhar(serie({ temporada: 2, episodio: 8 }));

    // Act
    const caixa = daSerie();

    // Assert
    expect(caixa.queryByRole("button", { name: /como visto/ })).not.toBeInTheDocument();
    expect(caixa.getByText("Você viu o último episódio")).toBeInTheDocument();
  });

  it("progresso_SerieT2E5_ABarraContaOsEpisodios", () => {
    // Arrange: 15 de 18 episódios vistos
    desenhar(serie({ temporada: 2, episodio: 5 }));

    // Act
    const barra = daSerie().getByRole("progressbar", { name: "Episódios vistos" });

    // Assert
    expect(barra).toHaveAttribute("aria-valuenow", "83");
    expect(daSerie().getByText("15 de 18 episódios · 83%")).toBeInTheDocument();
  });

  it("progresso_CorrigirEpisodio_AGradeComecaNoUltimoVisto", async () => {
    // Arrange
    desenhar(serie({ temporada: 1, episodio: 3 }));

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));

    // Assert
    expect(daSerie().getByText("Qual foi o último episódio que você viu?")).toHaveFocus();
    expect(daSerie().getByRole("radio", { name: "Temporada 1" })).toBeChecked();
    expect(daSerie().getByRole("button", { name: "Episódio 3, visto" })).toHaveAttribute("aria-current", "true");
    expect(daSerie().getAllByRole("button", { name: /, visto$/ })).toHaveLength(3);
    expect(daSerie().getByRole("button", { name: "Episódio 4" })).not.toHaveAttribute("aria-current");
  });

  // Uma série de 2 temporadas, de 10 e 8 episódios: a grade só oferece os que existem.
  it.each<[string, string, number]>([
    ["Temporada1_10Episodios", "Temporada 1", 10],
    ["Temporada2_8Episodios", "Temporada 2", 8],
  ])("progresso_AbrirA%s", async (_cenario, temporada, quantos) => {
    // Arrange
    const { registrarEpisodio } = desenhar(serie({ temporada: 1, episodio: 3 }));
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));

    // Act
    await userEvent.click(daSerie().getByRole("radio", { name: temporada }));

    // Assert: só abrir a temporada não troca a escolha
    expect(daSerie().getAllByRole("radio", { name: /^Temporada/ })).toHaveLength(2);
    expect(daSerie().getAllByRole("button", { name: /^Episódio/ })).toHaveLength(quantos);
    expect(daSerie().queryByRole("button", { name: /^Salvar/ })).not.toBeInTheDocument();
    expect(registrarEpisodio).not.toHaveBeenCalled();
  });

  it.each<[number, number]>([
    [1, 1],
    [1, 10],
    [2, 7],
  ])("progresso_CorrigirParaT%iE%i_Grava", async (temporada, episodio) => {
    // Arrange
    const { registrarEpisodio } = desenhar(serie({ temporada: 1, episodio: 3 }), "em_andamento", { progresso: "pendente" });

    // Act
    await corrigirPara(temporada, episodio);

    // Assert
    expect(registrarEpisodio).toHaveBeenCalledTimes(1);
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, temporada, episodio);
    expect(daSerie().queryByRole("group", { name: "Episódio" })).not.toBeInTheDocument();
    expect(daSerie().getByText(`T${temporada} E${episodio}`)).toBeInTheDocument();
    expect(daSerie().getByRole("button", { name: "Salvando…" })).toBeDisabled();
  });

  it("progresso_EscapeNaCorrecao_FechaSemGravarEDevolveOFoco", async () => {
    const { registrarEpisodio } = desenhar(serie({ temporada: 1, episodio: 3 }));
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));
    await userEvent.keyboard("{Escape}");
    expect(daSerie().getByRole("button", { name: "Corrigir episódio" })).toHaveFocus();
    expect(registrarEpisodio).not.toHaveBeenCalled();
  });

  it("progresso_CorrigirParaOUltimo_GravaUmaVezEConfirmaSoAConclusao", async () => {
    const { registrarEpisodio, concluir } = desenhar(serie({ temporada: 1, episodio: 3 }));
    await corrigirPara(2, 8);
    const pergunta = await screen.findByRole("heading", { name: "T2 E8 é o último episódio. Terminou?" });
    // O foco chega num efeito, logo depois de a pergunta aparecer.
    await vi.waitFor(() => expect(pergunta).toHaveFocus());
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, 2, 8);
    expect(concluir).not.toHaveBeenCalled();

    await userEvent.click(daSerie().getByRole("button", { name: /^Confirmar \+/ }));
    expect(concluir).toHaveBeenCalledWith(ID, "concluido");
    expect(registrarEpisodio).toHaveBeenCalledTimes(1);
  });

  it("progresso_CorrigirParaOUltimo_PodeContinuarEDesfazer", async () => {
    const antes = serie({ temporada: 1, episodio: 3 });
    const { registrarEpisodio, concluir, voltar } = desenhar(antes);
    await corrigirPara(2, 8);
    await userEvent.click(await daSerie().findByRole("button", { name: "Continuar assistindo" }));
    expect(concluir).not.toHaveBeenCalled();
    expect(registrarEpisodio).toHaveBeenCalledTimes(1);
    await userEvent.click(daSerie().getByRole("button", { name: "Desfazer" }));
    expect(voltar).toHaveBeenCalledWith(ID, antes);
  });

  it("progresso_CorrigirSemNenhumVisto_AsSetasNavegamEEnterGrava", async () => {
    const { registrarEpisodio } = desenhar(serie(null, [6]));
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));
    expect(daSerie().queryByRole("radio", { name: /^Temporada/ })).not.toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(daSerie().getByRole("button", { name: "Episódio 2" })).toHaveFocus();
    expect(registrarEpisodio).not.toHaveBeenCalled();

    await userEvent.keyboard("{Enter}");
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, 1, 2);
    expect(await daSerie().findByRole("button", { name: "Salvo" })).toBeDisabled();
    expect(daSerie().getByRole("button", { name: "Corrigir episódio" })).toHaveFocus();
  });

  it("progresso_CorrigirComErro_VoltaSemConfirmarEPermiteTentarDeNovo", async () => {
    const { registrarEpisodio } = desenhar(serie({ temporada: 1, episodio: 3 }), "em_andamento", { progresso: { erro: "Tente de novo." } });
    await corrigirPara(2, 8);
    expect(await daSerie().findByRole("alert")).toHaveTextContent("Tente de novo.");
    expect(daSerie().getByText("T1 E3")).toBeVisible();
    expect(daSerie().queryByRole("button", { name: "Salvo" })).not.toBeInTheDocument();
    expect(daSerie().queryByRole("heading", { name: /Terminou/ })).not.toBeInTheDocument();
    await corrigirPara(2, 8);
    expect(registrarEpisodio).toHaveBeenCalledTimes(2);
  });

  it("progresso_SerieSemOsEpisodiosDoTmdb_QuemConfereEOServidor", async () => {
    // Arrange: o TMDB estava fora do ar quando a série começou
    const { maisUm, registrarEpisodio } = desenhar(serie({ temporada: 1, episodio: 3 }, []));

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar o próximo episódio como visto" }));
    await waitFor(() => expect(daSerie().getByRole("button", { name: "Corrigir episódio" })).toBeEnabled());
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));
    await preencher(daSerie(), { Temporada: "3", Episódio: "4" }, "Salvar correção");

    // Assert: a tela não sabe se o episódio existe, nem mostra um progresso que não conhece
    expect(maisUm).toHaveBeenCalledWith(ID);
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, 3, 4);
    expect(daSerie().getByText("T1 E3")).toBeInTheDocument();
  });
});

// Bug achado no ponta a ponta da ficha B: o fim de uma gravação fechava a correção que a pessoa
// tinha acabado de abrir.
// A regra "Uma temporada conta sem a série inteira" e as cenas dela, em
// docs/features/ql-06-conquistas.feature. Quem descobre é o banco; aqui, só o que a ficha mostra.
describe("Progresso, a conquista de uma temporada", () => {
  const obras = [{ midia: "serie" as const, titulo: "Ilha de Vidro", temporada: 2 }];
  const FAROL = { id: "1", nome: "O Último Farol", frase: "Alguém deixou a luz acesa pra você voltar.", raridade: "lendaria" as const, xp: 5_000, obras };
  const DESCOBRIU = { xp: { antes: 800, depois: 5_800, descobertas: [FAROL] } };
  const telinha = () => screen.findByRole("dialog", { name: "Conquista desbloqueada O Último Farol" });
  const fechar = async () => userEvent.click(within(await telinha()).getByRole("button", { name: "Fechar" }));

  it("progresso_OEpisodioDescobre_ATelinhaComATemporadaEASerieContinua", async () => {
    // Arrange: temporadas de 10, 8 e 6 episódios
    const { concluir } = desenhar(serie({ temporada: 2, episodio: 7 }, [10, 8, 6]), "em_andamento", { progresso: DESCOBRIU });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));

    // Assert
    const aberta = await telinha();
    await userEvent.click(await within(aberta).findByRole("button", { name: "Como desbloqueei?" }));
    expect(aberta).toHaveTextContent("Ilha de Vidro · Temporada 2");
    expect(screen.getByRole("heading", { name: "Temporada terminada", hidden: true })).toBeInTheDocument();
    expect(concluir).not.toHaveBeenCalled();
  });

  it("progresso_OEpisodioDescobre_ODesfazerContinuaLa", async () => {
    // Arrange
    const { voltar } = desenhar(serie({ temporada: 2, episodio: 7 }, [10, 8, 6]), "em_andamento", { progresso: DESCOBRIU });
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));
    await fechar();

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Desfazer" }));

    // Assert: o progresso volta, e a conquista continua na ficha
    expect(voltar).toHaveBeenCalledWith(ID, serie({ temporada: 2, episodio: 7 }, [10, 8, 6]));
    expect(screen.getByRole("heading", { name: "Temporada terminada" })).toBeInTheDocument();
  });

  it("progresso_OEpisodioNaoDescobre_SemComemoracao", async () => {
    // Arrange
    desenhar(serie({ temporada: 2, episodio: 7 }, [10, 8, 6]), "em_andamento", { progresso: { xp: { antes: 800, depois: 800, descobertas: [] } } });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));

    // Assert
    await daSerie().findByText("T2 E8 marcado como visto.");
    expect(document.querySelector(".comemoracao")).not.toBeInTheDocument();
  });

  it("progresso_OUltimoEpisodioDescobreEConclui_UmaCenaSo", async () => {
    // Arrange: 5.000 da conquista e 1.500 da série
    desenhar(serie({ temporada: 2, episodio: 7 }), "em_andamento", { progresso: DESCOBRIU, concluir: { xp: { antes: 5_800, depois: 7_300 } } });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));
    await userEvent.click(daSerie().getByRole("button", { name: /^Confirmar \+/ }));

    // Assert
    expect(await screen.findByTestId("conclusao")).toHaveTextContent("+6.500 XP, O Último Farol");
    expect(document.querySelector(".comemoracao")).not.toBeInTheDocument();
  });

  it("progresso_OEpisodioDescobreMasAConclusaoFalha_ADescobertaNaoSePerde", async () => {
    // Arrange
    desenhar(serie({ temporada: 2, episodio: 7 }), "em_andamento", { progresso: DESCOBRIU, concluir: { erro: "Não deu para mudar o status agora. Tente de novo." } });

    // Act
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T2 E8 como visto" }));
    await userEvent.click(daSerie().getByRole("button", { name: /^Confirmar \+/ }));

    // Assert
    expect(await telinha()).toBeInTheDocument();
    expect(screen.getByRole("alert", { hidden: true })).toHaveTextContent("Não deu para mudar o status agora. Tente de novo.");
  });
});

describe("Progresso, a correção aberta durante uma gravação", () => {
  it("progresso_AbrirACorrecaoEnquantoMarcaOEpisodio_ACorrecaoContinuaAberta", async () => {
    // Arrange: o T1 E4 ainda está gravando
    desenhar(serie({ temporada: 1, episodio: 3 }, [9, 10]), "em_andamento", { progresso: "pendente" });
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" }));
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));

    // Act: a gravação termina
    pendentes.splice(0).forEach((terminar) => terminar());
    await daSerie().findByText("T1 E4 marcado como visto.");

    // Assert
    expect(daSerie().getByRole("group", { name: "Temporada" })).toBeInTheDocument();
  });
});

// Bug achado no ponta a ponta da ficha B: depois de pausar, o aviso do último registro ainda
// oferecia o Desfazer, que o banco recusaria.
describe("Progresso, o Desfazer depois de pausar", () => {
  it("progresso_MarcouEDepoisPausou_SemDesfazer", async () => {
    // Arrange
    const acoes = { maisUm: vi.fn().mockResolvedValue({}) };
    const item = itemCom(serie({ temporada: 1, episodio: 3 }, [9, 10]), "em_andamento");
    const { rerender } = render(<Progresso item={item} status={STATUS} {...acoes} />);
    await userEvent.click(daSerie().getByRole("button", { name: "Marcar T1 E4 como visto" }));
    await daSerie().findByRole("button", { name: "Desfazer" });

    // Act: a lista de status pausa a série, e o servidor traz o item pausado
    rerender(<Progresso item={{ ...item, status: "pausado", progresso: serie({ temporada: 1, episodio: 4 }, [9, 10]) }} status={STATUS} {...acoes} />);

    // Assert
    expect(daSerie().queryByRole("button")).not.toBeInTheDocument();
  });
});

// Bug achado no ponta a ponta da QL-10: quando o progresso gravado chegava do servidor, os
// formulários eram recriados e apagavam o que a pessoa já tinha começado a digitar.
describe("Progresso, o progresso novo chega do servidor", () => {
  it("progresso_Livro_NaoApagaOQueAPessoaDigitou", async () => {
    // Arrange
    const { rerender } = render(<Progresso item={itemCom(livro(null, null), "em_andamento")} status={STATUS} />);
    await userEvent.type(regiao().getByLabelText("Total de páginas"), "39");

    // Act: o revalidatePath da gravação anterior traz o progresso do banco
    rerender(<Progresso item={itemCom(livro(40, null), "em_andamento")} status={STATUS} />);

    // Assert
    expect(regiao().getByLabelText("Total de páginas")).toHaveValue(39);
  });

  it("progresso_Serie_MantemATemporadaAberta", async () => {
    // Arrange
    const { rerender } = render(<Progresso item={itemCom(serie({ temporada: 1, episodio: 1 }), "em_andamento")} status={STATUS} />);
    await userEvent.click(daSerie().getByRole("button", { name: "Corrigir episódio" }));
    await userEvent.click(daSerie().getByRole("radio", { name: "Temporada 2" }));

    // Act
    rerender(<Progresso item={itemCom(serie({ temporada: 1, episodio: 2 }), "em_andamento")} status={STATUS} />);

    // Assert
    expect(daSerie().getByRole("radio", { name: "Temporada 2" })).toBeChecked();
  });
});
