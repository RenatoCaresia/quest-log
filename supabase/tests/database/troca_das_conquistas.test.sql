-- A troca das conquistas (QL-06, docs/features/ql-06-conquistas.feature, "As dez conquistas antigas
-- saem, e o XP delas fica"): nenhuma ação dá mais uma das dez, e quem já as tinha continua com o XP
-- e com o registro guardado no banco.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

-- Um catálogo do computador de quem testa não entra na conta.
update segredos.conquistas set ativa = false;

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

-- Põe um item no backlog sem passar pelas regras: é a preparação, e não o que está sendo testado.
create function pg_temp.item_de(dono uuid, id text, midia text, status text, desde timestamptz, nota smallint default null)
returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde, nota, avaliado_em)
    values (dono, id, midia, 'Item de teste', status, desde, nota, case when nota is not null then desde end);
  alter table public.itens_do_backlog enable trigger user;
end;
$$;

-- O XP de uma conta, por motivo, como "conclusao:500 nota:200".
create function pg_temp.xp_de(dono uuid) returns text language sql as $$
  select coalesce(string_agg(motivo || ':' || total, ' ' order by motivo), '')
    from (select motivo, sum(xp) as total from public.eventos_de_xp where usuario_id = dono group by motivo) as motivos
$$;

create function pg_temp.antigas_de(dono uuid) returns text language sql as $$
  select coalesce(string_agg(conquista, ' ' order by conquista), '') from public.conquistas where usuario_id = dono
$$;

-- ---------- As ações antigas não dão mais conquista ----------

-- O primeiro filme concluído: antes, o Primeiro Passo.
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'filme', 'em_andamento', now() - interval '1 day');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
select is(public.xp_total(), 500::bigint, 'o primeiro filme concluído dá só os 500 XP dele');
reset role;
select is(pg_temp.xp_de('a0a0a0a0-0000-4000-8000-00000000000a'), 'conclusao:500', 'sem o XP de uma conquista');
select is(pg_temp.antigas_de('a0a0a0a0-0000-4000-8000-00000000000a'), '', 'e sem conquista nenhuma');

-- O terceiro item em 7 dias (Maratonista), o 10º filme (Cinéfilo I) e as quatro mídias (Multiverso).
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-' || n, 'filme', 'concluido', now() - n * interval '1 hour', 8::smallint)
  from generate_series(2, 9) n;
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-serie-1', 'serie', 'concluido', now() - interval '1 day', 8::smallint);
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL1W', 'livro', 'concluido', now() - interval '1 day');
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'igdb-1', 'jogo', 'em_andamento', now() - interval '1 day');
select pg_temp.item_de('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-10', 'filme', 'em_andamento', now() - interval '1 day');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte in ('igdb-1', 'tmdb-filme-10');
reset role;
select is(pg_temp.antigas_de('a0a0a0a0-0000-4000-8000-00000000000a'), '', 'o 10º filme, a 4ª mídia e os vários da semana não dão conquista');

-- A 10ª nota (Crítico): nove itens já tinham nota.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set nota = 9 where id_na_fonte = 'tmdb-filme-10';
reset role;
select is(
  (select string_agg(motivo || ':' || xp, ' ' order by id) from public.eventos_de_xp
    where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo not in ('conclusao')),
  'nota:200',
  'a 10ª nota dá só os 200 XP da nota'
);

-- O primeiro abandono (Desapego).
select pg_temp.item_de('b0b0b0b0-0000-4000-8000-00000000000b', 'igdb-2', 'jogo', 'em_andamento', now() - interval '1 day');
select pg_temp.entrar_como('bruno@teste.quest');
update public.itens_do_backlog set status = 'abandonado' where id_na_fonte = 'igdb-2';
select is(public.xp_total(), 0::bigint, 'abandonar pela primeira vez não dá XP');
reset role;
select is(pg_temp.antigas_de('b0b0b0b0-0000-4000-8000-00000000000b'), '', 'nem conquista');

