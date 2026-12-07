-- Gerenciar o backlog (QL-04, docs/features/ql-04-backlog.feature): o banco garante as
-- regras do status, da nota e do favorito, e não só a tela.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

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

-- O item de teste começa em "Quero" e, como superusuário, a gente põe ele no status que o
-- teste pede, sem passar pelas regras (é a preparação, não o que está sendo testado).
create function pg_temp.duna_em(status_inicial text, nota_inicial smallint default null) returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  update public.itens_do_backlog
     set status = status_inicial, nota = nota_inicial, status_desde = '2026-11-12 12:00:00+00'
   where id_na_fonte = 'ol-OL893415W' and usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  alter table public.itens_do_backlog enable trigger user;
end;
$$;

create function pg_temp.duna() returns public.itens_do_backlog language sql as $$
  select * from public.itens_do_backlog where id_na_fonte = 'ol-OL893415W' and usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'
$$;

select has_column('public', 'itens_do_backlog', 'status_desde', 'cada item guarda desde quando está no status');
select has_column('public', 'itens_do_backlog', 'nota', 'cada item pode ter uma nota');
select has_column('public', 'itens_do_backlog', 'favorito', 'cada item pode ser favorito');

-- A Ana adiciona o livro "Duna", e o Bruno, o filme.
select pg_temp.entrar_como('ana@teste.quest');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo, autoria, ano)
  values ('ol-OL893415W', 'livro', 'Duna', 'Frank Herbert', 1965);
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo, ano)
  values ('tmdb-filme-438631', 'filme', 'Duna', 2021);
reset role;

select is((pg_temp.duna()).favorito, false, 'um item novo não é favorito');
select is((pg_temp.duna()).nota, null::smallint, 'um item novo não tem nota');

-- A tabela de transições de docs/regras-do-jogo.md, célula por célula.
select results_eq(
  $$select de || '>' || para from unnest(array['quero','em_andamento','pausado','concluido','abandonado']) de,
      unnest(array['quero','em_andamento','pausado','concluido','abandonado']) para
    where public.pode_mudar_de_status(de, para) order by 1$$,
  $$values ('abandonado>concluido'), ('abandonado>em_andamento'), ('abandonado>quero'),
           ('concluido>em_andamento'),
           ('em_andamento>abandonado'), ('em_andamento>concluido'), ('em_andamento>pausado'), ('em_andamento>quero'),
           ('pausado>abandonado'), ('pausado>concluido'), ('pausado>em_andamento'), ('pausado>quero'),
           ('quero>abandonado'), ('quero>concluido'), ('quero>em_andamento')$$,
  'só as 15 transições permitidas da tabela passam, e a diagonal não é mudança'
);

-- Mudar o status pelo app (o papel "authenticated").
select pg_temp.duna_em('quero');
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  $$update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'ol-OL893415W'$$,
  'a Ana começa a ler "Duna": de Quero para Em andamento'
);
reset role;
select is((pg_temp.duna()).status, 'em_andamento', 'o livro fica Em andamento');
select ok((pg_temp.duna()).status_desde > '2026-11-12 12:00:00+00', 'e "desde quando" passa a ser agora');

select pg_temp.duna_em('quero');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set status = 'pausado' where id_na_fonte = 'ol-OL893415W'$$,
  '23514',
  null,
  'de Quero não dá para pausar, nem gravando direto no banco'
);
reset role;
select is((pg_temp.duna()).status, 'quero', 'e o item continua Quero');

select pg_temp.duna_em('concluido');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set status = 'abandonado' where id_na_fonte = 'ol-OL893415W'$$,
  '23514',
  null,
  'de Concluído não dá para abandonar: só desmarcando'
);
reset role;

-- Desmarcar a conclusão apaga a nota (decidido em 06/12/2026).
select pg_temp.duna_em('concluido', 9::smallint);
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  $$update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'ol-OL893415W'$$,
  'a Ana desmarca a conclusão de "Duna"'
);
reset role;
select is((pg_temp.duna()).status, 'em_andamento', 'desmarcar volta para Em andamento');
select is((pg_temp.duna()).nota, null::smallint, 'e a nota 4 estrelas e meia some');

-- A nota: de 1 a 10 (cada ponto é meia estrela), só em item concluído, e não volta a "sem nota".
select pg_temp.duna_em('concluido');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set nota = 0 where id_na_fonte = 'ol-OL893415W'$$, '23514', null, 'nota 0 é recusada');
select lives_ok($$update public.itens_do_backlog set nota = 1 where id_na_fonte = 'ol-OL893415W'$$, 'nota 1 (meia estrela) é aceita');
select lives_ok($$update public.itens_do_backlog set nota = 2 where id_na_fonte = 'ol-OL893415W'$$, 'nota 2 (1 estrela) é aceita');
select lives_ok($$update public.itens_do_backlog set nota = 9 where id_na_fonte = 'ol-OL893415W'$$, 'nota 9 (4 estrelas e meia) é aceita');
select lives_ok($$update public.itens_do_backlog set nota = 10 where id_na_fonte = 'ol-OL893415W'$$, 'nota 10 (5 estrelas) é aceita');
select throws_ok($$update public.itens_do_backlog set nota = 11 where id_na_fonte = 'ol-OL893415W'$$, '23514', null, 'nota 11 é recusada');
select throws_ok(
  $$update public.itens_do_backlog set nota = null where id_na_fonte = 'ol-OL893415W'$$,
  '23514',
  null,
  'depois da primeira nota, dá para trocar, mas não tirar'
);
reset role;

select pg_temp.duna_em('em_andamento');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set nota = 8 where id_na_fonte = 'ol-OL893415W'$$,
  '23514',
  null,
  'item que não está concluído não tem nota'
);

-- O favorito vale em qualquer status, e não muda o "desde quando".
select lives_ok(
  $$update public.itens_do_backlog set favorito = true where id_na_fonte = 'ol-OL893415W'$$,
  'a Ana marca "Duna" como favorito'
);
reset role;
select is((pg_temp.duna()).favorito, true, '"Duna" fica favorito');
select is((pg_temp.duna()).status_desde, '2026-11-12 12:00:00+00'::timestamptz, 'mudar o favorito não muda desde quando o item está no status');

-- Só o status, a nota e o favorito mudam pelo app; o resto é do banco.
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set titulo = 'Duna 2' where id_na_fonte = 'ol-OL893415W'$$,
  '42501',
  null,
  'o título é a cópia da busca: o app não muda'
);
select throws_ok(
  $$update public.itens_do_backlog set status_desde = '2020-01-01' where id_na_fonte = 'ol-OL893415W'$$,
  '42501',
  null,
  '"desde quando" é o banco que grava'
);
reset role;

-- Cada um muda só o próprio backlog, mesmo sem "where".
select pg_temp.entrar_como('bruno@teste.quest');
update public.itens_do_backlog set favorito = true;
reset role;
select is((select favorito from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631' and usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), true, 'o Bruno favorita o filme dele');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set favorito = false;
reset role;
select is((select favorito from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631' and usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), true, 'e a Ana não mexe no backlog do Bruno');

select * from finish();
rollback;
