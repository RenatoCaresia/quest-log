import { describe, expect, it } from "vitest";
import { desfechoDoLink, destinoDoLink, resultadoDaTroca, type AberturaDoLink, type DesfechoDoLink, type ResultadoDaTroca } from "./trocar-email";

// Regras em docs/features/ql-12-minha-conta.feature, "o e-mail novo só vale depois de confirmado".

describe("resultadoDaTroca", () => {
  it.each<[string | null, ResultadoDaTroca]>([
    [null, "pedida"],
    ["email_exists", "ja-tem-conta"],
    ["email_address_invalid", "invalido"],
    ["validation_failed", "invalido"],
    ["over_email_send_rate_limit", "muitos-pedidos"],
    ["over_request_rate_limit", "muitos-pedidos"],
    ["email_address_not_authorized", "erro"],
  ])("resultadoDaTroca_%s_%s", (codigo, esperado) => {
    // Act
    const resultado = resultadoDaTroca({ error: codigo ? { code: codigo } : null });

    // Assert
    expect(resultado).toBe(esperado);
  });
});

describe("desfechoDoLink", () => {
  const TOKEN = { metodo: "token", tokenHash: "abc", tipo: "email_change" } as const;
  const CODIGO = { metodo: "codigo", codigo: "abc" } as const;
  const nada: AberturaDoLink = { como: null, mensagem: null, abriuSessao: false, erro: false };

  it.each<[string, Partial<AberturaDoLink>, DesfechoDoLink]>([
    ["TokenDoPrimeiroLink", { como: TOKEN }, "falta-um"],
    ["TokenDoSegundoLink", { como: TOKEN, abriuSessao: true }, "trocado"],
    ["TokenVencido", { como: TOKEN, erro: true }, "invalido"],
    ["LinkPadrao_PrimeiroConfirmado", { mensagem: "Confirmation link accepted." }, "falta-um"],
    ["LinkPadrao_Segundo", { como: CODIGO, abriuSessao: true }, "trocado"],
    // O Supabase já trocou antes de mandar o código: só não deu para entrar neste navegador.
    ["LinkPadrao_SegundoEmOutroNavegador", { como: CODIGO, erro: true }, "trocado"],
    ["LinkQuebrado", {}, "invalido"],
  ])("desfechoDoLink_%s", (_caso, abertura, esperado) => {
    // Act
    const desfecho = desfechoDoLink({ ...nada, ...abertura });

    // Assert
    expect(desfecho).toBe(esperado);
  });
});

describe("destinoDoLink", () => {
  it.each<[DesfechoDoLink, boolean, string]>([
    ["trocado", true, "/perfil/conta?email=trocado"],
    ["trocado", false, "/entrar?email=trocado"],
    ["falta-um", true, "/perfil/conta?email=falta-um"],
    ["falta-um", false, "/entrar?email=falta-um"],
    ["invalido", true, "/perfil/conta?email=invalido"],
    ["invalido", false, "/entrar?link=invalido"],
  ])("destinoDoLink_%s_Logado%s", (desfecho, logado, esperado) => {
    // Act
    const destino = destinoDoLink(desfecho, logado);

    // Assert
    expect(destino).toBe(esperado);
  });
});
