-- Metas anuais (QL-07, docs/features/ql-07-quests-e-metas.feature): a pessoa cria e apaga pelas
-- funções do banco, e o banco dá e estorna a recompensa junto com a mudança no backlog que
-- completou ou desfez a meta. As regras são as de src/domain/quests/metas.ts, com os mesmos casos
-- de metas.test.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(68);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text,
    true
  );
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Um id que combina com a mídia, como o banco exige.
create function pg_temp.id_de(midia text, numero integer) returns text language sql as $$
  select case midia when 'filme' then 'tmdb-filme-' when 'serie' then 'tmdb-serie-' when 'jogo' then 'igdb-' else 'ol-OL' end
    || numero || case midia when 'livro' then 'W' else '' end
$$;

-- Apaga o que a Ana tem, sem passar pelas regras: é a preparação, e não o que está sendo testado.
create function pg_temp.recomecar_a_ana() returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  alter table public.itens_do_backlog enable trigger user;
  delete from public.metas_anuais where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.side_quests where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.contas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
end;
$$;

-- O ano de hoje em São Paulo, e a meia-noite de 1º de janeiro de um ano num fuso.
create function pg_temp.ano_de_hoje() returns integer language sql as $$
  select extract(year from now() at time zone 'America/Sao_Paulo')::integer
$$;
create function pg_temp.virada(ano integer, fuso text default 'America/Sao_Paulo') returns timestamptz language sql as $$
  select make_date(ano, 1, 1)::timestamp at time zone fuso
$$;

-- Um instante deste ano, antes de agora: `fracao` do caminho entre 1º de janeiro e agora.
create function pg_temp.neste_ano(fracao numeric) returns timestamptz language sql as $$
  select pg_temp.virada(pg_temp.ano_de_hoje()) + (now() - pg_temp.virada(pg_temp.ano_de_hoje())) * fracao
$$;

-- Uma meta da Ana para o ano pedido, no fuso de São Paulo, sem passar pela função de criar.
create function pg_temp.meta_da_ana(midia text, quantidade integer, ano integer) returns uuid language plpgsql as $$
declare
  nova uuid;
begin
  insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', midia, ano, quantidade, pg_temp.virada(ano), pg_temp.virada(ano + 1))
  returning id into nova;
  return nova;
end;
$$;

-- Um item da Ana concluído pela primeira vez em `primeira`, sem passar pelas regras: o item e o
-- XP da conclusão, como os gatilhos teriam gravado. Com `de_novo`, ele foi desmarcado e concluído
-- outra vez nessa data; com status diferente de concluido, ele foi desmarcado depois.
create function pg_temp.concluido_da_ana(
  midia text, numero integer, primeira timestamptz, status text default 'concluido', de_novo timestamptz default null
) returns void language plpgsql as $$
declare
  xp integer := public.xp_do_item(midia, 'concluido', null, 'conclusao');
begin
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), midia, 'Item de teste', status,
            coalesce(de_novo, primeira));
  alter table public.itens_do_backlog enable trigger user;
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', xp, primeira);
  if status <> 'concluido' or de_novo is not null then
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
      values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', -xp, primeira + interval '1 minute');
  end if;
  if de_novo is not null then
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
      values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', xp, de_novo);
  end if;
end;
$$;

-- O andamento de uma meta como texto: "estado contados recompensa [completada em]", em UTC.
create function pg_temp.andamento(meta uuid, agora timestamptz default now()) returns text language plpgsql as $$
begin
  return (select andamento.estado || ' ' || andamento.contados || ' ' || andamento.recompensa
         || coalesce(' ' || to_char(andamento.completada_em at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), '')
    from public.andamento_das_metas('a0a0a0a0-0000-4000-8000-00000000000a', agora) andamento
   where andamento.id = meta);
end;
$$;

-- O XP que a meta já deu à Ana: a soma dos eventos dela.
create function pg_temp.xp_da_meta(meta uuid) returns integer language sql as $$
  select coalesce(sum(xp), 0)::integer from public.eventos_de_xp
   where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'meta' and id_na_fonte = meta::text
$$;

-- A tabela e as permissões.
select has_table('public', 'metas_anuais', 'as metas anuais têm uma tabela');
select is_definer('public', 'criar_meta_anual', array['text', 'integer', 'integer'], 'criar roda com os poderes do dono');
select is_definer('public', 'apagar_meta_anual', array['uuid'], 'apagar roda com os poderes do dono');