-- A primeira side quest completada (Missão Cumprida).
select pg_temp.item_de('b0b0b0b0-0000-4000-8000-00000000000b', 'tmdb-filme-50', 'filme', 'em_andamento', now() - interval '1 day');
select pg_temp.entrar_como('bruno@teste.quest');
select lives_ok($$select public.criar_side_quest('filme', 1, 7)$$, 'o Bruno cria uma side quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-50';
reset role;
select is(pg_temp.xp_de('b0b0b0b0-0000-4000-8000-00000000000b'), 'conclusao:500 quest:250', 'completar a primeira side quest dá o XP do filme e a recompensa dela');
select is(pg_temp.antigas_de('b0b0b0b0-0000-4000-8000-00000000000b'), '', 'sem a Missão Cumprida');

-- Guardar o fuso também conferia as dez.
select pg_temp.entrar_como('ana@teste.quest');
insert into public.contas (fuso) values ('UTC');
update public.contas set fuso = 'America/Sao_Paulo';
reset role;
select is(pg_temp.antigas_de('a0a0a0a0-0000-4000-8000-00000000000a'), '', 'guardar e trocar o fuso não dão conquista');

-- ---------- Quem já tinha conquistas antigas não perde nada ----------

-- A Carla tinha 4.200 XP: 1.000 de duas antigas e 3.200 do resto.
insert into auth.users (id, email) values ('c0c0c0c0-0000-4000-8000-00000000000c', 'carla@teste.quest');
insert into public.conquistas (usuario_id, conquista, desbloqueada_em, retroativa) values
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'primeiro-passo', '2026-11-02 12:00Z', true),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'desapego', '2026-12-03 12:00Z', false);
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em) values
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'tmdb-serie-70', 'conclusao', 1500, '2026-11-01 12:00Z'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'igdb-70', 'conclusao', 1500, '2026-11-02 12:00Z'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'igdb-70', 'nota', 200, '2026-11-02 12:00Z'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'primeiro-passo', 'conquista', 500, '2026-11-02 12:00Z'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'desapego', 'conquista', 500, '2026-12-03 12:00Z');
select pg_temp.item_de('c0c0c0c0-0000-4000-8000-00000000000c', 'tmdb-filme-71', 'filme', 'em_andamento', now() - interval '1 day');
select pg_temp.item_de('c0c0c0c0-0000-4000-8000-00000000000c', 'tmdb-filme-72', 'filme', 'em_andamento', now() - interval '1 day');

select pg_temp.entrar_como('carla@teste.quest');
select is(public.xp_total(), 4200::bigint, 'a Carla continua com 4.200 XP');
select is_empty($$select id from public.descobertas$$, 'as antigas não contam como descobertas');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-71';
update public.itens_do_backlog set status = 'abandonado' where id_na_fonte = 'tmdb-filme-72';
select is(public.xp_total(), 4700::bigint, 'concluir e abandonar de novo dão só os 500 XP do filme');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-71';
select is(public.xp_total(), 4200::bigint, 'desmarcar tira só o que o filme deu');
reset role;
select is(pg_temp.antigas_de('c0c0c0c0-0000-4000-8000-00000000000c'), 'desapego primeiro-passo', 'o registro das antigas continua no banco');

-- ---------- O caminho antigo não existe mais ----------

select hasnt_trigger('public', 'itens_do_backlog', 'desbloquear_conquistas', 'mudar um item não confere mais as dez');
select hasnt_trigger('public', 'contas', 'desbloquear_conquistas', 'nem guardar o fuso');
select hasnt_function('public', 'desbloquear_conquistas_da_mudanca', 'a função do gatilho saiu');
select hasnt_function('public', 'desbloquear_conquistas', 'a que desbloqueava saiu');
select hasnt_function('public', 'conquistas_cumpridas', 'as regras das dez saíram');
select hasnt_function('public', 'acertar_as_conquistas', 'o acerto das retroativas saiu');
select hasnt_function('public', 'ver_as_retroativas', 'a marca do aviso antigo saiu');
select has_trigger('public', 'itens_do_backlog', 'terminar_e_descobrir', 'o motor das secretas continua ligado');
select is(
  (select tgname::text from pg_trigger where tgrelid = 'public.itens_do_backlog'::regclass and not tgisinternal order by tgname desc limit 1),
  'terminar_e_descobrir',
  'e é o último a rodar'
);

-- ---------- O registro antigo fica guardado, e só o banco o vê ----------

select pg_temp.entrar_como('carla@teste.quest');
select throws_ok(
  $$insert into public.conquistas (usuario_id, conquista, desbloqueada_em) values ('c0c0c0c0-0000-4000-8000-00000000000c', 'critico', now())$$,
  '42501', null, 'ninguém se dá uma antiga'
);
select throws_ok($$update public.conquistas set desbloqueada_em = now()$$, '42501', null, 'nem muda uma');
select throws_ok($$delete from public.conquistas$$, '42501', null, 'nem apaga uma');
select throws_ok($$select conquista from public.conquistas$$, '42501', null, 'nem lê as próprias');
reset role;
delete from auth.users where id = 'c0c0c0c0-0000-4000-8000-00000000000c';
select is(pg_temp.antigas_de('c0c0c0c0-0000-4000-8000-00000000000c'), '', 'apagar a conta leva o registro junto');

select * from finish();
rollback;
