import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import type { Publicacao } from "@/lib/conta/publicacoes";
import { QuemVeOQue } from "./QuemVeOQue";

// Regra "sei quem vê o quê" em docs/features/ql-12-minha-conta.feature.
const VE = { todos: ["As avaliações."], amigos: ["Só o seu cartão."], eu: ["O seu diário."] };
const PUBLICACOES: Publicacao[] = [
  { id: "2", titulo: "Hades", tipo: "Comentário", texto: "Concordo.", dia: "26 de dezembro", endereco: "/obra/igdb-113112?avaliacao=9" },
  { id: "1", titulo: "Duna", tipo: "Avaliação", texto: "", dia: "24 de dezembro", endereco: "/obra/ol-OL893415W?avaliacao=1" },
];

it("quemVeOQue_ComPublicacoes_CadaUmaLevaAObraDela", async () => {
  // Arrange
  render(<QuemVeOQue ve={VE} cartao={null} publicacoes={PUBLICACOES} />);

  // Act
  await userEvent.click(screen.getByRole("button", { name: "O que publiquei (2)" }));

  // Assert
  const links = within(screen.getByRole("dialog", { name: "O que publiquei" })).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(PUBLICACOES.map(({ endereco }) => endereco));
  expect(links[0]).toHaveTextContent("HadesComentário · 26 de dezembroConcordo.");
});

it("quemVeOQue_NadaPublicado_SemOBotaoDaLista", () => {
  render(<QuemVeOQue ve={VE} cartao={null} publicacoes={[]} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Mudar o que os amigos veem" })).toHaveAttribute("href", "/inicio/amigos?janela=privacidade");
});

it("quemVeOQue_SemResposta_AvisaQueNaoDeuParaListar", () => {
  render(<QuemVeOQue ve={VE} cartao={null} publicacoes={null} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Não deu para listar o que você publicou agora.");
});