-- Criar: "Ler 24 livros" deste ano, que vai da meia-noite de 1º de janeiro à de 1º/1 do ano seguinte.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  format('select public.criar_meta_anual(%L, 24, %s)', 'livro', pg_temp.ano_de_hoje()),
  'a Ana cria a meta de ler 24 livros neste ano'
);
reset role;
select results_eq(
  $$select midia, ano::integer, quantidade::integer,
           comeca_em = pg_temp.virada(pg_temp.ano_de_hoje()), termina_em = pg_temp.virada(pg_temp.ano_de_hoje() + 1)
      from public.metas_anuais where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'$$,
  $$values ('livro'::text, pg_temp.ano_de_hoje(), 24, true, true)$$,
  'a meta guarda a mídia, o ano e a quantidade, e vai até as 23:59 de 31 de dezembro, em São Paulo'
);

-- Com o fuso de Tóquio guardado na conta, o ano que vale é o de Tóquio.
select pg_temp.recomecar_a_ana();
insert into public.contas (usuario_id, fuso) values ('a0a0a0a0-0000-4000-8000-00000000000a', 'Asia/Tokyo');
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_meta_anual('livro', 24, extract(year from now() at time zone 'Asia/Tokyo')::integer);
reset role;
select is(
  (select comeca_em from public.metas_anuais where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  pg_temp.virada(extract(year from now() at time zone 'Asia/Tokyo')::integer, 'Asia/Tokyo'),
  'com o fuso de Tóquio, o ano começa à meia-noite de 1º de janeiro em Tóquio'
);

-- A quantidade vai de 1 a 100, e a mídia é uma das quatro.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(format('select public.criar_meta_anual(%L, 0, %s)', 'filme', pg_temp.ano_de_hoje()), '22023', 'quantidade', 'quantidade 0 não cria');
select lives_ok(format('select public.criar_meta_anual(%L, 1, %s)', 'filme', pg_temp.ano_de_hoje()), 'quantidade 1 cria');
select lives_ok(format('select public.criar_meta_anual(%L, 100, %s)', 'jogo', pg_temp.ano_de_hoje()), 'quantidade 100 cria');
select throws_ok(format('select public.criar_meta_anual(%L, 101, %s)', 'serie', pg_temp.ano_de_hoje()), '22023', 'quantidade', 'quantidade 101 não cria');
select throws_ok(format('select public.criar_meta_anual(%L, 5, %s)', 'musica', pg_temp.ano_de_hoje()), '22023', 'midia', 'uma mídia que não existe não cria');
select throws_ok(format('select public.criar_meta_anual(null, 5, %s)', pg_temp.ano_de_hoje()), '22023', 'midia', 'meta sem mídia não cria');
reset role;

-- O ano: o de hoje e, em dezembro, o seguinte. Antes e depois disso, não cria.
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(format('select public.criar_meta_anual(%L, 5, %s)', 'serie', pg_temp.ano_de_hoje() - 1), '22023', 'ano', 'a meta do ano passado não é criada');
select throws_ok(format('select public.criar_meta_anual(%L, 5, %s)', 'serie', pg_temp.ano_de_hoje() + 2), '22023', 'ano', 'a meta de daqui a dois anos não é criada');
reset role;
select results_eq(
  $$select public.anos_da_nova_meta('America/Sao_Paulo', '2026-11-30 15:00Z')$$, $$values (2026)$$,
  'em 30 de novembro, só a meta deste ano'
);
select results_eq(
  $$select public.anos_da_nova_meta('America/Sao_Paulo', '2026-12-01 02:59:59.999Z')$$, $$values (2026)$$,
  'às 23:59 de 30 de novembro em São Paulo, ainda é novembro'
);
select results_eq(
  $$select public.anos_da_nova_meta('America/Sao_Paulo', '2026-12-01 03:00Z')$$, $$values (2026), (2027)$$,
  'à meia-noite de 1º de dezembro em São Paulo, a deste ano e a do seguinte'
);
select results_eq(
  $$select public.anos_da_nova_meta('America/Sao_Paulo', '2027-01-01 02:59:59.999Z')$$, $$values (2026), (2027)$$,
  'às 23:59 de 31 de dezembro, ainda as duas'
);
select results_eq(
  $$select public.anos_da_nova_meta('America/Sao_Paulo', '2027-01-01 03:00Z')$$, $$values (2027)$$,
  'à meia-noite de 1º de janeiro, só a do ano novo'
);

-- Uma meta por mídia em cada ano; o ja-existe vem antes da quantidade.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_meta_anual('livro', 24, pg_temp.ano_de_hoje());
select throws_ok(format('select public.criar_meta_anual(%L, 30, %s)', 'livro', pg_temp.ano_de_hoje()), '22023', 'ja-existe', 'com a meta de livros do ano, outra de livros não é criada');
select throws_ok(format('select public.criar_meta_anual(%L, 0, %s)', 'livro', pg_temp.ano_de_hoje()), '22023', 'ja-existe', 'com a meta que já existe, a quantidade errada nem é olhada');
select lives_ok(format('select public.criar_meta_anual(%L, 30, %s)', 'filme', pg_temp.ano_de_hoje()), 'a meta de filmes do mesmo ano é criada');
reset role;

-- Pedir mais: com 5 filmes concluídos pela primeira vez neste ano, a meta vai de 6 a 100.
select pg_temp.recomecar_a_ana();
select pg_temp.concluido_da_ana('filme', 1, pg_temp.neste_ano(0.1));
select pg_temp.concluido_da_ana('filme', 2, pg_temp.neste_ano(0.2));
select pg_temp.concluido_da_ana('filme', 3, pg_temp.neste_ano(0.3));
select pg_temp.concluido_da_ana('filme', 4, pg_temp.neste_ano(0.4));
select pg_temp.concluido_da_ana('filme', 5, pg_temp.neste_ano(0.5));
-- Não contam: o de antes deste ano, mesmo concluído de novo agora, o desmarcado e o jogo.
select pg_temp.concluido_da_ana('filme', 6, pg_temp.virada(pg_temp.ano_de_hoje()) - interval '1 day', 'concluido', pg_temp.neste_ano(0.6));
select pg_temp.concluido_da_ana('filme', 7, pg_temp.neste_ano(0.7), 'em_andamento');
select pg_temp.concluido_da_ana('jogo', 1, pg_temp.neste_ano(0.8));
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(format('select public.criar_meta_anual(%L, 4, %s)', 'filme', pg_temp.ano_de_hoje()), '22023', 'pedir-mais', 'com 5 filmes no ano, a meta de 4 não é criada');
select throws_ok(format('select public.criar_meta_anual(%L, 5, %s)', 'filme', pg_temp.ano_de_hoje()), '22023', 'pedir-mais', 'com 5 filmes no ano, a meta de 5 não é criada');
select throws_ok(format('select public.criar_meta_anual(%L, 0, %s)', 'filme', pg_temp.ano_de_hoje()), '22023', 'quantidade', 'a quantidade vem antes de pedir mais');
select lives_ok(format('select public.criar_meta_anual(%L, 6, %s)', 'filme', pg_temp.ano_de_hoje()), 'com 5 filmes no ano, a meta de 6 é criada');
reset role;
select is(
  pg_temp.andamento((select id from public.metas_anuais where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a')),
  'ativa 5 1500',
  'a meta nova começa com os 5 filmes do ano, em 5 / 6, e não dá XP na hora'
);
select is(
  (select count(*)::integer from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'meta'),
  0,
  'criar a meta não grava XP'
);

-- As metas ficam fora do limite de quests: com 3 quests ativas, a meta é criada.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_side_quest('filme', 2, 30);
select public.criar_side_quest('jogo', 2, 30);
select public.criar_side_quest('livro', 2, 30);
select lives_ok(format('select public.criar_meta_anual(%L, 24, %s)', 'livro', pg_temp.ano_de_hoje()), 'com 3 quests ativas, a Ana cria a meta');
reset role;

-- O que conta: os itens da mídia concluídos agora, concluídos pela primeira vez no ano da meta.
select pg_temp.recomecar_a_ana();
create temporary table metas (nome text primary key, id uuid);
-- Os testes leem os ids também como a Ana e o Bruno.
grant select on metas to authenticated;
insert into metas values ('livros 2026', pg_temp.meta_da_ana('livro', 24, 2026));
select pg_temp.concluido_da_ana('livro', 1, timestamptz '2026-07-01 12:00Z');
select is(pg_temp.andamento((select id from metas where nome = 'livros 2026'), timestamptz '2026-12-11 15:00Z'), 'ativa 1 18000',
  'um livro concluído em 2026 conta: 1 / 24, e a recompensa é 24 × 1.500 ÷ 2');
select pg_temp.concluido_da_ana('livro', 2, timestamptz '2025-07-01 12:00Z');
select pg_temp.concluido_da_ana('livro', 3, timestamptz '2025-07-01 12:00Z', 'concluido', timestamptz '2026-03-01 12:00Z');
select pg_temp.concluido_da_ana('livro', 4, timestamptz '2026-03-01 12:00Z', 'em_andamento');
select pg_temp.concluido_da_ana('filme', 1, timestamptz '2026-07-01 12:00Z');
select pg_temp.concluido_da_ana('livro', 5, timestamptz '2026-01-01 02:59:59.999Z');
select pg_temp.concluido_da_ana('livro', 6, timestamptz '2027-01-01 03:00Z');
select is(pg_temp.andamento((select id from metas where nome = 'livros 2026'), timestamptz '2026-12-11 15:00Z'), 'ativa 1 18000',
  'não contam: o de 2025, o de 2025 concluído de novo em 2026, o desmarcado, o filme, as 23:59 de 2025 e a meia-noite de 2027');
select pg_temp.concluido_da_ana('livro', 7, timestamptz '2026-01-01 03:00Z');
select pg_temp.concluido_da_ana('livro', 8, timestamptz '2027-01-01 02:59:59.999Z');
select pg_temp.concluido_da_ana('livro', 9, timestamptz '2026-03-01 12:00Z', 'concluido', timestamptz '2026-04-01 12:00Z');
select is(pg_temp.andamento((select id from metas where nome = 'livros 2026'), timestamptz '2026-12-11 15:00Z'), 'ativa 4 18000',
  'contam a meia-noite de 1º de janeiro, as 23:59 de 31 de dezembro e o de 2026 concluído de novo');

-- Completar: no item da quantidade pedida, e o placar segue contando depois.
select pg_temp.recomecar_a_ana();
insert into metas values ('tres filmes', pg_temp.meta_da_ana('filme', 3, 2026));
select pg_temp.concluido_da_ana('filme', 1, timestamptz '2026-03-01 12:00Z');
select pg_temp.concluido_da_ana('filme', 2, timestamptz '2026-05-01 12:00Z');
select is(pg_temp.andamento((select id from metas where nome = 'tres filmes'), timestamptz '2026-12-11 15:00Z'), 'ativa 2 750',
  'com 2 / 3, a meta está ativa');
select pg_temp.concluido_da_ana('filme', 3, timestamptz '2026-11-01 12:00Z');
select pg_temp.concluido_da_ana('filme', 4, timestamptz '2026-09-01 12:00Z');
select is(pg_temp.andamento((select id from metas where nome = 'tres filmes'), timestamptz '2026-12-11 15:00Z'), 'completada 4 750 2026-09-01 12:00',
  'completada na data do 3º filme, e o placar segue em 4 / 3');
select is(pg_temp.andamento((select id from metas where nome = 'tres filmes'), timestamptz '2027-03-01 12:00Z'), 'completada 4 750 2026-09-01 12:00',
  'vista no ano seguinte, continua completada');

-- O fim do ano, sem completar: às 23:59 de 31 de dezembro, ainda ativa; à meia-noite, falhou.
select pg_temp.recomecar_a_ana();
insert into metas values ('vazia', pg_temp.meta_da_ana('livro', 24, 2026));
select is(pg_temp.andamento((select id from metas where nome = 'vazia'), timestamptz '2027-01-01 02:59:59.999Z'), 'ativa 0 18000',
  'um milissegundo antes do ano novo, a meta ainda está ativa');
select is(pg_temp.andamento((select id from metas where nome = 'vazia'), timestamptz '2027-01-01 03:00Z'), 'falhou 0 18000',
  'à meia-noite de 1º de janeiro, a meta falhou');

-- A recompensa, pelos gatilhos: a Ana tem a meta "Assistir 2 filmes" deste ano, e Matrix já contou.
select pg_temp.recomecar_a_ana();
insert into metas values ('dois filmes', pg_temp.meta_da_ana('filme', 2, pg_temp.ano_de_hoje()));
select pg_temp.concluido_da_ana('filme', 603, pg_temp.neste_ano(0.5));
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-438631', 'filme', 'Duna', 'em_andamento');
alter table public.itens_do_backlog enable trigger user;

select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-438631';
reset role;
select is(pg_temp.xp_da_meta((select id from metas where nome = 'dois filmes')), 500,
  'concluir Duna completa a meta, e a Ana ganha os 500 XP dela: 2 × 500 ÷ 2');
select is(
  (select count(*)::integer from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'meta'),
  1,
  'a recompensa é um evento de XP só'
);
select ok(
  not exists (select 1 from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and conquista = 'missao-cumprida'),
  'completar uma meta não desbloqueia a Missão Cumprida'
);

-- Desfazer: desmarcar Matrix estorna a recompensa, e a meta volta a ficar ativa.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_meta((select id from metas where nome = 'dois filmes')), 0, 'desmarcar Matrix estorna os 500 XP da meta');
select is(pg_temp.andamento((select id from metas where nome = 'dois filmes')), 'ativa 1 500', 'a meta volta a ficar ativa, com 1 / 2');

-- Concluir Matrix de novo completa a meta outra vez: no total, os 500 XP uma vez.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_meta((select id from metas where nome = 'dois filmes')), 500, 'concluir Matrix de novo devolve os 500 XP, uma vez');

-- Tirar Duna do backlog faz o mesmo que desmarcar.
select pg_temp.entrar_como('ana@teste.quest');
delete from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631';
reset role;
select is(pg_temp.xp_da_meta((select id from metas where nome = 'dois filmes')), 0, 'tirar Duna do backlog estorna os 500 XP da meta');

-- Mudar o que não é status não mexe na meta.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set favorito = true where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(
  (select count(*)::integer from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'meta'),
  4,
  'marcar favorito não grava nada da meta: só ganhar, estornar, ganhar e estornar'
);

-- Uma meta do ano passado, completada e desfeita agora: falhou, sem a recompensa.
select pg_temp.recomecar_a_ana();
insert into metas values ('ano passado', pg_temp.meta_da_ana('filme', 1, pg_temp.ano_de_hoje() - 1));
select pg_temp.concluido_da_ana('filme', 603, pg_temp.virada(pg_temp.ano_de_hoje()) - interval '10 days');
select public.acertar_as_metas('a0a0a0a0-0000-4000-8000-00000000000a');
select is(pg_temp.xp_da_meta((select id from metas where nome = 'ano passado')), 250, 'a meta de 1 filme do ano passado, completada, dá 500 ÷ 2');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_meta((select id from metas where nome = 'ano passado')), 0, 'desmarcada depois do fim do ano, a meta perde a recompensa');
select is(pg_temp.andamento((select id from metas where nome = 'ano passado')), 'falhou 0 250', 'e aparece como falhou');
select public.acertar_as_metas('a0a0a0a0-0000-4000-8000-00000000000a');
select is(pg_temp.xp_da_meta((select id from metas where nome = 'ano passado')), 0, 'acertar de novo não muda nada');

