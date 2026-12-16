-- O que nasceu com as dez conquistas antigas (QL-06) e continua: o fuso guardado na conta, que vale
-- para as sessões, as quests e as metas, e a data em que o item ganhou a nota de agora.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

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

-- ---------- O fuso guardado na conta (decidido em 10/12/2026) ----------

select has_table('public', 'contas', 'a conta guarda o fuso de quem usa');
insert into public.contas (usuario_id, fuso) values ('b0b0b0b0-0000-4000-8000-00000000000b', 'Europe/Lisbon');
select is(public.fuso_da_conta('a0a0a0a0-0000-4000-8000-00000000000a'), 'America/Sao_Paulo', 'sem fuso gravado, vale America/Sao_Paulo');
select pg_temp.entrar_como('ana@teste.quest');
insert into public.contas (fuso) values ('America/Manaus');
select is((select fuso from public.contas), 'America/Manaus', 'a Ana grava o fuso dela e vê só a própria conta');
update public.contas set fuso = 'UTC';
select throws_ok(
  $$update public.contas set fuso = 'Lua/Base_Alfa'$$,
  '23514',
  null,
  'um fuso que não existe é recusado'
);
select throws_ok(
  $$insert into public.contas (usuario_id, fuso) values ('b0b0b0b0-0000-4000-8000-00000000000b', 'UTC')$$,
  '42501',
  null,
  'a Ana não grava o fuso do Bruno'
);
select throws_ok(
  $$select public.fuso_da_conta('b0b0b0b0-0000-4000-8000-00000000000b')$$,
  '42501',
  null,
  'a Ana não pergunta o fuso do Bruno'
);
reset role;
select is(public.fuso_da_conta('a0a0a0a0-0000-4000-8000-00000000000a'), 'UTC', 'o fuso trocado vale');
select is(public.fuso_da_conta('b0b0b0b0-0000-4000-8000-00000000000b'), 'Europe/Lisbon', 'e o do Bruno continua o dele');

-- ---------- A data da nota ----------

select has_column('public', 'itens_do_backlog', 'avaliado_em', 'o item guarda quando ganhou a nota de agora');

alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde, nota, avaliado_em) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-serie-10', 'serie', 'Série', 'concluido', '2026-11-20 12:00Z', null, null),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL11W', 'livro', 'Livro', 'concluido', '2026-11-21 12:00Z', 8, '2026-12-01 09:00Z');
alter table public.itens_do_backlog enable trigger user;

select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set nota = 7 where id_na_fonte = 'tmdb-serie-10';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'tmdb-serie-10'),
  now(),
  'a primeira nota anota a data de hoje'
);
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set nota = 10 where id_na_fonte = 'ol-OL11W';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'ol-OL11W'),
  '2026-12-01 09:00Z'::timestamptz,
  'trocar a nota mantém a data da primeira'
);
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'ol-OL11W';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'ol-OL11W'),
  null,
  'desmarcar a conclusão apaga a nota e a data dela'
);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set avaliado_em = '2026-01-01' where id_na_fonte = 'tmdb-serie-10'$$,
  '42501',
  null,
  'a Ana não muda a data da nota'
);
select throws_ok(
  $$select public.datar_as_notas_de_antes()$$,
  '42501',
  null,
  'a Ana não roda o acerto das datas das notas'
);
reset role;

-- A data das notas de antes: a do último evento de XP da nota, ou a da conclusão, sem evento.
alter table public.itens_do_backlog disable trigger user;
delete from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde, nota) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'filme', 'Filme', 'concluido', '2026-11-10 12:00Z', 8),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-2', 'filme', 'Filme', 'concluido', '2026-11-15 12:00Z', 6),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-3', 'filme', 'Filme', 'concluido', '2026-11-16 12:00Z', null);
alter table public.itens_do_backlog enable trigger user;
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', 200, '2026-11-01 12:00Z'),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', -200, '2026-11-05 12:00Z'),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', 200, '2026-11-12 12:00Z');
select public.datar_as_notas_de_antes();
select results_eq(
  $$select id_na_fonte, avaliado_em from public.itens_do_backlog
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' order by id_na_fonte$$,
  $$values ('tmdb-filme-1'::text, '2026-11-12 12:00Z'::timestamptz),
           ('tmdb-filme-2', '2026-11-15 12:00Z'),
           ('tmdb-filme-3', null)$$,
  'cada nota de antes ganha a data do último XP da nota, ou a da conclusão'
);

-- ---------- Quem vê, e apagar a conta ----------

set local role anon;
select throws_ok($$select * from public.contas$$, '42501', null, 'sem login, ninguém lê contas');
select throws_ok($$select * from public.conquistas$$, '42501', null, 'nem o registro das conquistas antigas');
reset role;

insert into public.conquistas (usuario_id, conquista, desbloqueada_em) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'critico', '2026-11-11 12:00Z'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'desapego', '2026-11-11 12:00Z');
select pg_temp.entrar_como('bruno@teste.quest');
select throws_ok($$select * from public.conquistas$$, '42501', null, 'nem quem entrou lê as antigas: o app não as mostra mais (QL-06)');
reset role;

delete from auth.users where id = 'b0b0b0b0-0000-4000-8000-00000000000b';
select is_empty(
  $$select 1 from public.contas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$,
  'apagar a conta do Bruno apaga o fuso dele'
);

select * from finish();
rollback;
