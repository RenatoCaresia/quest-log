-- XP e níveis (QL-05, docs/features/ql-05-xp-e-niveis.feature): o banco grava os eventos de
-- XP junto com cada mudança no backlog, e não só a tela. A tabela de mudanças é a mesma de
-- src/domain/progressao/xp.test.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'carla@teste.quest');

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

-- Os eventos de XP de um item da Ana, em ordem, como "conclusao:500 nota:200".
create function pg_temp.eventos_da_ana(item text) returns text language sql as $$
  select coalesce(string_agg(motivo || ':' || xp, ' ' order by id), '')
    from public.eventos_de_xp
   where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and id_na_fonte = item
$$;

-- Prepara um item da Ana no estado "antes", sem passar pelas regras nem gravar XP (é a
-- preparação, e não o que está sendo testado), faz a mudança como a Ana, pelo app, e devolve
-- os eventos que ela gerou.
create function pg_temp.mudanca(
  midia text, status_antes text, nota_antes smallint, status_depois text, nota_depois smallint
) returns text language plpgsql as $$
declare
  -- Um id que combina com a mídia, como o banco exige.
  item text := case midia when 'filme' then 'tmdb-filme-1000' when 'serie' then 'tmdb-serie-1000'
    when 'jogo' then 'igdb-1000' else 'ol-OL1000W' end;
begin
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, nota)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', item, midia, 'Item de teste', status_antes, nota_antes);
  alter table public.itens_do_backlog enable trigger user;

  perform pg_temp.entrar_como('ana@teste.quest');
  update public.itens_do_backlog set status = status_depois, nota = nota_depois where id_na_fonte = item;
  perform set_config('role', 'postgres', true);

  return pg_temp.eventos_da_ana(item);
end;
$$;

select has_table('public', 'eventos_de_xp', 'cada XP ganho ou estornado é um evento');

-- A tabela de decisão de xp.test.ts, feita pelo app.
select is(pg_temp.mudanca('filme', 'quero', null, 'concluido', null), 'conclusao:500', 'concluir vindo de Quero');
select is(pg_temp.mudanca('filme', 'em_andamento', null, 'concluido', null), 'conclusao:500', 'concluir um filme');
select is(pg_temp.mudanca('filme', 'pausado', null, 'concluido', null), 'conclusao:500', 'concluir vindo de Pausado');
select is(pg_temp.mudanca('filme', 'abandonado', null, 'concluido', null), 'conclusao:500', 'concluir vindo de Abandonado');
select is(pg_temp.mudanca('serie', 'em_andamento', null, 'concluido', null), 'conclusao:1500', 'concluir uma série');
select is(pg_temp.mudanca('livro', 'em_andamento', null, 'concluido', null), 'conclusao:1500', 'concluir um livro');
select is(pg_temp.mudanca('jogo', 'em_andamento', null, 'concluido', null), 'conclusao:2000', 'concluir um jogo');
select is(pg_temp.mudanca('filme', 'concluido', null, 'concluido', 8::smallint), 'nota:200', 'a primeira nota');
select is(pg_temp.mudanca('filme', 'concluido', 6::smallint, 'concluido', 8::smallint), '', 'trocar a nota');
select is(pg_temp.mudanca('filme', 'em_andamento', null, 'concluido', 8::smallint), 'conclusao:500 nota:200', 'concluir já com nota');
select is(pg_temp.mudanca('filme', 'concluido', null, 'em_andamento', null), 'conclusao:-500', 'desmarcar sem nota');
-- Desmarcar apaga a nota (QL-04), mesmo que o pedido não fale dela.
select is(pg_temp.mudanca('filme', 'concluido', 8::smallint, 'em_andamento', 8::smallint), 'conclusao:-500 nota:-200', 'desmarcar com nota');
select is(pg_temp.mudanca('filme', 'quero', null, 'em_andamento', null), '', 'Quero para Em andamento');
select is(pg_temp.mudanca('filme', 'quero', null, 'abandonado', null), '', 'Quero para Abandonado');
select is(pg_temp.mudanca('filme', 'em_andamento', null, 'quero', null), '', 'Em andamento para Quero');
select is(pg_temp.mudanca('filme', 'em_andamento', null, 'pausado', null), '', 'Em andamento para Pausado');
select is(pg_temp.mudanca('filme', 'em_andamento', null, 'abandonado', null), '', 'Em andamento para Abandonado');
select is(pg_temp.mudanca('filme', 'pausado', null, 'quero', null), '', 'Pausado para Quero');
select is(pg_temp.mudanca('filme', 'pausado', null, 'em_andamento', null), '', 'Pausado para Em andamento');
select is(pg_temp.mudanca('filme', 'pausado', null, 'abandonado', null), '', 'Pausado para Abandonado');
select is(pg_temp.mudanca('filme', 'abandonado', null, 'quero', null), '', 'Abandonado para Quero');
select is(pg_temp.mudanca('filme', 'abandonado', null, 'em_andamento', null), '', 'Abandonado para Em andamento');
select is(pg_temp.mudanca('filme', 'concluido', 8::smallint, 'concluido', 8::smallint), '', 'marcar favorito ou gravar a mesma coisa');

