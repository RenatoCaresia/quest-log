import { expect, it, vi } from "vitest";
import { config } from "./proxy";

vi.mock("@/lib/supabase/sessao", () => ({ atualizarSessao: vi.fn(), redirecionarMantendoASessao: vi.fn() }));

const passaPeloProxy = (caminho: string) => new RegExp(`^${config.matcher[0]}$`).test(caminho);

// A imagem do link é pública e fica em cache: não pode levar o cookie de quem a abriu.
it.each(["/obra/tmdb-filme-157336/opengraph-image", "/logo.svg", "/_next/static/a.js"])("proxy_%s_FicaDeFora", (caminho) => {
  expect(passaPeloProxy(caminho)).toBe(false);
});

it.each(["/obra/tmdb-filme-157336", "/inicio", "/backlog/igdb-1942", "/api/story/igdb-1942", "/entrar"])("proxy_%s_RenovaASessao", (caminho) => {
  expect(passaPeloProxy(caminho)).toBe(true);
});
