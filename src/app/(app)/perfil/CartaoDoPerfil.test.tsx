import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartaoNaTela as Cartao } from "@/lib/conta/imagens";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import type { ItensDoPerfil } from "@/lib/perfil/itens";
import type { RespostaDoCartao } from "./acoes";
import { CartaoDoPerfil } from "./CartaoDoPerfil";

vi.mock("./acoes", () => ({ salvarCartao: vi.fn(), escolherQuemVeAsFotos: vi.fn() }));
vi.mock("@/lib/perfil/marcar-itens", () => ({ marcarItens: vi.fn() }));
const endereco = vi.hoisted(() => ({ busca: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(endereco.busca) }));
beforeEach(() => {
  endereco.busca = "";
});

// Critérios em docs/features/ql-13-perfil.feature: "editar mostra a prévia, e só salvar muda o cartão", "o nome de
// usuário é opcional e só de uma pessoa", "a biografia é curta" e, na parte 4, os itens e o título.

const DA_ANA: Cartao = { nome: "Ana Lima", usuario: "analima", biografia: null, avatar: null, fundo: "fita", moldura: "simples", titulo: null, imagemDoAvatar: null, imagemDoFundo: null };

function abrir({ cartao = DA_ANA, resposta = { salvo: true } as RespostaDoCartao, itens = { ganhos: [], quests: 0, novos: [] } as ItensDoPerfil | null } = {}) {
  const usuario = userEvent.setup();
  const salvar = vi.fn(async () => resposta);
  render(<CartaoDoPerfil cartao={cartao} inicialDoEmail="A" desde="hoje" xp={0} itens={itens} fotos={{ quem: "amigos" }} salvar={salvar} />);
  const janela = () => screen.getByRole("dialog", { name: "Editar perfil" });
  const cartaoDoPerfil = () => screen.getByRole("region", { name: "Cartão de identidade" });
  return { usuario, salvar, janela, cartaoDoPerfil };
}

