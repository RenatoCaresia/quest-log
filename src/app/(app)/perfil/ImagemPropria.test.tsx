import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CartaoNaTela } from "@/lib/conta/imagens";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import type { RespostaDoCartao } from "./acoes";
import { Cartao } from "./Cartao";
import { EditarPerfil } from "./EditarPerfil";

vi.mock("./acoes", () => ({ salvarCartao: vi.fn(), prepararEnvioDaImagem: vi.fn() }));

// Critérios em docs/features/ql-13-perfil.feature, "Fatia 3: as imagens próprias".

const CINCO_MB = 5 * 1024 * 1024;
const CAMINHO = "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b/avatar-3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f.jpg";
const DA_ANA: CartaoNaTela = { nome: "Ana Lima", usuario: null, biografia: null, avatar: null, fundo: "fita", moldura: "simples", titulo: null, imagemDoAvatar: null, imagemDoFundo: null };

/** Um arquivo do tamanho dito, sem ocupar a memória de verdade. */
function arquivo(nome: string, tipo: string, tamanho = 1000) {
  const novo = new File(["x"], nome, { type: tipo });
  Object.defineProperty(novo, "size", { value: tamanho });
  return novo;
}

function abrir({
  cartao = DA_ANA,
  copiar = vi.fn(async () => new Blob(["copia"], { type: "image/jpeg" })),
  // O envio demora um pouco, como de verdade: um teste que confere sem esperar falha sempre, e não às vezes.
  enviarCopia = vi.fn((): Promise<string | null> => new Promise((pronto) => setTimeout(() => pronto(CAMINHO), 30))),
  resposta = { salvo: true } as RespostaDoCartao,
  fotos = { quem: "amigos" } as EscolhaDasFotos | null,
} = {}) {
  // O seletor de arquivos do sistema já esconde o que não é imagem, mas dá para escolher "Todos os arquivos".
  const usuario = userEvent.setup({ applyAccept: false });
  const salvar = vi.fn(async () => resposta);
  const aoTerminar = vi.fn();
  render(
    <EditarPerfil
      cartao={cartao}
      inicialDoEmail="A"
      desde="hoje"
      xp={0}
      itens={{ ganhos: [], quests: 0, novos: [] }}
      fotos={fotos}
      comecarPor="cartao"
      aoVerItens={vi.fn()}
      salvar={salvar}
      enviarCopia={enviarCopia}
      copiar={copiar}
      aoTerminar={aoTerminar}
      aoFechar={vi.fn()}
    />,
  );
  const janela = () => screen.getByRole("dialog", { name: "Editar perfil" });
  const previa = () => within(janela()).getByRole("region", { name: "Prévia do cartão" });
  return { usuario, salvar, copiar, enviarCopia, aoTerminar, janela, previa };
}

