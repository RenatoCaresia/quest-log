import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Estante } from "./Estante";

const navegacao = vi.hoisted(() => ({ caminho: "/inicio" }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.caminho, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  // O jsdom não troca de página: o clique chega ao onClick do Link, e a navegação para aí.
  default: ({ href, children, onClick, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a
      href={href}
      {...resto}
      onClick={(evento) => {
        onClick?.(evento);
        evento.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

function desenharEstante() {
  const estante = () => <Estante perfil={<a href="/perfil">Seu perfil</a>} sair={<button type="submit">Sair</button>} />;
  const { rerender } = render(estante());
  return {
    /** O endereço muda, por qualquer caminho: uma tecla, um cartão da página ou o Voltar. */
    irPara(caminho: string) {
      navegacao.caminho = caminho;
      rerender(estante());
    },
  };
}

// Critérios em docs/features/s2-02-barra-do-app.feature, regra das teclas do deck no computador.
describe("Estante", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
  });

  it("estante_Sempre_TemInicioBacklogEQuestsComoTeclas", () => {
    // Arrange
    desenharEstante();

    // Act
    const teclas = within(screen.getByRole("navigation", { name: "Principal" })).getAllByRole("link");

    // Assert: o nome de cada tecla aparece uma vez só, mesmo com a legenda embaixo dela
    expect(teclas).toHaveLength(3);
    expect(teclas[0]).toHaveAccessibleName("Início");
    expect(teclas[1]).toHaveAccessibleName("Backlog");
    expect(teclas[2]).toHaveAccessibleName("Quests");
  });

  it("estante_NoInicio_TeclaDoInicioTravadaEPaginaAtual", () => {
    // Arrange
    desenharEstante();

    // Act
    const inicio = screen.getByRole("link", { name: "Início" });

    // Assert
    expect(inicio).toHaveAttribute("aria-current", "page");
    expect(inicio).toHaveAttribute("data-travada", "true");
  });

  it.each(["/busca", "/busca/tmdb-filme-438631"])("estante_Em%s_NenhumaTeclaTravadaEOCampoDestacado", (caminho) => {
    // Arrange
    navegacao.caminho = caminho;
    desenharEstante();

    // Act
    const principal = screen.getByRole("navigation", { name: "Principal" });
    const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });

    // Assert
    expect(principal.querySelectorAll("[aria-current]")).toHaveLength(0);
    expect(principal.querySelectorAll("[data-travada]")).toHaveLength(0);
    expect(campo.closest(".campo-de-busca")).toHaveAttribute("data-atual");
  });

  it("estante_ApertarOBacklogNoInicio_TravaOBacklogESoltaOInicio", async () => {
    // Arrange: o endereço continua /inicio enquanto o Backlog carrega
    desenharEstante();
    const backlog = screen.getByRole("link", { name: "Backlog" });

    // Act
    await userEvent.click(backlog);

    // Assert: a trava muda na hora, mas a página atual só muda com o endereço
    expect(backlog).toHaveAttribute("data-travada", "true");
    expect(screen.getByRole("link", { name: "Início" })).not.toHaveAttribute("data-travada");
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });

  it("estante_CtrlCliqueNoBacklog_NaoTrava", async () => {
    // Arrange: com o Ctrl o Backlog abre em outra aba, e esta tela fica no Início
    desenharEstante();
    const usuario = userEvent.setup();

    // Act
    await usuario.keyboard("{Control>}");
    await usuario.click(screen.getByRole("link", { name: "Backlog" }));
    await usuario.keyboard("{/Control}");

    // Assert
    expect(screen.getByRole("link", { name: "Backlog" })).not.toHaveAttribute("data-travada");
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("data-travada", "true");
  });

  it("estante_VoltaAoPerfilPeloCartaoDoInicio_SoOPerfilFicaMarcado", async () => {
    // Arrange: a tecla do Início foi apertada no Perfil, e o Início abriu
    navegacao.caminho = "/perfil";
    const { irPara } = desenharEstante();
    await userEvent.click(screen.getByRole("link", { name: "Início" }));
    irPara("/inicio");

    // Act: o cartão "Seu resumo" leva de volta ao Perfil, sem passar pelas teclas
    irPara("/perfil");

    // Assert
    const principal = screen.getByRole("navigation", { name: "Principal" });
    expect(principal.querySelectorAll("[data-travada]")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Seu perfil" }).closest(".destaque-do-perfil")).toHaveAttribute("data-atual", "true");
  });

  it("estante_NoPerfil_PerfilDestacado", () => {
    // Arrange
    navegacao.caminho = "/perfil";
    desenharEstante();

    // Act
    const destaque = screen.getByRole("link", { name: "Seu perfil" }).closest(".destaque-do-perfil");

    // Assert
    expect(destaque).toHaveAttribute("data-atual", "true");
  });
});