describe("CartaoDoPerfil", () => {
  // docs/features/ql-13-perfil.feature, "ninguém passa a mostrar uma foto sem saber" (23/12/2026).
  const FOTO = { caminho: "c", x: 50, y: 50, zoom: 1, url: "https://exemplo/eu.jpg" };
  function comFoto(fotos: EscolhaDasFotos | null, cartao: Cartao = { ...DA_ANA, imagemDoAvatar: FOTO }, escolher = vi.fn(async () => true)) {
    const elemento = (escolha: EscolhaDasFotos | null) => (
      <CartaoDoPerfil cartao={cartao} inicialDoEmail="A" desde="hoje" xp={0} itens={{ ganhos: [], quests: 0, novos: [] }} fotos={escolha} escolher={escolher} />
    );
    const { rerender } = render(elemento(fotos));
    const pergunta = () => screen.queryByRole("region", { name: "Quem pode ver suas fotos?" });
    return { usuario: userEvent.setup(), escolher, pergunta, servidorMandou: (escolha: EscolhaDasFotos) => rerender(elemento(escolha)) };
  }

  it.each<[string, EscolhaDasFotos | null, Cartao, boolean]>([
    ["foto guardada e sem escolha", { quem: null }, { ...DA_ANA, imagemDoAvatar: FOTO }, true],
    ["só a do fundo, sem escolha", { quem: null }, { ...DA_ANA, imagemDoFundo: FOTO }, true],
    ["sem foto", { quem: null }, DA_ANA, false],
    ["já escolheu", { quem: "eu" }, { ...DA_ANA, imagemDoAvatar: FOTO }, false],
    ["sem resposta do servidor", null, { ...DA_ANA, imagemDoAvatar: FOTO }, false],
  ])("CartaoDoPerfil_%s_PerguntaQuemVe", (_caso, fotos, cartao, esperado) => {
    // Act
    const { pergunta } = comFoto(fotos, cartao);
    // Assert
    expect(!!pergunta()).toBe(esperado);
  });

  it("CartaoDoPerfil_EscolherQuemVe_APerguntaSomeNaHoraEOFocoFica", async () => {
    // Arrange
    let gravar: (deu: boolean) => void = () => {};
    const { usuario, escolher, pergunta, servidorMandou } = comFoto({ quem: null }, undefined, vi.fn(() => new Promise<boolean>((pronto) => (gravar = pronto))));
    // Act
    await usuario.click(within(pergunta()!).getByRole("button", { name: "Todo mundo" }));
    // Assert
    expect(escolher).toHaveBeenCalledWith("todos");
    expect(pergunta()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar perfil" })).toHaveFocus();
    gravar(true);
    expect(await screen.findByText("Escolha salva.")).toBeVisible();
    // A escolha que o servidor mandar depois é a que vale.
    servidorMandou({ quem: null });
    expect(pergunta()).toBeInTheDocument();
  });

  it.each([
    ["o banco recusou", async () => false],
    ["sem conexão", async () => { throw new Error("Failed to fetch"); }],
  ])("CartaoDoPerfil_NaoDeuParaEscolher_%s_APerguntaVoltaComOAviso", async (_caso, falhar) => {
    // Arrange
    const { usuario, pergunta } = comFoto({ quem: null }, undefined, vi.fn(falhar as () => Promise<boolean>));
    // Act
    await usuario.click(within(pergunta()!).getByRole("button", { name: "Só amigos" }));
    // Assert
    expect(await screen.findByText("Não deu para salvar a escolha agora. Tente de novo.")).toBeVisible();
    expect(pergunta()).toBeInTheDocument();
  });

  it("CartaoDoPerfil_MexerNaJanela_SoAPreviaMuda", async () => {
    // Arrange
    const { usuario, janela, cartaoDoPerfil } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.clear(within(janela()).getByLabelText("Nome"));
    await usuario.type(within(janela()).getByLabelText("Nome"), "Ana dos Filmes");
    await usuario.type(within(janela()).getByLabelText("Biografia"), "Leio antes.");
    await usuario.click(within(janela()).getByRole("tab", { name: "Fundo" }));
    await usuario.click(within(janela()).getByRole("radio", { name: "Telhados" }));

    // Assert
    const previa = within(janela()).getByRole("region", { name: "Prévia do cartão" });
    expect(previa).toHaveTextContent("Ana dos Filmes");
    expect(previa).toHaveTextContent("Leio antes.");
    expect(previa.querySelector("[data-fundo]")).toHaveAttribute("data-fundo", "telhados");
    expect(cartaoDoPerfil()).toHaveTextContent("Ana Lima");
    expect(cartaoDoPerfil().querySelector("[data-fundo]")).toHaveAttribute("data-fundo", "fita");
  });

  it("CartaoDoPerfil_Salvar_MandaOCartaoInteiroFechaEAvisa", async () => {
    // Arrange
    const { usuario, salvar } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.click(screen.getByRole("radio", { name: "Claquete" }));
    await usuario.click(screen.getByRole("tab", { name: "Moldura" }));
    await usuario.click(screen.getByRole("radio", { name: "Quatro cores" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(salvar).toHaveBeenCalledWith({ nome: "Ana Lima", usuario: "analima", biografia: "", avatar: "claquete", fundo: "fita", moldura: "quatro-cores", titulo: null, imagemDoAvatar: null, imagemDoFundo: null });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Perfil atualizado.");
  });

  it("CartaoDoPerfil_Cancelar_NadaMudaEOFocoVoltaParaEditarPerfil", async () => {
    // Arrange
    const { usuario, salvar, cartaoDoPerfil } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.type(screen.getByLabelText("Nome"), " de Souza");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(salvar).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cartaoDoPerfil()).toHaveTextContent("Ana Lima");
    expect(screen.getByRole("button", { name: "Editar perfil" })).toHaveFocus();
  });

  it.each<[string, RespostaDoCartao | "sem rede"]>([
    ["o banco recusou", { erro: "Não deu para salvar agora. Tente de novo." }],
    ["sem conexão", "sem rede"],
  ])("CartaoDoPerfil_NaoDeuParaSalvar_%s_AJanelaFicaComTudoOQueEscrevi", async (_caso, resposta) => {
    // Arrange
    const usuario = userEvent.setup();
    const salvar = vi.fn(async () => {
      if (resposta === "sem rede") throw new Error("Failed to fetch");
      return resposta;
    });
    render(<CartaoDoPerfil cartao={DA_ANA} inicialDoEmail="A" desde="hoje" xp={0} itens={{ ganhos: [], quests: 0, novos: [] }} fotos={{ quem: "amigos" }} salvar={salvar} />);
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.type(screen.getByLabelText("Biografia"), "Leio antes.");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Biografia")).toHaveValue("Leio antes.");
    expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent("Não deu para salvar agora. Tente de novo.");
    expect(screen.getByRole("region", { name: "Cartão de identidade" })).not.toHaveTextContent("Leio antes.");
  });

  it.each([
    ["an", "De 3 a 20 letras minúsculas, números ou _."],
    ["ana.lima", "De 3 a 20 letras minúsculas, números ou _."],
    ["admin", "Este nome de usuário já tem dono."],
  ])("CartaoDoPerfil_NomeDeUsuario_%s_NaoSalvaEAvisaNoCampo", async (texto, aviso) => {
    // Arrange
    const { usuario, salvar } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.clear(screen.getByLabelText("Nome de usuário"));
    await usuario.type(screen.getByLabelText("Nome de usuário"), texto);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(salvar).not.toHaveBeenCalled();
    const campo = screen.getByLabelText("Nome de usuário");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription(aviso);
    expect(campo).toHaveFocus();
  });

  it("CartaoDoPerfil_NomeDeUsuarioDeOutraPessoa_OAvisoDoBancoVaiParaOCampo", async () => {
    // Arrange
    const { usuario } = abrir({ resposta: { erros: { usuario: "Este nome de usuário já tem dono." } } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Moldura" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(screen.getByRole("tab", { name: "Sobre" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("Nome de usuário")).toHaveAccessibleDescription("Este nome de usuário já tem dono.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("CartaoDoPerfil_NomeDeUsuario_AsMaiusculasViramMinusculasEOCampoParaEm20", async () => {
    // Arrange
    const { usuario } = abrir({ cartao: { ...DA_ANA, usuario: null } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.type(screen.getByLabelText("Nome de usuário"), "AnaLima");

    // Assert
    expect(screen.getByLabelText("Nome de usuário")).toHaveValue("analima");
    expect(screen.getByLabelText("Nome de usuário")).toHaveAttribute("maxLength", "20");
  });

  it.each([
    [76, "a".repeat(76), "44 letras sobrando"],
    [119, "a".repeat(119), "1 letra sobrando"],
    [121, "a".repeat(120), "0 letras sobrando"],
  ])("CartaoDoPerfil_BiografiaDe%iCaracteres_DizQuantasSobram", async (tamanho, fica, sobram) => {
    // Arrange
    const { usuario } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.click(screen.getByLabelText("Biografia"));
    await usuario.paste("a".repeat(tamanho));

    // Assert
    expect(screen.getByLabelText("Biografia")).toHaveValue(fica);
    expect(screen.getByLabelText("Biografia")).toHaveAccessibleDescription(sobram);
  });

  it.each([
    ["40 letras", "a".repeat(40), "a".repeat(40)],
    ["41 letras: para em 40", "a".repeat(41), "a".repeat(40)],
    ["41 emojis: para em 40, que contam um cada, como no banco", "🎬".repeat(41), "🎬".repeat(40)],
  ])("CartaoDoPerfil_Nome_%s", async (_caso, colado, fica) => {
    // Arrange
    const { usuario } = abrir({ cartao: { ...DA_ANA, nome: null } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.click(screen.getByLabelText("Nome"));
    await usuario.paste(colado);

    // Assert
    expect(screen.getByLabelText("Nome")).toHaveValue(fica);
  });

  it("CartaoDoPerfil_EscreverUmaBiografiaCurta_AbreNoCampoDaBiografia", async () => {
    // Arrange
    const { usuario } = abrir();

    // Act
    await usuario.click(screen.getByRole("button", { name: "Escrever uma biografia curta" }));

    // Assert
    expect(screen.getByRole("dialog", { name: "Editar perfil" })).toBeInTheDocument();
    expect(screen.getByLabelText("Biografia")).toHaveFocus();
  });

  const LIVRES: Record<string, string[]> = {
    Avatar: ["Inicial", "Claquete", "Televisão", "Controle", "Livro", "Coração", "Estrela"],
    Fundo: ["Fita virgem", "Telhados"],
    Moldura: ["Simples", "Quatro cores"],
    Título: ["O do meu nível, Aprendiz, e muda quando você sobe"],
  };
  it.each([
    ["Avatar", ["Projetor, 10 quests"], ["Fita, trancado, Chegue ao nível 3", "Fantasma, trancado, Chegue ao nível 12", "Foguete, trancado, Chegue ao nível 20"]],
    ["Fundo", ["Locadora, Nível 8"], ["Farol, trancado, Chegue ao nível 15", "Fora do ar, trancado, Chegue ao nível 20", "Sala escura, trancado, Complete uma meta de 12 filmes ou mais", "Barras de cor, trancado, Complete uma meta de 4 séries ou mais", "Luz de leitura, trancado, Complete uma meta de 4 livros ou mais", "Fliperama, trancado, Complete uma meta de 3 jogos ou mais"]],
    ["Moldura", ["Película, Primeira quest"], ["Carretel, trancado, Chegue ao nível 5", "Neon, trancado, Chegue ao nível 10", "Ouro, trancado, Chegue ao nível 30"]],
    ["Título", ["Rato de Sebo, Meta de livros"], ["Primeira Fila, trancado, Complete uma meta de 12 filmes ou mais", "Só Mais Um Episódio, trancado, Complete uma meta de 4 séries ou mais", "Última Ficha, trancado, Complete uma meta de 3 jogos ou mais"]],
  ])("CartaoDoPerfil_AParte%s_OsLivresOsGanhosEPorFimOsTrancados", async (parte, ganhos, trancados) => {
    // Arrange
    const { usuario } = abrir({ itens: { ganhos: ["avatar:projetor", "fundo:locadora", "moldura:pelicula", "titulo:rato-de-sebo"], quests: 10, novos: [] } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.click(screen.getByRole("tab", { name: parte }));

    // Assert
    const opcoes = screen.getAllByRole("radio");
    const nomes = [...LIVRES[parte], ...ganhos, ...trancados];
    expect(opcoes).toHaveLength(nomes.length);
    nomes.forEach((nome, lugar) => expect(opcoes[lugar]).toHaveAccessibleName(nome));
    expect(opcoes.filter((opcao) => (opcao as HTMLInputElement).disabled)).toHaveLength(trancados.length);
    expect(screen.getByRole("dialog")).not.toHaveTextContent(/conquista/i);
  });

  it("CartaoDoPerfil_TocarNumTrancado_NadaMuda", async () => {
    // Arrange
    const { usuario, janela } = abrir({ itens: { ganhos: [], quests: 4, novos: [] } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.click(screen.getByText(/^Complete 10 quests/));

    // Assert
    expect(screen.getByRole("radio", { name: "Inicial" })).toBeChecked();
    expect(within(janela()).getByRole("region", { name: "Prévia do cartão" }).querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
  });

  it("CartaoDoPerfil_EscolherOQueGanhei_APreviaMostraEVaiParaOBanco", async () => {
    // Arrange
    const { usuario, janela, salvar } = abrir({ itens: { ganhos: ["fundo:locadora", "titulo:rato-de-sebo"], quests: 0, novos: [] } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));
    await usuario.click(screen.getByRole("radio", { name: /^Locadora/ }));
    await usuario.click(screen.getByRole("tab", { name: "Título" }));
    await usuario.click(screen.getByRole("radio", { name: /^Rato de Sebo/ }));

    // Assert
    const previa = within(janela()).getByRole("region", { name: "Prévia do cartão" });
    expect(previa.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/locadora.webp");
    expect(previa).toHaveTextContent("Nível 1, Rato de Sebo");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ fundo: "locadora", titulo: "rato-de-sebo" }));
  });

  it("CartaoDoPerfil_VoltarAoTituloDoNivel_FicaSemEscolha", async () => {
    // Arrange
    const { usuario, salvar } = abrir({ cartao: { ...DA_ANA, titulo: "rato-de-sebo" }, itens: { ganhos: ["titulo:rato-de-sebo"], quests: 0, novos: [] } });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Título" }));

    // Act
    await usuario.click(screen.getByRole("radio", { name: /^O do meu nível/ }));
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ titulo: null }));
  });

  it("CartaoDoPerfil_SemRespostaDosItens_OsLivresContinuamEAPessoaFicaSabendo", async () => {
    // Arrange
    const { usuario } = abrir({ itens: null });
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));

    // Act
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));

    // Assert
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByText("Não deu para abrir os itens que se ganham agora. Recarregue a página.")).toBeInTheDocument();
  });

  it("CartaoDoPerfil_AsSetas_PassamDeUmaParteParaOutra", async () => {
    // Arrange
    const { usuario } = abrir();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    screen.getByRole("tab", { name: "Sobre" }).focus();

    // Act
    await usuario.keyboard("{ArrowRight}");
    const depoisDaDireita = document.activeElement;
    await usuario.keyboard("{ArrowLeft}{ArrowLeft}");

    // Assert
    expect(depoisDaDireita).toBe(screen.getByRole("tab", { name: "Avatar" }));
    expect(screen.getByRole("tab", { name: "Título" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Título" })).toHaveAttribute("aria-selected", "true");
  });
});

// "Do aviso até os itens" (fatia 10).
describe("CartaoDoPerfil, com itens novos", () => {
  const GANHOS = ["avatar:fita", "fundo:locadora", "fundo:sala-escura", "titulo:primeira-fila"];
  function abrirComNovos({ busca = "", novos = ["fundo:sala-escura", "titulo:primeira-fila"], marcar = vi.fn(async () => {}) } = {}) {
    endereco.busca = busca;
    render(<CartaoDoPerfil cartao={DA_ANA} inicialDoEmail="A" desde="hoje" xp={0} itens={{ ganhos: GANHOS, quests: 0, novos }} fotos={null} salvar={vi.fn()} marcar={marcar} />);
    return { usuario: userEvent.setup(), marcar };
  }

  it.each([
    ["avatar", "Avatar"],
    ["fundo", "Fundo, com item novo"],
    ["moldura", "Moldura"],
    ["titulo", "Título, com item novo"],
  ])("CartaoDoPerfil_OEnderecoPede_%s_AJanelaAbreNaquelaParte", (parte, nome) => {
    // Act
    abrirComNovos({ busca: `editar=${parte}` });
    // Assert: a parte aberta já não avisa na aba
    expect(screen.getByRole("tab", { selected: true })).toHaveAccessibleName(nome.replace(", com item novo", ""));
  });

  it.each(["", "editar=", "editar=outra", "outra=fundo"])("CartaoDoPerfil_OEndereco_'%s'_NaoAbreNada", (busca) => {
    // Act
    abrirComNovos({ busca });
    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("CartaoDoPerfil_AParteComUmNovo_MarcaSoEleEContaComoVistoSemTocar", () => {
    // Act
    const { marcar } = abrirComNovos({ busca: "editar=fundo" });
    // Assert
    expect(screen.getByRole("radio", { name: "Sala escura, novo, Meta de filmes" })).toBeEnabled();
    expect(screen.getByRole("radio", { name: "Locadora, Nível 8" })).toBeEnabled();
    expect(screen.getAllByText("Novo")).toHaveLength(1);
    expect(marcar.mock.calls).toEqual([[["fundo:sala-escura"], true]]);
  });

  it("CartaoDoPerfil_OutraParteComUmNovo_AAbaAvisaAteAPessoaAbrir", async () => {
    // Arrange
    const { usuario, marcar } = abrirComNovos({ busca: "editar=fundo" });
    // Act
    await usuario.click(screen.getByRole("tab", { name: "Título, com item novo" }));
    // Assert
    expect(screen.getByRole("tab", { name: "Título" })).toHaveAttribute("aria-selected", "true");
    expect(marcar).toHaveBeenLastCalledWith(["titulo:primeira-fila"], true);
    // O "Novo" continua enquanto a janela está aberta.
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));
    expect(screen.getByRole("radio", { name: "Sala escura, novo, Meta de filmes" })).toBeInTheDocument();
  });

  it("CartaoDoPerfil_UmaParteSemNovos_NaoMarcaNada", async () => {
    // Arrange
    const { usuario, marcar } = abrirComNovos();
    // Act
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    // Assert
    expect(marcar).not.toHaveBeenCalled();
  });

  it("CartaoDoPerfil_FecharEAbrirDeNovo_OQueViNaoEMaisNovoEOEnderecoVoltaAoNormal", async () => {
    // Arrange
    window.history.replaceState(null, "", "/perfil?editar=fundo");
    const { usuario } = abrirComNovos({ busca: "editar=fundo" });
    // Act: fechar limpa o endereço, e o Next o lê de novo
    endereco.busca = "";
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    // Assert
    expect(window.location.pathname + window.location.search).toBe("/perfil");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Editar perfil" }));
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));
    expect(screen.queryByText("Novo")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Título, com item novo" })).toBeInTheDocument();
  });
});