beforeEach(() => {
  let proximo = 0;
  URL.createObjectURL = vi.fn(() => `blob:aparelho/${++proximo}`);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

describe("ImagemPropria", () => {
  // docs/features/ql-13-perfil.feature, "ninguém passa a mostrar uma foto sem saber" (23/12/2026).
  it.each<[string, EscolhaDasFotos | null, string | null]>([
    ["todo mundo", { quem: "todos" }, "Quem tem conta no Quest Log pode ver esta foto."],
    ["só amigos", { quem: "amigos" }, "Seus amigos podem ver esta foto."],
    ["só eu", { quem: "eu" }, "Só você vê esta foto."],
    ["sem escolha", { quem: null }, "Só você vê esta foto."],
    ["sem resposta do servidor", null, null],
  ])("ImagemPropria_FotoEmUso_%s_DizQuemVeComOCaminho", async (_caso, fotos, aviso) => {
    // Arrange
    const imagem = { caminho: CAMINHO, x: 50, y: 50, zoom: 1, url: "https://exemplo/eu.jpg" };
    const { usuario, janela } = abrir({ cartao: { ...DA_ANA, avatar: "imagem", imagemDoAvatar: imagem }, fotos });
    // Act
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    // Assert
    const caminho = within(janela()).queryByRole("link", { name: /^Privacidade ?\(abre em outra aba\)$/ });
    expect(caminho?.getAttribute("href") ?? null).toBe(aviso && "/inicio/amigos?janela=privacidade");
    if (aviso) expect(within(janela()).getByText(aviso)).toBeVisible();
    // Com um desenho escolhido, não há foto à vista de ninguém.
    await usuario.click(screen.getByRole("radio", { name: "Claquete" }));
    expect(within(janela()).queryByRole("link", { name: /Privacidade/ })).not.toBeInTheDocument();
  });

  it("ImagemPropria_ImportarNoAvatar_ACopiaViraAEscolhidaNaPrevia", async () => {
    // Arrange
    const { usuario, copiar, previa } = abrir();
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    const foto = arquivo("ferias.png", "image/png");

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), foto);

    // Assert
    expect(copiar).toHaveBeenCalledWith(foto, "avatar");
    expect(screen.getByRole("radio", { name: "Sua imagem" })).toBeChecked();
    expect(previa().querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "imagem");
    expect(previa().querySelector("[data-avatar] img")).toHaveAttribute("src", "blob:aparelho/1");
    expect(screen.getByRole("button", { name: "Posição da imagem: arraste ou use as setas" })).toBeInTheDocument();
  });

  it.each([
    ["JPG de 5 MB exatos", arquivo("foto.jpg", "image/jpeg", CINCO_MB), null],
    ["WebP", arquivo("foto.webp", "image/webp"), null],
    ["PNG com 1 byte a mais que 5 MB", arquivo("foto.png", "image/png", CINCO_MB + 1), "A imagem passa de 5 MB. Escolha uma menor."],
    ["PDF", arquivo("conta.pdf", "application/pdf"), "Escolha uma imagem JPG, PNG ou WebP."],
    ["sem tipo nenhum", arquivo("foto", ""), "Escolha uma imagem JPG, PNG ou WebP."],
  ])("ImagemPropria_Arquivo_%s_AvisaOuAceita", async (_caso, escolhido, aviso) => {
    // Arrange
    const { usuario, copiar } = abrir();
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), escolhido);

    // Assert
    if (aviso) {
      expect(screen.getByRole("alert")).toHaveTextContent(aviso);
      expect(copiar).not.toHaveBeenCalled();
      expect(screen.queryByRole("radio", { name: "Sua imagem" })).not.toBeInTheDocument();
    } else {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Sua imagem" })).toBeChecked();
    }
  });

  it("ImagemPropria_PdfComNomeDeJpg_AvisaQueNaoAbriuENadaMuda", async () => {
    // Arrange
    const copiar = vi.fn(async () => {
      throw new Error("The source image cannot be decoded.");
    });
    const { usuario, previa } = abrir({ copiar });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("conta.jpg", "image/jpeg"));

    // Assert
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível abrir esta imagem. Tente outra.");
    expect(previa().querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
  });

  it("ImagemPropria_AvisoDeUmArquivo_SaiAoEscolherOutroQueServe", async () => {
    // Arrange
    const { usuario } = abrir();
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("conta.pdf", "application/pdf"));

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));

    // Assert
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("JPG, PNG ou WebP, até 5 MB.")).toBeInTheDocument();
  });

  it("ImagemPropria_SetasEZoom_MudamOPedacoNaPreviaENoQuadro", async () => {
    // Arrange
    const { usuario, previa } = abrir();
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));
    const quadro = screen.getByRole("button", { name: "Posição da imagem: arraste ou use as setas" });

    // Act
    quadro.focus();
    await usuario.keyboard("{ArrowRight}{ArrowRight}{ArrowUp}");
    fireEvent.change(screen.getByRole("slider", { name: "Zoom" }), { target: { value: "2" } });

    // Assert
    for (const imagem of [quadro.querySelector("img"), previa().querySelector("[data-avatar] img")]) {
      expect(imagem).toHaveStyle({ objectPosition: "58% 46%", transform: "scale(2)" });
    }
  });

  it("ImagemPropria_SetaNaBorda_NaoPassaDoLimite", async () => {
    // Arrange
    const cartao = { ...DA_ANA, avatar: "imagem" as const, imagemDoAvatar: { caminho: CAMINHO, x: 100, y: 0, zoom: 1, url: "https://balde/a.jpg" } };
    const { usuario } = abrir({ cartao });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    const quadro = screen.getByRole("button", { name: "Posição da imagem: arraste ou use as setas" });

    // Act
    quadro.focus();
    await usuario.keyboard("{ArrowRight}{ArrowUp}");

    // Assert
    expect(quadro.querySelector("img")).toHaveStyle({ objectPosition: "100% 0%" });
  });

  it("ImagemPropria_VoltarParaUmDesenho_AImagemContinuaNasOpcoes", async () => {
    // Arrange
    const cartao = { ...DA_ANA, avatar: "imagem" as const, imagemDoAvatar: { caminho: CAMINHO, x: 40, y: 30, zoom: 1.5, url: "https://balde/a.jpg" } };
    const { usuario, salvar } = abrir({ cartao });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.click(screen.getByRole("radio", { name: "Claquete" }));
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(screen.queryByRole("button", { name: /Posição da imagem/ })).not.toBeInTheDocument();
    expect(salvar).toHaveBeenCalledWith(
      expect.objectContaining({ avatar: "claquete", imagemDoAvatar: { caminho: CAMINHO, x: 40, y: 30, zoom: 1.5 } }),
    );
  });

  it("ImagemPropria_ApagarImagemDoAvatar_VoltaParaAInicialESaiDasOpcoes", async () => {
    // Arrange
    const cartao = { ...DA_ANA, avatar: "imagem" as const, imagemDoAvatar: { caminho: CAMINHO, x: 50, y: 50, zoom: 1, url: "https://balde/a.jpg" } };
    const { usuario, salvar, previa } = abrir({ cartao });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Apagar imagem" }));

    // Assert
    expect(previa().querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    expect(screen.queryByRole("radio", { name: "Sua imagem" })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ avatar: null, imagemDoAvatar: null }));
  });

  it("ImagemPropria_ApagarImagemDoFundo_VoltaParaAFitaVirgem", async () => {
    // Arrange
    const imagemDoFundo = { caminho: CAMINHO.replace("avatar-", "fundo-"), x: 50, y: 50, zoom: 1, url: "https://balde/f.jpg" };
    const { usuario, salvar, previa } = abrir({ cartao: { ...DA_ANA, fundo: "imagem", imagemDoFundo } });
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Apagar imagem" }));

    // Assert
    expect(previa().querySelector("[data-fundo]")).toHaveAttribute("data-fundo", "fita");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ fundo: "fita", imagemDoFundo: null }));
  });

  it("ImagemPropria_ImportarNoFundo_APreviaMostraComAsLinhasDoCartao", async () => {
    // Arrange
    const { usuario, copiar, previa } = abrir();
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("praia.jpg", "image/jpeg"));

    // Assert
    expect(copiar).toHaveBeenCalledWith(expect.any(File), "fundo");
    expect(screen.getByRole("radio", { name: "Sua imagem" })).toBeChecked();
    expect(previa().querySelector("[data-fundo]")).toHaveAttribute("data-fundo", "imagem");
    expect(previa().querySelector("[data-fundo] img")).toHaveAttribute("src", "blob:aparelho/1");
  });

  it("ImagemPropria_SalvarComImagemNova_EnviaACopiaAntesESalvaOCaminho", async () => {
    // Arrange
    const copia = new Blob(["copia"], { type: "image/jpeg" });
    const { usuario, salvar, enviarCopia, aoTerminar } = abrir({ copiar: vi.fn(async () => copia) });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    await waitFor(() => expect(aoTerminar).toHaveBeenCalledWith("Perfil atualizado."));
    expect(enviarCopia).toHaveBeenCalledWith("avatar", copia);
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ avatar: "imagem", imagemDoAvatar: { caminho: CAMINHO, x: 50, y: 50, zoom: 1 } }));
  });

  it("ImagemPropria_SalvarEnquantoACopiaFica_EsperaEMandaAImagemNova", async () => {
    // Arrange
    let pronta: (copia: Blob) => void = () => {};
    const copiar = vi.fn(() => new Promise<Blob>((resolver) => (pronta = resolver)));
    const { usuario, salvar } = abrir({ copiar });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));

    // Act
    await usuario.click(screen.getByRole("button", { name: /Salvar|Preparando/ }));
    const enquantoPrepara = salvar.mock.calls.length;
    pronta(new Blob(["copia"], { type: "image/jpeg" }));
    await usuario.click(await screen.findByRole("button", { name: "Salvar" }));

    // Assert
    expect(enquantoPrepara).toBe(0);
    await waitFor(() => expect(salvar).toHaveBeenCalledTimes(1));
    expect(salvar).toHaveBeenCalledWith(expect.objectContaining({ avatar: "imagem", imagemDoAvatar: expect.objectContaining({ caminho: CAMINHO }) }));
  });

  it("ImagemPropria_EnquantoACopiaFica_OBotaoDiz", async () => {
    // Arrange
    const copiar = vi.fn(() => new Promise<Blob>(() => {}));
    const { usuario } = abrir({ copiar });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));

    // Act
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));

    // Assert
    expect(screen.getByRole("button", { name: "Preparando a imagem…" })).toBeDisabled();
  });

  it("ImagemPropria_EnvioFalhou_AvisaNaJanelaENaoSalva", async () => {
    // Arrange
    const { usuario, salvar, janela } = abrir({ enviarCopia: vi.fn(async () => null) });
    await usuario.click(screen.getByRole("tab", { name: "Fundo" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("praia.jpg", "image/jpeg"));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Assert
    expect(await within(janela()).findByRole("alert")).toHaveTextContent("Não deu para enviar a imagem agora. Tente de novo.");
    expect(salvar).not.toHaveBeenCalled();
  });

  it("ImagemPropria_TentarDeNovoDepoisDoCartaoFalhar_NaoEnviaAImagemDuasVezes", async () => {
    // Arrange
    const { usuario, salvar, enviarCopia } = abrir({ resposta: { erro: "Não deu para salvar agora. Tente de novo." } });
    await usuario.click(screen.getByRole("tab", { name: "Avatar" }));
    await usuario.upload(screen.getByLabelText("Importar imagem"), arquivo("foto.png", "image/png"));
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));
    await screen.findByText("Não deu para salvar agora. Tente de novo.");

    // Act
    await usuario.click(await screen.findByRole("button", { name: "Salvar" }));

    // Assert
    await waitFor(() => expect(salvar).toHaveBeenCalledTimes(2));
    expect(enviarCopia).toHaveBeenCalledTimes(1);
    expect(salvar).toHaveBeenLastCalledWith(expect.objectContaining({ imagemDoAvatar: expect.objectContaining({ caminho: CAMINHO }) }));
  });
});