-- Uma conclusão conta para a meta do ano e para as quests em que ela cabe.
select pg_temp.recomecar_a_ana();
insert into metas values ('um filme', pg_temp.meta_da_ana('filme', 1, pg_temp.ano_de_hoje()));
insert into public.side_quests (usuario_id, midia, quantidade, dias, criada_em, termina_em)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'filme', 1, 7, now() - interval '1 minute', now() + interval '6 days');
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-603', 'filme', 'Matrix', 'em_andamento');
alter table public.itens_do_backlog enable trigger user;
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-603';
reset role;
select results_eq(
  $$select motivo, sum(xp)::integer from public.eventos_de_xp
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo in ('meta', 'quest')
     group by motivo order by motivo$$,
  $$values ('meta'::text, 250), ('quest'::text, 250)$$,
  'Matrix completa a meta e a quest: 250 XP de cada'
);

-- Apagar: só a própria meta, e só a ativa.
select pg_temp.recomecar_a_ana();
insert into metas values
  ('ativa', pg_temp.meta_da_ana('livro', 24, pg_temp.ano_de_hoje())),
  ('ja completada', pg_temp.meta_da_ana('filme', 1, pg_temp.ano_de_hoje())),
  ('ja falhou', pg_temp.meta_da_ana('jogo', 10, pg_temp.ano_de_hoje() - 1));
