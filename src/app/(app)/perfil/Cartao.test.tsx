import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CartaoNaTela as DadosDoCartao } from "@/lib/conta/imagens";
import { Cartao } from "./Cartao";

// Critérios em docs/features/ql-13-perfil.feature, "o cartão é a primeira coisa do Perfil".

const DA_ANA: DadosDoCartao = {
  nome: "Ana Lima",
  usuario: "analima",
  biografia: "Leio o livro antes do filme.",
  avatar: "estrela",
  fundo: "telhados",
  moldura: "quatro-cores", titulo: null,
  imagemDoAvatar: null,
  imagemDoFundo: null,
};
const DE_QUEM_CHEGOU: DadosDoCartao = { nome: null, usuario: null, biografia: null, avatar: null, fundo: "fita", moldura: "simples", titulo: null, imagemDoAvatar: null, imagemDoFundo: null };

describe("Cartao", () => {
  it("Cartao_Preenchido_MostraQuemEAPessoaEONivel", () => {
    // Act
    const { container } = render(<Cartao cartao={DA_ANA} inicialDoEmail="A" desde="3 de março de 2024" xp={126_600} />);

    // Assert
    const cartao = screen.getByRole("region", { name: "Cartão de identidade" });
    expect(screen.getByRole("heading", { level: 1, name: "Ana Lima" })).toBeInTheDocument();
    expect(cartao).toHaveTextContent("@analima");
    expect(cartao).toHaveTextContent("Leio o livro antes do filme.");
    expect(cartao).toHaveTextContent("No Quest Log desde 3 de março de 2024");
    expect(cartao).toHaveTextContent("126.600 XP no total");
    expect(cartao).toHaveTextContent("Faltam 9.400 XP para o nível 17");
    expect(container.querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "estrela");
    expect(container.querySelector("[data-moldura]")).toHaveAttribute("data-moldura", "quatro-cores");
    expect(container.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/telhados.webp");
  });

  it("Cartao_ComUmTituloEscolhido_ONivelFicaEOTituloDeleNao", () => {
    // Act
    render(<Cartao cartao={{ ...DA_ANA, titulo: "rato-de-sebo" }} inicialDoEmail="A" desde="hoje" xp={126_600} />);

    // Assert
    expect(screen.getByText("Rato de Sebo").closest("p")).toHaveTextContent("Nível 16, Rato de Sebo, 126.600 XP no total");
    expect(screen.queryByText("Veterano")).not.toBeInTheDocument();
  });

  it("Cartao_DeQuemAcabouDeChegar_SeuPerfilAInicialDoEmailEAFitaVirgem", () => {
    // Act
    const { container } = render(<Cartao cartao={DE_QUEM_CHEGOU} inicialDoEmail="A" desde="hoje" xp={0} />);

    // Assert
    const cartao = screen.getByRole("region", { name: "Cartão de identidade" });
    expect(screen.getByRole("heading", { level: 1, name: "Seu perfil" })).toBeInTheDocument();
    expect(container.querySelector("[data-avatar]")).toHaveTextContent("A");
    expect(container.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/fita.webp");
    expect(cartao).toHaveTextContent("No Quest Log desde hoje");
    expect(cartao).not.toHaveTextContent("@");
  });

  it("Cartao_ONivel_OLeitorDeTelaOuveOMesmoQueSeVe", () => {
    // Act
    render(<Cartao cartao={DA_ANA} inicialDoEmail="A" desde="hoje" xp={126_600} />);

    // Assert
    expect(screen.getByText("Veterano").closest("p")).toHaveTextContent("Nível 16, Veterano, 126.600 XP no total");
    const barra = screen.getByRole("progressbar", { name: "XP até o nível 17" });
    expect(barra).toHaveAttribute("aria-valuenow", "6600");
    expect(barra).toHaveAttribute("aria-valuemax", "16000");
    expect(barra).toHaveAttribute("aria-valuetext", "Faltam 9.400 XP para o nível 17");
  });

  it("Cartao_SemOXp_AvisaEMostraORestoDoCartao", () => {
    // Act
    render(<Cartao cartao={DA_ANA} inicialDoEmail="A" desde={null} xp={null} />);

    // Assert
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para abrir o seu nível agora. Recarregue a página.");
    expect(screen.getByRole("heading", { level: 1, name: "Ana Lima" })).toBeInTheDocument();
    expect(screen.queryByText(/No Quest Log desde/)).not.toBeInTheDocument();
  });

  it("Cartao_NaPrevia_ONomeNaoEOTituloDaPagina", () => {
    // Act
    render(<Cartao previa cartao={DA_ANA} inicialDoEmail="A" desde="hoje" xp={0} />);

    // Assert
    expect(screen.getByRole("region", { name: "Prévia do cartão" })).toHaveTextContent("Ana Lima");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
