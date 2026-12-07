// Os testes de ponta a ponta no seu computador, do mesmo jeito que o CI roda.
//
// Roda com:  npm run e2e:local
// Só um arquivo ou um projeto:  npm run e2e:local -- e2e/backlog-filtros.spec.ts --project=chromium
//
// Na ordem:
//  1. confere se o Docker está ligado;
//  2. sobe o Supabase local, se ele estiver parado;
//  3. aplica as migrations que faltam no Supabase local (um Supabase recém-criado pode subir sem elas);
//  4. roda os testes do banco (pgTAP);
//  5. faz o build do app e roda o Playwright contra ele (`npm run start`), e não contra o
//     `npm run dev`, que compila cada página na primeira visita e deixava a criação de conta instável.
//
// O .env.local precisa apontar para o Supabase local (NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321).
import { spawnSync } from "node:child_process";
import net from "node:net";
import process from "node:process";

/** Roda um comando no terminal e devolve se ele deu certo. */
function rodar(comando, { silencioso = false, env } = {}) {
  const { status } = spawnSync(comando, {
    shell: true,
    stdio: silencioso ? "ignore" : "inherit",
    env: env ? { ...process.env, ...env } : process.env,
  });
  return status === 0;
}

function parar(mensagem) {
  console.error(`\n✗ ${mensagem}`);
  process.exit(1);
}

function etapa(texto) {
  console.log(`\n▶ ${texto}`);
}

/** Se alguma coisa já atende na porta (o `npm run dev`, por exemplo). */
function portaOcupada(porta) {
  return new Promise((resolver) => {
    const conexao = net.connect({ port: porta, host: "localhost" });
    conexao.once("connect", () => {
      conexao.destroy();
      resolver(true);
    });
    conexao.once("error", () => resolver(false));
  });
}

/** Os argumentos extras vão para o Playwright, com aspas quando têm espaço. */
const argumentos = process.argv
  .slice(2)
  .map((argumento) => (/\s/.test(argumento) ? `"${argumento}"` : argumento))
  .join(" ");

etapa("Docker");
if (!rodar("docker info", { silencioso: true })) {
  parar("O Docker não está rodando. Abra o Docker Desktop, espere ele ligar e rode de novo.");
}

etapa("Supabase local");
if (!rodar("npx supabase status", { silencioso: true })) {
  if (!rodar("npx supabase start")) parar("O Supabase local não subiu. Veja o erro acima.");
}

etapa("Migrations que faltam no Supabase local");
if (!rodar("npx supabase migration up")) parar("Não deu para aplicar as migrations. Veja o erro acima.");

etapa("Testes do banco (pgTAP)");
if (!rodar("npx supabase test db")) parar("Os testes do banco falharam.");

if (await portaOcupada(3000)) {
  parar(
    "A porta 3000 está ocupada, provavelmente pelo `npm run dev`. Feche ele e rode de novo: " +
      "os testes usam o build, como no CI.",
  );
}

etapa("Build do app");
if (!rodar("npm run build")) parar("O build falhou.");

etapa("Testes de ponta a ponta (Playwright e axe)");
if (!rodar(`npx playwright test ${argumentos}`.trim(), { env: { E2E_BUILD: "1" } })) {
  parar("Algum teste de ponta a ponta falhou. O relatório abre com `npx playwright show-report`.");
}

console.log("\n✓ Tudo passou: banco e ponta a ponta.");