describe("Cartao com as imagens próprias", () => {
  it("Cartao_ComAsImagens_MostraOPedacoEscolhidoNoAvatarENoFundo", () => {
    // Arrange
    const cartao: CartaoNaTela = {
      ...DA_ANA,
      avatar: "imagem",
      fundo: "imagem",
      imagemDoAvatar: { caminho: CAMINHO, x: 40, y: 30, zoom: 1.5, url: "https://balde/a.jpg" },
      imagemDoFundo: { caminho: CAMINHO.replace("avatar-", "fundo-"), x: 10, y: 90, zoom: 1, url: "https://balde/f.jpg" },
    };

    // Act
    const { container } = render(<Cartao cartao={cartao} inicialDoEmail="A" desde="hoje" xp={0} />);

    // Assert
    expect(container.querySelector("[data-avatar] img")).toHaveAttribute("src", "https://balde/a.jpg");
    expect(container.querySelector("[data-avatar] img")).toHaveStyle({ objectPosition: "40% 30%", transform: "scale(1.5)" });
    expect(container.querySelector("[data-fundo]")).toHaveAttribute("data-fundo", "imagem");
    expect(container.querySelector("[data-fundo] img")).toHaveAttribute("src", "https://balde/f.jpg");
  });

  it("Cartao_ImagemSemEndereco_MostraAInicialEAFita", () => {
    // Arrange
    const cartao: CartaoNaTela = {
      ...DA_ANA,
      avatar: "imagem",
      fundo: "imagem",
      imagemDoAvatar: { caminho: CAMINHO, x: 50, y: 50, zoom: 1, url: "" },
      imagemDoFundo: { caminho: CAMINHO.replace("avatar-", "fundo-"), x: 50, y: 50, zoom: 1, url: "" },
    };

    // Act
    const { container } = render(<Cartao cartao={cartao} inicialDoEmail="A" desde="hoje" xp={0} />);

    // Assert
    expect(container.querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    expect(container.querySelector("[data-avatar]")).toHaveTextContent("A");
    expect(container.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/fita.webp");
  });
});
