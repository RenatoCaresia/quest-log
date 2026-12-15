import { execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Roda SQL no Supabase local, como o dono do banco, para preparar o que o app não cria pela tela.
 * Só o local: a CLI v3 só vai a um projeto do Supabase com --remote.
 */
function noBancoLocal(sql: string) {
  const pasta = mkdtempSync(join(tmpdir(), "quest-log-e2e-"));
  const arquivo = join(pasta, "preparar.sql");
  writeFileSync(arquivo, sql);
  try {
    execSync(`npx supabase db query --file "${arquivo}"`, { stdio: "pipe" });
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

/**
 * Faz das conquistas de uma conta retroativas, ainda sem o aviso, como as que o acerto da
 * migration das conquistas deu a quem já usava o app (QL-06). Pelo app, elas não nascem mais.
 */
export function tornarRetroativas(email: string) {
  if (!/^[\w.+-]+@[\w.-]+$/.test(email)) throw new Error(`e-mail inesperado: ${email}`);
  noBancoLocal(`
    update public.conquistas set retroativa = true, retroativa_vista = false
     where usuario_id = (select id from auth.users where email = '${email}');
  `);
}

/**
 * Enche o Backlog de uma conta com filmes em andamento ("Filme 01", "Filme 02"…), para a lista
 * rolar. Pela tela, um por um, levaria minutos. O "Filme 01" é o mais recente, então vem primeiro.
 */
export function encherOBacklog(email: string, quantos: number) {
  if (!/^[\w.+-]+@[\w.-]+$/.test(email)) throw new Error(`e-mail inesperado: ${email}`);
  noBancoLocal(`
    insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, ano, status, adicionado_em)
    select u.id, 'tmdb-filme-' || (900000 + n), 'filme', 'Filme ' || lpad(n::text, 2, '0'), 2020, 'em_andamento', now() - n * interval '1 hour'
      from auth.users u, generate_series(1, ${Math.trunc(quantos)}) n
     where u.email = '${email}';
  `);
}
