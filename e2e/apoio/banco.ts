import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI_DO_SUPABASE = join(process.cwd(), "node_modules", "supabase", "dist", "supabase.js");

/**
 * Roda SQL no Supabase local, como o dono do banco, para preparar o que o app não cria pela tela.
 * Só o local: a CLI v3 só vai a um projeto do Supabase com --remote. A CLI manda um comando só por
 * arquivo, então tudo vai dentro de um bloco, que também vale inteiro ou não vale nada. Ela roda
 * direto, sem o npx: são 2 s em vez de quase 5 por chamada, e o tempo entra no limite do teste.
 */
function noBancoLocal(sql: string) {
  const pasta = mkdtempSync(join(tmpdir(), "quest-log-e2e-"));
  const arquivo = join(pasta, "preparar.sql");
  writeFileSync(arquivo, `do $preparar$ begin\n${sql}\nend $preparar$;`);
  try {
    execFileSync(process.execPath, [CLI_DO_SUPABASE, "db", "query", "--file", arquivo], { stdio: "pipe" });
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

/** O id da conta, em SQL. O e-mail vem de `emailNovo`; conferir evita montar um SQL torto. */
function contaDe(email: string) {
  if (!/^[\w.+-]+@[\w.-]+$/.test(email)) throw new Error(`e-mail inesperado: ${email}`);
  return `(select id from auth.users where email = '${email}')`;
}

// As conquistas de teste (QL-06), todas inventadas: o catálogo verdadeiro é privado. Ficam no banco
// local sempre desligadas, então nenhuma ação de outro teste as descobre, e com a ordem negativa,
// para não disputar o lugar com as dos testes do banco.
const CONQUISTAS_DE_TESTE = {
  "Luz Acesa": { ordem: -1, raridade: "incomum", xp: 500, frase: "Alguém deixou uma luz acesa.", obras: [["filme", "Céu de Vidro"]] },
  "Dois Faróis": { ordem: -2, raridade: "incomum", xp: 1000, frase: "Um de zinco, um de sal.", obras: [["filme", "Farol de Zinco"], ["filme", "Farol de Sal"]] },
  "Três Portas": { ordem: -3, raridade: "rara", xp: 1500, frase: "Todas davam para o mesmo lugar.", obras: [["filme", "Porta Norte"], ["livro", "Porta Sul"], ["jogo", "Porta Leste"]] },
  "O Último Farol": { ordem: -4, raridade: "lendaria", xp: 5000, frase: "Depois dele, só o mar.", obras: [["serie", "Ilha de Vidro"], ["livro", "Vidro"], ["filme", "Céu de Vidro"]] },
} as const;

/**
 * Dá a uma ou mais contas descobertas já feitas, com o XP, como o motor as grava, sem passar pela
 * ficha: é o jeito de ter várias, cada uma no seu dia. `em` é o instante de cada uma (ISO 8601).
 */
export function darDescobertas(...contas: { email: string; descobertas: { nome: keyof typeof CONQUISTAS_DE_TESTE; em: string }[] }[]) {
  noBancoLocal(
    contas
      .flatMap(({ email, descobertas }) => descobertas.map((descoberta) => ({ conta: contaDe(email), ...descoberta })))
      .map(({ conta, nome, em }) => {
        const { ordem, raridade, xp, frase, obras } = CONQUISTAS_DE_TESTE[nome];
        const asObras = JSON.stringify(obras.map(([midia, titulo], i) => ({ id: `tmdb-filme-${990000900 + i}`, midia, titulo })));
        return `
          insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
          values ('e2e${ordem}', ${ordem}, 'e2e', '${nome}', '${frase}', '${raridade}', ${xp}, 'combinacao', ${obras.length})
          on conflict do nothing;
          with nova as (
            insert into public.descobertas (usuario_id, conquista_id, nome, frase, raridade, xp, obras, descoberta_em)
            select ${conta}, id, nome, frase, raridade, xp, '${asObras}'::jsonb, '${new Date(em).toISOString()}'
              from segredos.conquistas where codigo = 'e2e${ordem}'
            returning usuario_id, id, xp, descoberta_em
          )
          insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
          select usuario_id, id::text, 'descoberta', xp, descoberta_em from nova;`;
      })
      .join("\n"),
  );
}

/** As obras inventadas das conquistas ligadas. Nenhum outro teste as conclui, então só este as descobre. */
export const OBRAS_INVENTADAS = { farolDeZinco: "tmdb-filme-990001001", farolDeSal: "tmdb-filme-990001002", portaLeste: "igdb-990001003", mareCheia: "ol-OL990001004W" };

// Ligadas no banco local, com a ordem negativa, como as de cima. Todas são inventadas.
const CONQUISTAS_LIGADAS = [
  { ordem: -11, nome: "Dois Faróis", raridade: "incomum", xp: 1000, frase: "Um pisca. O outro responde.", obras: [OBRAS_INVENTADAS.farolDeZinco, OBRAS_INVENTADAS.farolDeSal] },
  { ordem: -12, nome: "Três Portas", raridade: "rara", xp: 1500, frase: "Todas davam para o mesmo lugar.", obras: [OBRAS_INVENTADAS.portaLeste] },
  { ordem: -13, nome: "Luz Acesa", raridade: "incomum", xp: 500, frase: "Alguém deixou uma luz acesa.", obras: [OBRAS_INVENTADAS.portaLeste] },
  { ordem: -14, nome: "O Último Farol", raridade: "lendaria", xp: 5000, frase: "Depois dele, só o mar.", obras: [OBRAS_INVENTADAS.mareCheia] },
];

/** Liga as conquistas inventadas: quem concluir as obras delas descobre, pelo motor de verdade. */
export function ligarConquistas() {
  noBancoLocal(
    CONQUISTAS_LIGADAS.map(
      ({ ordem, nome, raridade, xp, frase, obras }) => `
        insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
        values ('e2e${ordem}', ${ordem}, 'e2e', '${nome}', '${frase}', '${raridade}', ${xp}, 'combinacao', ${obras.length})
        on conflict do nothing;
        insert into segredos.obras (conquista_id, parte, id_na_fonte)
        select id, parte, obra from segredos.conquistas, unnest(array['${obras.join("', '")}']) with ordinality as lista (obra, parte)
          where codigo = 'e2e${ordem}'
        on conflict do nothing;
        update segredos.conquistas set ativa = true where codigo = 'e2e${ordem}' and not ativa;`,
    ).join("\n"),
  );
}

/** Passa as sessões de uma conta para o dia anterior, como se ela tivesse concluído tudo ontem. */
export function concluiuOntem(email: string) {
  noBancoLocal(`
    update public.sessoes set em = em - interval '1 day', dia = dia - 1 where usuario_id = ${contaDe(email)};
  `);
}

/**
 * Liga uma conquista inventada de data, para hoje, no fuso da conta, com mais esta obra entre as que
 * valem. Ela continua ligada no banco local, então cada rodada precisa de uma obra só dela: senão, a
 * rodada seguinte, ou o outro projeto, a descobriria já ao concluir. Chame logo antes de agir, para
 * o dia não virar no meio.
 */
export function ligarConquistaDeHoje(email: string, obra: string) {
  noBancoLocal(`
    insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, dia, mes)
    select 'e2e-15', -15, 'e2e', 'Luz Acesa', 'Era pra ser só mais uma noite.', 'incomum', 500, 'data', 1, extract(day from hoje), extract(month from hoje)
      from (select (now() at time zone public.fuso_da_conta(${contaDe(email)}))::date as hoje) as agora
    on conflict (ordem) do update set dia = excluded.dia, mes = excluded.mes;
    insert into segredos.obras (conquista_id, parte, id_na_fonte)
    select id, 1, '${obra}' from segredos.conquistas where codigo = 'e2e-15'
    on conflict do nothing;
    update segredos.conquistas set ativa = true where codigo = 'e2e-15' and not ativa;
  `);
}

/**
 * Liga uma conquista inventada que pede uma temporada desta série. Como a de hoje, ela continua ligada
 * no banco local: cada rodada precisa de uma série só dela.
 */
export function ligarConquistaDaTemporada(serie: string, temporada: number) {
  noBancoLocal(`
    insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
    values ('e2e-16', -16, 'e2e', 'O Último Farol', 'Depois dele, só o mar.', 'lendaria', 5000, 'combinacao', 1)
    on conflict do nothing;
    insert into segredos.obras (conquista_id, parte, id_na_fonte, temporada)
    select id, 1, '${serie}', ${Math.trunc(temporada)} from segredos.conquistas where codigo = 'e2e-16'
    on conflict do nothing;
    update segredos.conquistas set ativa = true where codigo = 'e2e-16' and not ativa;
  `);
}

/** Dá a uma conta duas das dez conquistas antigas, com os 500 XP de cada uma, como antes da troca (QL-06). */
export function darConquistasAntigas(email: string) {
  const conta = contaDe(email);
  noBancoLocal(`
    insert into public.conquistas (usuario_id, conquista, desbloqueada_em)
    select ${conta}, conquista, now() from unnest(array['primeiro-passo', 'desapego']) conquista;
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
    select ${conta}, conquista, 'conquista', 500 from unnest(array['primeiro-passo', 'desapego']) conquista;
  `);
}

/** Soma XP a uma conta, sem passar por nenhuma obra: para ver a tela com um XP grande. */
export function darXp(email: string, xp: number) {
  noBancoLocal(`
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
    values (${contaDe(email)}, 'e2e-xp-' || gen_random_uuid(), 'conquista', ${Math.trunc(xp)});
  `);
}

/**
 * Enche o Backlog de uma conta com filmes em andamento ("Filme 01", "Filme 02"…), para a lista
 * rolar. Pela tela, um por um, levaria minutos. O "Filme 01" é o mais recente, então vem primeiro.
 */
export function encherOBacklog(email: string, quantos: number) {
  const conta = contaDe(email);
  noBancoLocal(`
    insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, ano, status, adicionado_em)
    select ${conta}, 'tmdb-filme-' || (900000 + n), 'filme', 'Filme ' || lpad(n::text, 2, '0'), 2020, 'em_andamento', now() - n * interval '1 hour'
      from generate_series(1, ${Math.trunc(quantos)}) n;
  `);
}

/**
 * Uma obra posta direto no backlog, para os testes que só precisam dela pronta. O id é sorteado, a não
 * ser que o teste precise de uma obra das fontes de mentira; o progresso só tem os números da fonte.
 */
export type ObraDeTeste = {
  titulo: string;
  midia: "filme" | "serie" | "jogo" | "livro";
  status: string;
  coracao?: boolean;
  id?: string;
  paginas?: number;
  episodios?: number[];
  /** De 1 a 10, só no concluído. */
  nota?: number;
  /** O dia que a pessoa disse em "Mudar data" ("2024-03-03"). */
  dia?: string;
  capa?: string;
};

/** Põe obras no backlog de uma conta, com o status e o coração, sem passar pela busca. A primeira é a mais recente. */
export function porNoBacklog(email: string, obras: ObraDeTeste[]) {
  const conta = contaDe(email);
  const idNaFonte = { filme: "tmdb-filme-", serie: "tmdb-serie-", jogo: "igdb-", livro: "ol-OL" } as const;
  const texto = (valor?: string) => (valor ? `'${valor.replaceAll("'", "''")}'` : "null");
  const linhas = obras.map((obra, posicao) => {
    const numero = 800000000 + Math.floor(Math.random() * 99000000) + posicao;
    const id = obra.id ?? `${idNaFonte[obra.midia]}${numero}${obra.midia === "livro" ? "W" : ""}`;
    const titulo = obra.titulo.replaceAll("'", "''");
    return `(${conta}, '${id}', '${obra.midia}', '${titulo}', '${obra.status}', ${obra.coracao ? "true" : "false"}, now() - ${posicao} * interval '1 minute', ${obra.paginas ?? "null"}, ${obra.episodios ? `array[${obra.episodios.join(", ")}]` : "null"}, ${obra.nota ?? "null"}, ${texto(obra.dia)}, ${texto(obra.capa)})`;
  });
  noBancoLocal(`
    insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, favorito, adicionado_em, total_de_paginas, episodios_por_temporada, nota, data_do_status, capa)
    values ${linhas.join(",\n")};
  `);
}

/** Escolhe os favoritos do Perfil (QL-13) entre as obras do backlog da conta, na ordem dada. */
export function escolherFavoritos(email: string, titulos: string[]) {
  const conta = contaDe(email);
  const lugares = titulos.map((titulo, posicao) => `('${titulo.replaceAll("'", "''")}', ${posicao + 1})`).join(", ");
  noBancoLocal(`
    insert into public.favoritos_do_perfil (usuario_id, item_id, lugar)
    select ${conta}, item.id, lugares.lugar from (values ${lugares}) lugares(titulo, lugar)
      join public.itens_do_backlog item on item.titulo = lugares.titulo and item.usuario_id = ${conta};
  `);
}

/** Dá um nome e um @ a cada conta e deixa as duas amigas, com o aceite já feito. */
export function fazerAmizade(uma: { email: string; nome: string }, outra: { email: string; nome: string }) {
  const contas = [uma, outra].map(({ email, nome }) => `(${contaDe(email)}, '${nome.replaceAll("'", "''")}', 'ql_${Math.random().toString(36).slice(2, 13)}')`).join(", ");
  noBancoLocal(`
    insert into public.contas (usuario_id, nome, usuario) values ${contas}
      on conflict (usuario_id) do update set nome = excluded.nome, usuario = excluded.usuario;
    insert into social.pessoas (dono) values (${contaDe(uma.email)}), (${contaDe(outra.email)}) on conflict do nothing;
    insert into social.lacos (de, para, aceite) values (${contaDe(uma.email)}, ${contaDe(outra.email)}, now());
  `);
}

/** Uma quest de filmes criada há 5 dias, com o prazo de 7, e a meta de filmes do ano, sem passar pela tela de Quests. */
export function criarQuestEMeta(email: string, { daQuest, daMeta }: { daQuest: number; daMeta: number }) {
  const conta = contaDe(email);
  noBancoLocal(`
    insert into public.side_quests (usuario_id, midia, quantidade, dias, criada_em, termina_em)
    values (${conta}, 'filme', ${daQuest}, 7, now() - interval '5 days', now() + interval '2 days');
    insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
    select ${conta}, 'filme', extract(year from ano), ${daMeta}, ano at time zone 'America/Sao_Paulo', (ano + interval '1 year') at time zone 'America/Sao_Paulo'
      from (select date_trunc('year', now() at time zone 'America/Sao_Paulo') as ano) hoje;
  `);
}

/**
 * Roda uma consulta no Supabase local e devolve as linhas. Sem pedir, a CLI responde em tabela no CI e em JSON
 * quando percebe um agente: o JSON vai pedido. Ele vem como a lista de linhas ou dentro de `rows`.
 */
function consultarNoBancoLocal<Linha>(sql: string): Linha[] {
  const pasta = mkdtempSync(join(tmpdir(), "quest-log-e2e-"));
  const arquivo = join(pasta, "consultar.sql");
  writeFileSync(arquivo, sql);
  try {
    const argumentos = [CLI_DO_SUPABASE, "db", "query", "--output-format", "json", "--file", arquivo];
    const saida = execFileSync(process.execPath, argumentos, { stdio: "pipe" }).toString();
    const inicio = saida.search(/[[{]/);
    const fimDoJson = Math.max(saida.lastIndexOf("}"), saida.lastIndexOf("]")) + 1;
    if (inicio < 0) throw new Error(`a CLI não respondeu em JSON: ${saida.slice(0, 200)}`);
    const resposta = JSON.parse(saida.slice(inicio, fimDoJson));
    return (Array.isArray(resposta) ? resposta : resposta.rows) as Linha[];
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

/** O id da conta, que dá o nome da pasta dela no balde das imagens. */
export function idDaConta(email: string): string {
  const [linha] = consultarNoBancoLocal<{ id: string }>(`select id from auth.users where email = '${email.replace(/'/g, "")}';`);
  if (!linha) throw new Error(`conta não encontrada: ${email}`);
  return linha.id;
}

/** As imagens próprias numa pasta do balde (QL-13): o nome de cada arquivo, sem a pasta, e o tipo. */
export function imagensNaPasta(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error(`id inesperado: ${id}`);
  return consultarNoBancoLocal<{ nome: string; tipo: string }>(
    `select split_part(name, '/', 2) as nome, metadata->>'mimetype' as tipo from storage.objects
     where bucket_id = 'imagens-do-perfil' and split_part(name, '/', 1) = '${id}' order by name;`,
  );
}

/** A meta de livros de um ano passado, já completada: a recompensa no extrato é o que diz que ela foi. */
export function completarAMetaDeLivros(email: string, quantidade: number) {
  noBancoLocal(`
    with meta as (
      insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
      values (${contaDe(email)}, 'livro', 2025, ${Math.trunc(quantidade)}, '2025-01-01 03:00Z', '2026-01-01 03:00Z') returning id, usuario_id
    )
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp) select usuario_id, id::text, 'meta', 100 from meta;
  `);
}

/** Como quem já tinha uma foto quando os outros passaram a poder vê-la (QL-13): ainda sem escolher quem vê. */
export function semEscolherQuemVeAsFotos(email: string) {
  noBancoLocal(`insert into social.pessoas (dono, fotos) values (${contaDe(email)}, null) on conflict (dono) do update set fotos = null;`);
}

/** Deixa os itens do Perfil de uma conta como os de antes de os avisos existirem: ganhos sem uma ação (QL-13, fatia 10). */
export function comoAntesDosAvisos(email: string) {
  noBancoLocal(`update public.itens_ganhos set pelo_evento = null where usuario_id = ${contaDe(email)};`);
}
