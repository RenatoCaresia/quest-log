import { describe, expect, it } from "vitest";
import { chaveDoConvite, conviteDaConta, obraDaConta, sufixoDoCadastro } from "./convite-inicial";

const chave = "81a60452-e9e5-4f98-9619-81c746e025e3";
const rota = "/inicio/amigos/convite/" + chave;

describe("convite no cadastro", () => {
  it("leva apenas a chave até a confirmação e remonta a rota interna", () => {
    expect(chaveDoConvite(rota)).toBe(chave);
    expect(conviteDaConta(chave)).toBe(rota);
    expect(sufixoDoCadastro(rota)).toBe("?proximo=" + encodeURIComponent(rota));
  });

  it.each([null, 123, [chave], "/inicio", "//outro.org", rota + "/../perfil", rota + "?acao=aceitar", rota + "#extra"])(
    "ignora endereço ou metadado fora do formato de convite: %j", (valor) => {
      expect(chaveDoConvite(valor)).toBeNull();
      expect(conviteDaConta(valor)).toBeNull();
      expect(sufixoDoCadastro(valor)).toBe("");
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
    expect(obraDaConta(caminho)).toBe(caminho);
    expect(sufixoDoCadastro(caminho)).toBe("?proximo=" + encodeURIComponent(caminho));
  });

  it.each([
    "/obra/igdb-12?escrever=0", "/obra/igdb-12?perfil=invalido",
    "/obra/igdb-12?avaliacao=" + chave + "&escrever=1", "/obra/igdb-12?publicar=1",
    "/obra/ol-OL42W#fim", "/obra/igdb-12/../perfil", "/obra/gb-" + "a".repeat(161),
    "https://outro.test/obra/igdb-12", "//outro.test", "/obra/%2F", null, {}, [rota],
  ])("cadastro_OrigemInvalida_Ignora %j", (valor) => {
    expect(obraDaConta(valor)).toBeNull();
    expect(sufixoDoCadastro(valor)).toBe("");
  });
});
