import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Criar } from "./Criar";
import type { Painel, Pessoa } from "./tipos";

const pessoa = (nome: string | null, usuario: string): Pessoa => ({ chave: usuario, nome, usuario, avatar: null });

const PAINEL: Painel = {
  eu: "eu", usuario: "bia", privado: false, quests: [], fuso: "America/Sao_Paulo", agora: "2026-12-24T12:00:00Z",
  amigos: [pessoa("Caio Lima", "caio"), pessoa(null, "dora")],
};

// Quem usa a voz diz o que vê: o nome do botão precisa ter o nome à mostra (WCAG 2.5.3, revisão de 24/12/2026).
describe("Criar, na quest em conjunto", () => {
  it.each([
    ["Caio Lima", "Convidar Caio Lima, @caio"],
    ["@dora", "Convidar @dora"],
  ])("convidar_%s_OBotaoTemONomeQueAparece", (aMostra, esperado) => {
    // Act
    render(<Criar dados={PAINEL} alterar={vi.fn()} buscar={vi.fn()} ocupado={false} />);

    // Assert
    expect(screen.getByRole("button", { name: esperado })).toHaveTextContent(aMostra);
  });
});
