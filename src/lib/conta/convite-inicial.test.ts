import { describe, expect, it } from "vitest";
import { chaveDoConvite, conviteDaConta, sufixoDoConvite } from "./convite-inicial";

const chave = "81a60452-e9e5-4f98-9619-81c746e025e3";
const rota = "/inicio/amigos/convite/" + chave;

describe("convite no cadastro", () => {
  it("leva apenas a chave até a confirmação e remonta a rota interna", () => {
    expect(chaveDoConvite(rota)).toBe(chave);
    expect(conviteDaConta(chave)).toBe(rota);
    expect(sufixoDoConvite(rota)).toBe("?proximo=" + encodeURIComponent(rota));
  });

  it.each([null, 123, [chave], "/inicio", "//outro.org", rota + "/../perfil", rota + "?acao=aceitar", rota + "#extra"])(
    "ignora endereço ou metadado fora do formato de convite: %j", (valor) => {
      expect(chaveDoConvite(valor)).toBeNull();
      expect(conviteDaConta(valor)).toBeNull();
      expect(sufixoDoConvite(valor)).toBe("");
    },
  );
});

describe("retorno após criar conta", () => {
  it.each([
    "/obra/tmdb-filme-157336",
    "/obra/tmdb-serie-1396?escrever=1",
    "/obra/igdb-1942?avaliacao=" + chave,
    "/obra/ol-OL262758W?perfil=" + chave,
    "/obra/gb-abc_42-X",
  ])("cadastro_FichaPublica_ConservaDestino %s", (caminho) => {
    expect(sufixoDoConvite(caminho)).toBe("?proximo=" + encodeURIComponent(caminho));
  });
});
