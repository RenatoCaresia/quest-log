import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ajustarTexto } from "./tipografia";
import { CardDeStory, nomeDoArquivo, type DadosDoCard } from "./card";

// "O card mostra a conclusão, sem XP" em docs/features/ql-09-compartilhar.feature.
const INTERESTELAR: DadosDoCard = {
  titulo: "Interestelar",
  midia: "filme",
  capa: "data:image/jpeg;base64,AAAA",
  estrelas: { cheias: 4, meia: true, apagadas: 0 },
};

function desenhar(dados: Partial<DadosDoCard> & { frase?: string } = {}) {
  const { container } = render(<CardDeStory {...INTERESTELAR} {...dados} logo="data:image/svg+xml;base64,AAAA" />);
  return container;
}

describe("CardDeStory", () => {
  it("cardDeStory_FilmeComCapaENota_OLogoACapaOTituloEAsEstrelas", () => {
    // Act
    const card = desenhar();

    // Assert
    expect(card.querySelector("img[alt='Quest Log']")).not.toBeNull();
    expect(card.querySelector("[data-capa]")).toHaveAttribute("src", INTERESTELAR.capa);
    expect(card.querySelector("img[alt='Quest Log']")).toHaveAttribute("width", "310");
    expect(card.querySelector("[data-capa]")).toHaveAttribute("width", "484");
    expect(card.querySelector("[data-estrela]")).toHaveStyle({ width: "86px" });
    expect(card.querySelector("[data-titulo]")).toHaveTextContent("Interestelar");
    expect([...card.querySelectorAll("[data-estrela]")].map((estrela) => estrela.getAttribute("data-estrela"))).toEqual([
      "cheia",
      "cheia",
      "cheia",
      "cheia",
      "meia",
    ]);
  });

  it("cardDeStory_QualquerCard_SemXPNivelNemConquista", () => {
    // Act
    const card = desenhar();

    // Assert
    expect(card.textContent).not.toMatch(/XP|N[ÍI]VEL|CONQUISTA/i);
  });

  it.each(["filme", "serie", "jogo", "livro"] as const)("cardDeStory_%s_SemSelo", (midia) => {
    expect(desenhar({ midia }).textContent).not.toMatch(/concluíd[oa]/i);
  });

  it("cardDeStory_ComFrase_ReduzSoACapaEExibeAFrase", () => {
    const card = desenhar({ frase: "  Que   filme!  " });
    expect(card.querySelector("[data-capa]")).toHaveAttribute("width", "444");
    expect(card.querySelector("[data-frase]")).toHaveTextContent("“Que filme!”");
    expect(card.querySelector("[data-estrela]")).toHaveStyle({ width: "86px" });
  });

  it("cardDeStory_SoEspacos_MesmaArte", () => {
    expect(desenhar({ frase: "   " }).innerHTML).toBe(desenhar().innerHTML);
  });

  it("cardDeStory_FraseNoLimite_CabeEmDuasLinhas", () => {
    const frase = "“" + "W".repeat(80) + "”";
    const ajuste = ajustarTexto(frase, 893, 46, 20, 2);
    expect(ajuste.linhas.join("")).toBe(frase);
    expect(ajuste.linhas).toHaveLength(2);
  });

  it("cardDeStory_TituloExtenso_RespeitaTresLinhas", () => {
    const card = desenhar({ titulo: "Uma história muito comprida ".repeat(10) });
    expect(card.querySelector("[data-titulo]")?.firstElementChild?.children).toHaveLength(3);
    expect(card.textContent).toContain("…");
  });

  it("cardDeStory_SemCapa_OBlocoDaMidiaNoLugar", () => {
    // Act
    const card = desenhar({ capa: null });

    // Assert
    expect(card.querySelector("[data-capa]")).toBeNull();
    expect(card.querySelector("[data-sem-capa]")).not.toBeNull();
  });

  it("cardDeStory_SemNota_SemEstrelas", () => {
    // Act
    const card = desenhar({ estrelas: null });

    // Assert
    expect(card.querySelector("[data-estrelas]")).toBeNull();
    expect(card.querySelector("[data-titulo]")).toHaveTextContent("Interestelar");
  });
});

describe("nomeDoArquivo", () => {
  it.each([
    ["Interestelar", "quest-log-interestelar.png"],
    ["Duna: A Profecia", "quest-log-duna-a-profecia.png"],
    ["Star Wars: Episódio V – O Império Contra-Ataca", "quest-log-star-wars-episodio-v-o-imperio-contra-ataca.png"],
    ["!!!", "quest-log-card.png"],
    ["進撃の巨人", "quest-log-card.png"],
  ])("nomeDoArquivo_%s_SemAcentosEComHifens", (titulo, nome) => {
    // Act
    const arquivo = nomeDoArquivo(titulo);

    // Assert
    expect(arquivo).toBe(nome);
  });

  it("nomeDoArquivo_TituloLongo_CortaEmSessentaLetrasSemHifenNoFim", () => {
    // Act
    const arquivo = nomeDoArquivo(`${"a".repeat(59)} bcd`);

    // Assert
    expect(arquivo).toBe(`quest-log-${"a".repeat(59)}.png`);
  });
});