-- Adicionar não dá XP; tirar estorna o que o item ainda vale.
select is(pg_temp.mudanca('jogo', 'em_andamento', null, 'concluido', 10::smallint), 'conclusao:2000 nota:200', 'concluir um jogo já com nota');
select pg_temp.entrar_como('ana@teste.quest');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL893415W', 'livro', 'Duna');
delete from public.itens_do_backlog where id_na_fonte = 'igdb-1000';
reset role;
select is(pg_temp.eventos_da_ana('ol-OL893415W'), '', 'adicionar ao backlog não dá XP');
select is(pg_temp.eventos_da_ana('igdb-1000'), 'conclusao:2000 nota:200 conclusao:-2000 nota:-200', 'tirar um jogo concluído com nota estorna os 2.200 XP');

-- Adicionar, concluir e tirar várias vezes não acumula XP.
select pg_temp.entrar_como('ana@teste.quest');
delete from public.itens_do_backlog;
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-1', 'filme', 'Filme');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
delete from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-1';
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-1', 'filme', 'Filme');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
delete from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-1';
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-1', 'filme', 'Filme');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
select is(public.xp_total(), 500::bigint, 'adicionar, concluir e tirar três vezes dá 500 XP no total');

-- Concluir e avaliar de novo devolve o XP, sem contar em dobro.
update public.itens_do_backlog set nota = 8 where id_na_fonte = 'tmdb-filme-1';
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-1';
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
update public.itens_do_backlog set nota = 6 where id_na_fonte = 'tmdb-filme-1';
select is(public.xp_total(), 700::bigint, 'concluir e avaliar de novo: 700 XP no total, e não 1.400');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-1';
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
select is(public.xp_total(), 500::bigint, 'concluir de novo sem dar nota: 500 XP no total');
reset role;

-- A mudança e o XP são gravados juntos: uma mudança recusada não deixa XP.
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set status = 'pausado' where id_na_fonte = 'tmdb-filme-1'$$,
  '23514',
  null,
  'de Concluído não dá para ir para Pausado'
);
select is(public.xp_total(), 500::bigint, 'e o XP continua o mesmo');
reset role;

-- O XP retroativo: o que já estava concluído e avaliado antes do XP existir. O acerto dá a
-- diferença entre o que cada item vale e o XP que ele já deu, então rodar de novo não dá nada.
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, nota) values
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'igdb-1', 'jogo', 'Jogo', 'concluido', 10),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'tmdb-filme-2', 'filme', 'Filme', 'concluido', null),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'ol-OL1W', 'livro', 'Livro', 'em_andamento', null);
alter table public.itens_do_backlog enable trigger user;
create temp table eventos_da_ana_antes as
  select count(*) as quantos from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
select public.acertar_o_xp_dos_itens();
select pg_temp.entrar_como('carla@teste.quest');
select is(public.xp_total(), 2700::bigint, 'a Carla começa com o XP do jogo com nota e do filme: 2.700');
reset role;
select public.acertar_o_xp_dos_itens();
select pg_temp.entrar_como('carla@teste.quest');
select is(public.xp_total(), 2700::bigint, 'acertar de novo não dá XP em dobro');
reset role;
select is(
  (select count(*) from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  (select quantos from eventos_da_ana_antes),
  'o acerto não mexe em quem já está em dia'
);
select is(
  (select sum(xp) from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  500::bigint,
  'e a Ana continua com 500 XP'
);

-- Cada um vê só o próprio XP.
select pg_temp.entrar_como('bruno@teste.quest');
select is(public.xp_total(), 0::bigint, 'o Bruno, sem nada concluído, tem 0 XP');
select is_empty($$select 1 from public.eventos_de_xp$$, 'o Bruno não vê os eventos da Ana nem os da Carla');
reset role;
select pg_temp.entrar_como('ana@teste.quest');
select results_eq(
  $$select distinct usuario_id from public.eventos_de_xp$$,
  $$values ('a0a0a0a0-0000-4000-8000-00000000000a'::uuid)$$,
  'a Ana vê só os eventos dela'
);

-- O XP só muda pelo que acontece no backlog: pelo app, ninguém grava, muda nem apaga evento.
select throws_ok(
  $$insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'conclusao', 100000)$$,
  '42501',
  null,
  'a Ana não grava XP direto'
);
select throws_ok(
  $$update public.eventos_de_xp set xp = 100000$$,
  '42501',
  null,
  'a Ana não aumenta um evento'
);
select throws_ok(
  $$delete from public.eventos_de_xp$$,
  '42501',
  null,
  'a Ana não apaga um estorno'
);
select throws_ok(
  $$select public.acertar_o_xp_dos_itens()$$,
  '42501',
  null,
  'a Ana não roda o acerto do XP'
);
reset role;

-- Quem não entrou não lê nem grava XP.
set local role anon;
select throws_ok($$select 1 from public.eventos_de_xp$$, '42501', null, 'sem entrar, ninguém lê XP');
select throws_ok($$select public.xp_total()$$, '42501', null, 'sem entrar, ninguém pergunta o XP');
reset role;

select is(
  (select relrowsecurity from pg_class where oid = 'public.eventos_de_xp'::regclass),
  true,
  'os eventos de XP têm o RLS ligado'
);

-- Apagar uma conta leva o backlog e o XP junto, sem o estorno travar no meio.
select lives_ok(
  $$delete from auth.users where id = 'c0c0c0c0-0000-4000-8000-00000000000c'$$,
  'apagar a conta da Carla, com itens concluídos, funciona'
);
select is_empty(
  $$select 1 from public.eventos_de_xp where usuario_id = 'c0c0c0c0-0000-4000-8000-00000000000c'$$,
  'e o XP dela sai junto'
);

select * from finish();
rollback;