select pg_temp.concluido_da_ana('filme', 1, pg_temp.neste_ano(0.5));
select pg_temp.concluido_da_ana('livro', 1, pg_temp.neste_ano(0.2));
select pg_temp.concluido_da_ana('livro', 2, pg_temp.neste_ano(0.4));
insert into public.metas_anuais (id, usuario_id, midia, ano, quantidade, comeca_em, termina_em)
  values ('c0c0c0c0-0000-4000-8000-00000000000c', 'b0b0b0b0-0000-4000-8000-00000000000b', 'jogo', pg_temp.ano_de_hoje(), 5,
          pg_temp.virada(pg_temp.ano_de_hoje()), pg_temp.virada(pg_temp.ano_de_hoje() + 1));

select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  format('select public.apagar_meta_anual(%L)', (select id from metas where nome = 'ativa')),
  'a Ana apaga a meta ativa'
);
select throws_ok(
  format('select public.apagar_meta_anual(%L)', (select id from metas where nome = 'ja completada')),
  '22023', 'nao-ativa', 'a Ana não apaga a completada'
);
select throws_ok(
  format('select public.apagar_meta_anual(%L)', (select id from metas where nome = 'ja falhou')),
  '22023', 'nao-ativa', 'a Ana não apaga a que falhou'
);
select throws_ok(
  $$select public.apagar_meta_anual('c0c0c0c0-0000-4000-8000-00000000000c')$$,
  '22023', 'nao-ativa', 'a Ana não apaga a meta do Bruno'
);
reset role;
select is_empty(
  format('select 1 from public.metas_anuais where id = %L', (select id from metas where nome = 'ativa')),
  'a meta apagada sai, e o lugar dos livros do ano fica livre'
);
select ok(
  exists (select 1 from public.metas_anuais where id = 'c0c0c0c0-0000-4000-8000-00000000000c'),
  'a meta do Bruno continua lá'
);

