import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { EscolherStatus } from "./EscolherStatus";

const titulo = (midia: Midia): ResultadoDaBusca => ({
  id: "igdb-113112",
  midia,
  titulo: "Hades",
  tituloOriginal: null,
  ano: 2020,
  autoria: null,
  capa: null,
  nota: null,
});

/** Uma linha como as da Busca: o nome do título, a seta e, por fora, as teclas da lista. */
function desenhar({ midia = "jogo", status: inicial = null }: { midia?: Midia; status?: StatusDoItem | null } = {}) {
  const aoEscolher = vi.fn();
  const teclaNaLista = vi.fn();
  function Linha() {
    const [status, setStatus] = useState(inicial);
    return (
      <ul onKeyDown={teclaNaLista}>
        <li>
          <button type="button">Linha de Hades</button>
          <EscolherStatus
            resultado={titulo(midia)}
            status={status}
            aoEscolher={(...escolha) => {
              aoEscolher(...escolha);
              setStatus(escolha[2]);
            }}
          />
        </li>
      </ul>
    );
  }
  render(<Linha />);
  return { aoEscolher, teclaNaLista };
}

const opcoes = () => screen.getAllByRole("menuitem").map((opcao) => opcao.textContent);

// Critérios em docs/features/ql-03-adicionar.feature, "o toque simples adiciona como Quero, e a seta
// ao lado deixa escolher outro status".
describe("EscolherStatus", () => {
  it.each([
    ["filme", "Assistindo"],
    ["serie", "Assistindo"],
    ["livro", "Lendo"],
    ["jogo", "Jogando"],
  ] as const)("abrir_%sForaDoBacklog_%sConcluidoEAbandonadoSemPausado", async (midia, emAndamento) => {
    // Arrange
    desenhar({ midia });

    // Act
    await userEvent.click(screen.getByRole("button", { name: /^Adicionar Hades \(.+\) com outro status$/ }));

    // Assert
    expect(opcoes()).toEqual([emAndamento, "Concluído", "Abandonado"]);
  });

  it("abrir_EmAndamento_AsMudancasDasRegrasDoJogo", async () => {
    // Arrange
    desenhar({ status: "em_andamento" });

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Mudar o status de Hades (jogo)" }));

    // Assert
    expect(opcoes()).toEqual(["Quero", "Pausado", "Concluído", "Abandonado"]);
  });

  it("concluido_SemSeta_PorqueDesmarcarTiraXp", () => {
    // Act
    desenhar({ status: "concluido" });

    // Assert
    expect(screen.queryByRole("button", { name: /Mudar o status/ })).toBeNull();
  });

  it("teclado_SetasEEnter_EscolheEOFocoVoltaALinha", async () => {
    // Arrange
    const { aoEscolher, teclaNaLista } = desenhar();
    screen.getByRole("button", { name: /com outro status/ }).focus();
    await userEvent.keyboard("{Enter}");
    teclaNaLista.mockClear();
    const primeira = document.activeElement?.textContent;

    // Act
    await userEvent.keyboard("{ArrowDown}{Enter}");

    // Assert: a lista, que também anda com as setas, não ouve as do menu
    expect(primeira).toBe("Jogando");
    expect(aoEscolher.mock.calls).toEqual([[titulo("jogo"), null, "concluido"]]);
    expect(teclaNaLista).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Linha de Hades" })).toHaveFocus();
  });

  it.each([
    ["{ArrowUp}", "Abandonado"],
    ["{End}", "Abandonado"],
    ["{End}{ArrowDown}", "Jogando"],
    ["{End}{Home}", "Jogando"],
  ])("teclado_%s_OFocoVaiPara%s", async (teclas, esperado) => {
    // Arrange
    desenhar();
    await userEvent.click(screen.getByRole("button", { name: /com outro status/ }));

    // Act
    await userEvent.keyboard(teclas);

    // Assert
    expect(document.activeElement).toHaveTextContent(esperado);
  });

  it.each(["{Escape}", "{Tab}"])("teclado_%s_FechaSemEscolherEVoltaASeta", async (tecla) => {
    // Arrange
    const { aoEscolher } = desenhar();
    const seta = screen.getByRole("button", { name: /com outro status/ });
    await userEvent.click(seta);

    // Act
    await userEvent.keyboard(tecla);

    // Assert
    expect(screen.queryByRole("menu")).toBeNull();
    expect(aoEscolher).not.toHaveBeenCalled();
    expect(seta).toHaveFocus();
  });

  it("tocarFora_FechaSemEscolher", async () => {
    // Arrange
    const { aoEscolher } = desenhar();
    await userEvent.click(screen.getByRole("button", { name: /com outro status/ }));

    // Act
    await userEvent.click(document.body);

    // Assert
    expect(screen.queryByRole("menu")).toBeNull();
    expect(aoEscolher).not.toHaveBeenCalled();
  });
});
