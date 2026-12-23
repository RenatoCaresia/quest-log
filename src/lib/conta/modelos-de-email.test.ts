import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("modelos de e-mail da conta", () => {
  it.each([
    ["confirmacao", "email", "Confirmar e entrar"],
    ["recuperacao", "recovery", "Criar nova senha"],
    ["troca-de-email", "email_change", "Confirmar neste endereço"],
  ])("modelo_%sSemImagens_MantemAcaoComTokenETipo", (arquivo, tipo, acao) => {
    // Arrange
    const html = readFileSync(`supabase/templates/${arquivo}.html`, "utf8");

    // Act
    const links = [...html.matchAll(/<a\s+[^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)];
    const recursos = [...html.matchAll(/(?:src="|url\(')([^"']+)/g)];

    // Assert
    expect(links).toHaveLength(1);
    expect(links[0][1]).toBe(`{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=${tipo}`);
    expect(links[0][2].trim()).toBe(acao);
    expect(recursos.length).toBeGreaterThan(0);
    for (const [, url] of recursos) {
      expect(url).toMatch(/^\{\{ \.SiteURL \}\}\/emails\/[\w-]+\.(png|woff)$/);
      expect(existsSync(url.replace("{{ .SiteURL }}", "public"))).toBe(true);
    }
  });

  it("modelo_Cadastro_AbreComAEstante", () => {
    // Arrange
    const html = readFileSync("supabase/templates/confirmacao.html", "utf8");

    // Act
    const titulo = html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];

    // Assert
    expect(titulo).toBe("Sua estante começa aqui.");
    expect(html).not.toMatch(/boas[- ]vindas à locadora/i);
  });

  it("modelo_TrocaDeEmail_MostraDestinoEPedeAsDuasConfirmacoes", () => {
    // Arrange
    const html = readFileSync("supabase/templates/troca-de-email.html", "utf8");

    // Act
    const mensagem = html.replace(/<[^>]*>/g, "");

    // Assert
    expect(mensagem).toContain("{{ .NewEmail }}");
    expect(mensagem).toContain("confirme nos dois endereços");
  });
});
