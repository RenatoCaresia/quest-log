import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gravacoesDoBacklog, gravarNaFicha } from "@/lib/backlog/gravacoes";
import { VoltarAoBacklog } from "./VoltarAoBacklog";

vi.mock("next/link", () => ({
  default: ({ href, children, scroll, ...resto }: ComponentProps<"a"> & { href: string; scroll?: boolean }) => (
    <a href={href} data-sem-subir={scroll === false || undefined} {...resto}>
      {children}
    </a>
  ),
}));
// O id vem do endereço, como no Next: /backlog/<id>.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
  useParams: () => ({ id: window.location.pathname.split("/")[2] }),
}));

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("VoltarAoBacklog", () => {
  it("voltarAoBacklog_ItemAbertoComFiltros_VoltaComOsFiltros", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?midia=livro&status=concluido");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Backlog" })).toHaveAttribute("href", "/backlog?midia=livro&status=concluido");
  });

  it("voltarAoBacklog_ComOutrosParametros_LevaSoOsFiltros", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?utm=x&midia=podcast&ano=2026");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Backlog" })).toHaveAttribute("href", "/backlog?status=concluido&ano=2026");
  });

  it("voltarAoBacklog_VindoDoHistorico_VoltaAoMesmoRecorte", () => {
    // Arrange: a linha do histórico abre a ficha com o filtro e quantas linhas estavam à vista (QL-13)
    window.history.replaceState(null, "", "/backlog/tmdb-1?ver=obras&linhas=48&de=historico");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Histórico" })).toHaveAttribute("href", "/perfil/historico?ver=obras&linhas=48");
  });

  it("voltarAoBacklog_VindoDoInicio_VoltaAoInicioComOCardNaAncora", () => {
    // Arrange: o card do Início abre a ficha com ?de=inicio (QL-08)
    window.history.replaceState(null, "", "/backlog/tmdb-serie-1?de=inicio");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    // O card na âncora: o Início devolve o foco a ele (o Início em lista, 14/12/2026)
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("href", "/inicio#card-tmdb-serie-1");
    expect(screen.queryByRole("link", { name: "Backlog" })).toBeNull();
  });
});

describe("VoltarAoBacklog, vindo da Busca", () => {
  it("voltarAoBacklog_VindoDaBusca_VoltaParaABusca", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?de=busca");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Busca" })).toHaveAttribute("href", "/busca");
  });
});

describe("VoltarAoBacklog, vindo dos favoritos do Perfil", () => {
  it("voltarAoBacklog_VindoDoPerfil_VoltaParaOPerfil", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?de=perfil");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Perfil" })).toHaveAttribute("href", "/perfil");
  });
});

/** Uma gravação da ficha que o teste termina quando quiser, dizendo se deu certo. */
function gravacaoACaminho() {
  let terminar: (deuCerto: boolean) => void = () => {};
  void gravarNaFicha(() => new Promise<boolean>((pronto) => (terminar = pronto)));
  return {
    terminar: (deuCerto: boolean) =>
      act(async () => {
        terminar(deuCerto);
        await gravacoesDoBacklog.esperar();
      }),
  };
}

// Os cliques que chegam ao navegador sem ninguém segurar: as idas para outra página.
let idas: string[] = [];
function contarIda(evento: MouseEvent) {
  const link = (evento.target as Element).closest("a");
  if (!link || evento.defaultPrevented) return;
  idas.push(link.getAttribute("href") ?? "");
  evento.preventDefault(); // o jsdom não navega
}

// O P3 da revisão integrada: docs/features/ql-04-concluir-e-avaliar.feature, regra
// "com uma gravação a caminho, a volta avisa que está salvando e só sai depois".
describe("VoltarAoBacklog com uma gravação a caminho", () => {
  beforeEach(() => {
    idas = [];
    document.addEventListener("click", contarIda);
  });

  afterEach(() => {
    document.removeEventListener("click", contarIda);
  });

  it("voltarAoBacklog_NotaSalvando_AvisaEVaiQuandoSalva", async () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/tmdb-filme-603");
    render(<VoltarAoBacklog />);
    const gravacao = gravacaoACaminho();

    // Act
    await userEvent.click(screen.getByRole("link", { name: "Backlog" }));
    const ocupado = screen.getByRole("link", { name: "Salvando antes de voltar…" }).getAttribute("aria-busy");
    const ouvido = screen.getByRole("status").textContent;
    const idasAntes = [...idas];
    await gravacao.terminar(true);

    // Assert
    expect(ocupado).toBe("true");
    expect(ouvido).toBe("Salvando antes de voltar…");
    expect(idasAntes).toEqual([]);
    expect(idas).toEqual(["/backlog"]);
  });

  it("voltarAoBacklog_SegundoToque_VaiUmaVezSo", async () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/tmdb-filme-603");
    render(<VoltarAoBacklog />);
    const gravacao = gravacaoACaminho();
    await userEvent.click(screen.getByRole("link", { name: "Backlog" }));

    // Act
    await userEvent.click(screen.getByRole("link", { name: "Salvando antes de voltar…" }));
    await gravacao.terminar(true);

    // Assert
    expect(idas).toEqual(["/backlog"]);
  });

  it("voltarAoBacklog_VindoDoInicioComGravacao_VaiAoInicioQuandoTermina", async () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/tmdb-filme-603?de=inicio");
    render(<VoltarAoBacklog />);
    const gravacao = gravacaoACaminho();

    // Act
    await userEvent.click(screen.getByRole("link", { name: "Início" }));
    const esperando = screen.queryByRole("link", { name: "Salvando antes de voltar…" });
    await gravacao.terminar(true);

    // Assert
    expect(esperando).toBeInTheDocument();
    expect(idas).toEqual(["/inicio#card-tmdb-filme-603"]);
  });

  it("voltarAoBacklog_AGravacaoFalha_FicaNaFichaEOLinkVolta", async () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/tmdb-filme-603");
    render(<VoltarAoBacklog />);
    const gravacao = gravacaoACaminho();
    await userEvent.click(screen.getByRole("link", { name: "Backlog" }));

    // Act
    await gravacao.terminar(false);

    // Assert
    expect(idas).toEqual([]);
    expect(screen.getByRole("link", { name: "Backlog" })).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("voltarAoBacklog_SemGravacao_VaiNaHora", async () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/tmdb-filme-603");
    render(<VoltarAoBacklog />);

    // Act
    await userEvent.click(screen.getByRole("link", { name: "Backlog" }));

    // Assert
    expect(idas).toEqual(["/backlog"]);
    expect(screen.queryByText("Salvando antes de voltar…")).not.toBeInTheDocument();
  });
});