-- Depois de apagar, a meta nova no lugar também precisa pedir mais.
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(format('select public.criar_meta_anual(%L, 2, %s)', 'livro', pg_temp.ano_de_hoje()), '22023', 'pedir-mais', 'com 2 livros no ano, a meta nova de 2 não é criada');
select lives_ok(format('select public.criar_meta_anual(%L, 3, %s)', 'livro', pg_temp.ano_de_hoje()), 'a meta nova de 3 livros é criada no lugar da apagada');
reset role;

-- Cada um vê só as próprias metas, e ninguém grava na tabela fora das funções.
select pg_temp.entrar_como('bruno@teste.quest');
select results_eq(
  $$select id from public.metas_anuais$$,
  $$values ('c0c0c0c0-0000-4000-8000-00000000000c'::uuid)$$,
  'o Bruno vê só a meta dele'
);
select throws_ok(
  format($$insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
      values ('b0b0b0b0-0000-4000-8000-00000000000b', 'filme', %s, 1, now(), now())$$, pg_temp.ano_de_hoje()),
  '42501', null, 'o Bruno não cria meta pela tabela'
);
select throws_ok($$update public.metas_anuais set quantidade = 1$$, '42501', null, 'o Bruno não muda a quantidade pela tabela');
select throws_ok($$delete from public.metas_anuais$$, '42501', null, 'o Bruno não apaga meta pela tabela');
select throws_ok(
  $$select public.acertar_as_metas('b0b0b0b0-0000-4000-8000-00000000000b')$$,
  '42501', null, 'o Bruno não roda o acerto da recompensa'
);
select throws_ok(
  $$select * from public.andamento_das_metas('a0a0a0a0-0000-4000-8000-00000000000a', now())$$,
  '42501', null, 'o Bruno não lê o andamento das metas da Ana'
);
reset role;

-- Quem não entrou não lê, não cria e não apaga metas.
set local role anon;
select throws_ok($$select * from public.metas_anuais$$, '42501', null, 'sem login, ninguém lê metas');
select throws_ok($$select public.criar_meta_anual('jogo', 1, 2026)$$, '42501', null, 'sem login, ninguém cria metas');
select throws_ok(
  $$select public.apagar_meta_anual('c0c0c0c0-0000-4000-8000-00000000000c')$$,
  '42501', null, 'sem login, ninguém apaga metas'
);
reset role;

-- Apagar a conta leva junto as metas.
delete from auth.users where id = 'b0b0b0b0-0000-4000-8000-00000000000b';
select is_empty(
  $$select 1 from public.metas_anuais where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$,
  'apagar a conta do Bruno apaga as metas dele'
);

select * from finish();
rollback;
