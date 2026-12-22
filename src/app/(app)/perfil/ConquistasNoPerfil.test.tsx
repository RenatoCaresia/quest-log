import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ConquistaNaTela } from "@/lib/conquistas/tela";
import { ConquistasNoPerfil } from "./ConquistasNoPerfil";

vi.mock("./acoes", () => ({ guardarFixadas: vi.fn() }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

// Inventada, como tudo o que é teste das conquistas.
const DOIS_FAROIS: ConquistaNaTela = {
  id: "d-1",
  nome: "Dois Faróis",
  frase: "Um de zinco, um de sal.",
  raridade: "incomum",
  xp: "+1.000 XP",
  data: "3 de março",
  obras: [
    { midia: "filme", titulo: "Farol de Zinco" },
    { midia: "livro", titulo: "Farol de Sal" },
  ],
};

const outra = (id: string, nome: string): ConquistaNaTela => ({ ...DOIS_FAROIS, id, nome });
const desenhar = (props: Partial<ComponentProps<typeof ConquistasNoPerfil>> = {}) =>
  render(<ConquistasNoPerfil conquistas={[DOIS_FAROIS]} porRaridade={{ incomum: 1, rara: 0, epica: 0, lendaria: 0 }} doAno={null} fixadas={[]} {...props} />);
const abrirODetalhe = async () => {
  await userEvent.click(screen.getByRole("button", { name: /Dois Faróis/ }));
  return screen.getByRole("dialog", { name: "Dois Faróis" });
};

// O cenário "Depois da primeira descoberta" de docs/features/ql-06-conquistas.feature.
describe("ConquistasNoPerfil", () => {
  it("conquistasNoPerfil_UmaDescoberta_AQuantidadeEASalaDeTrofeus", () => {
    // Act
    desenhar();

    // Assert
    const secao = screen.getByRole("region", { name: "Conquistas" });
    expect(within(secao).getByText("1 descoberta")).toBeInTheDocument();
    expect(within(secao).getByRole("link", { name: "Sala de troféus" })).toHaveAttribute("href", "/perfil/conquistas");
  });

  it.each([
    ["com três deste ano", "3 delas em 2026", "1 descoberta, 3 delas em 2026"],
    ["sem nenhuma deste ano", null, "1 descoberta"],
  ])("conquistasNoPerfil_%s_OResumo", (_, doAno, esperado) => {
    // Act
    desenhar({ doAno });

    // Assert
    expect(screen.getByText("1 descoberta").closest("p")).toHaveTextContent(new RegExp(`^${esperado}$`));
  });

  it("conquistasNoPerfil_UmaIncomum_AsQuatroRaridadesNaOrdemCadaUmaComOFiltro", () => {
    // Act
    desenhar();

    // Assert
    const raridades = within(screen.getByRole("list", { name: "Por raridade" })).getAllByRole("link");
    expect(raridades.map((raridade) => raridade.textContent)).toEqual(["1 Incomum", "0 Rara", "0 Épica", "0 Lendária"]);
    expect(raridades.map((raridade) => raridade.getAttribute("href"))).toEqual(
      ["incomum", "rara", "epica", "lendaria"].map((raridade) => `/perfil/conquistas?raridade=${raridade}`),
    );
  });

  it("conquistasNoPerfil_QuatroDescobertas_AsTresMaisRecentesNaOrdem", () => {
    // Act
    desenhar({ conquistas: [DOIS_FAROIS, outra("d-2", "Três Portas"), outra("d-3", "Luz Acesa"), outra("d-4", "Maré Cheia")] });

    // Assert
    const recentes = within(screen.getByRole("list", { name: "Mais recentes" })).getAllByRole("button");
    expect(recentes.map((recente) => recente.textContent)).toEqual([
      "Dois Faróis Incomum · 3 de março +1.000 XP",
      "Três Portas Incomum · 3 de março +1.000 XP",
      "Luz Acesa Incomum · 3 de março +1.000 XP",
    ]);
  });
});

// O cenário "Rever uma descoberta".
describe("o detalhe de uma conquista", () => {
  it("detalhe_Aberto_AFraseADataOXpEAsObras", async () => {
    // Arrange
    desenhar();

    // Act
    const detalhe = await abrirODetalhe();

    // Assert
    expect(within(detalhe).getByText("Um de zinco, um de sal.")).toBeInTheDocument();
    expect(within(detalhe).getByText("Incomum · +1.000 XP")).toBeInTheDocument();
    expect(within(detalhe).getByText("Descoberta em 3 de março")).toBeInTheDocument();
    expect(within(detalhe).getByRole("heading", { name: "As obras que você concluiu" })).toBeInTheDocument();
    expect(within(detalhe).getAllByRole("listitem").map((obra) => obra.textContent)).toEqual(["Farol de Zinco Filme", "Farol de Sal Livro"]);
  });

  it("detalhe_SemNenhumaObra_NaoDeixaUmTituloVazio", async () => {
    // Arrange: uma descoberta que não veio de uma obra
    desenhar({ conquistas: [{ ...DOIS_FAROIS, obras: [] }] });

    // Act
    const detalhe = await abrirODetalhe();

    // Assert
    expect(within(detalhe).queryByRole("heading", { name: /que você concluiu/ })).not.toBeInTheDocument();
    expect(within(detalhe).queryByRole("list")).not.toBeInTheDocument();
    expect(within(detalhe).getByText("Descoberta em 3 de março")).toBeInTheDocument();
  });

  it("detalhe_Aberto_OFocoComecaNoNome", async () => {
    // Arrange
    desenhar();

    // Act
    const detalhe = await abrirODetalhe();

    // Assert: uma lista comprida de obras abre do alto, e não no Fechar
    expect(within(detalhe).getByRole("heading", { name: "Dois Faróis" })).toHaveFocus();
  });

  it("detalhe_Fechar_SaiDaTela", async () => {
    // Arrange
    desenhar();
    const detalhe = await abrirODetalhe();

    // Act
    await userEvent.click(within(detalhe).getByRole("button", { name: "Fechar" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
