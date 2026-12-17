import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const APP = join(process.cwd(), "src/app");

/** As páginas do app, com a pasta de cada uma. */
const paginas = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .map((caminho) => caminho.replaceAll("\\", "/"))
  .filter((caminho) => /^\((app|primeiro-acesso)\)\/.*page\.tsx$/.test(caminho));

// Uma espera tem a mesma cara em todas as telas (docs/principios-de-design.md, "Regras de UX").
describe("o carregamento das páginas", () => {
  it("paginas_DoApp_SaoEncontradas", () => {
    // Assert: sem isto, uma pasta que mudasse de nome deixaria a regra abaixo sem nada para conferir
    expect(paginas).toContain("(app)/quests/page.tsx");
    expect(paginas.length).toBeGreaterThanOrEqual(7);
  });

  it.each(paginas)("%s_EsperaSoComOEsqueletoPadrao", (pagina) => {
    // Arrange
    const codigo = readFileSync(join(APP, pagina), "utf8");

    // Act: o que cada Suspense mostra enquanto espera
    const esperas = [...codigo.matchAll(/fallback=\{([^}]*)\}/g)].map(([, espera]) => espera.trim());

    // Assert: um componente, e nunca um texto solto nem nada. Na Busca, quem espera são as peças
    // dela, com o mesmo esqueleto (EmAlta e ResultadosCarregando).
    const semEsqueleto = esperas.filter((espera) => !/^<[A-Z]/.test(espera));
    expect(semEsqueleto).toEqual(pagina === "(app)/busca/page.tsx" ? ["null"] : []);
  });
});
