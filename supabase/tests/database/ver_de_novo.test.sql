-- "Assisti de novo" (QL-06, docs/features/ql-06-conquistas.feature): rever registra outra sessão da
-- obra, no máximo uma por dia, sem dar de novo o XP dela. No dia certo, descobre a conquista.
-- Tudo aqui é inventado: as obras, as conquistas, as datas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

select has_function('public', 'ver_de_novo', array['text'], 'rever tem uma função que registra a sessão');
select function_privs_are('public', 'ver_de_novo', array['text'], 'authenticated', array['EXECUTE'], 'quem entrou chama');
select function_privs_are('public', 'ver_de_novo', array['text'], 'anon', array[]::text[], 'quem não entrou não chama');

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

create function pg_temp.ana() returns uuid language sql as $$ select 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid $$;

-- Se o banco local tiver um catálogo, ele não entra nos testes.
update segredos.conquistas set ativa = false;

-- A Ana concluiu os dois faróis em maio e começou um livro.
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status) values
  (pg_temp.ana(), 'tmdb-filme-990000001', 'filme', 'Farol de Zinco', 'concluido'),
  (pg_temp.ana(), 'tmdb-filme-990000003', 'filme', 'Farol de Sal', 'concluido'),
  (pg_temp.ana(), 'ol-OL990000004W', 'livro', 'Vidro', 'em_andamento');
update public.sessoes set em = '2026-05-10 15:00Z', dia = '2026-05-10' where usuario_id = pg_temp.ana();

-- As sessões de Farol de Sal, na ordem: o dia e se foi de novo.
create function pg_temp.sessoes() returns text language sql as $$
  select string_agg(to_char(dia, 'DD/MM') || case when de_novo then ' de novo' else '' end, ', ' order by em, id)
    from public.sessoes where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003'
$$;
create function pg_temp.hoje() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- ---------- Uma nova sessão ----------

select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$ select public.ver_de_novo('tmdb-filme-990000003') $$, 'a Ana viu Farol de Sal de novo');
reset role;
select is(pg_temp.sessoes(), '10/05, ' || to_char(pg_temp.hoje(), 'DD/MM') || ' de novo', 'a sessão de hoje entra, e a primeira continua');
select results_eq(
  $$ select em, dia, fuso from public.sessoes where usuario_id = pg_temp.ana() and de_novo $$,
  $$ values (now(), pg_temp.hoje(), 'America/Sao_Paulo') $$, 'com o dia e o fuso de quem viu');

-- ---------- Uma por dia ----------

select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$ select public.ver_de_novo('tmdb-filme-990000003') $$, 'um segundo toque no mesmo dia não é um erro');
reset role;
select is(pg_temp.sessoes(), '10/05, ' || to_char(pg_temp.hoje(), 'DD/MM') || ' de novo', 'mas não cria outra sessão');

-- Um dia escolhido, com o relógio injetado: devolve se a sessão é nova.
create function pg_temp.rever_em(instante timestamptz) returns boolean language plpgsql as $$
begin
  return segredos.registrar_de_novo(pg_temp.ana(), 'tmdb-filme-990000003', instante);
end;
$$;
delete from public.sessoes where usuario_id = pg_temp.ana() and de_novo;
update public.sessoes set em = '2026-08-11 15:00Z', dia = '2026-08-11' where usuario_id = pg_temp.ana();
select is(pg_temp.rever_em('2026-08-12 02:59:59Z'), false, 'no dia da conclusão, até a meia-noite de São Paulo, a sessão já está registrada');
select is(pg_temp.rever_em('2026-08-12 03:00Z'), true, 'no dia seguinte, entra');
select is(pg_temp.rever_em('2026-08-13 02:59:59Z'), false, 'o mesmo dia vai até a meia-noite');
select is(pg_temp.rever_em('2026-08-13 03:00Z'), true, 'e o outro dia entra');
select is(pg_temp.sessoes(), '11/08, 12/08 de novo, 13/08 de novo', 'três dias, três sessões');
-- Em Tóquio, o dia 13 vai até as 15h UTC: viajar no mesmo dia não dá outra sessão.
insert into public.contas (usuario_id, fuso) values (pg_temp.ana(), 'Asia/Tokyo');
select is(pg_temp.rever_em('2026-08-13 14:59:59Z'), false, 'viajar não dá outra sessão no mesmo dia');
delete from public.contas where usuario_id = pg_temp.ana();
delete from public.sessoes where usuario_id = pg_temp.ana() and de_novo;
select throws_ok(
  $$ insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso)
     values (pg_temp.ana(), 'tmdb-filme-990000003', true, '2026-08-11 16:00Z', '2026-08-11', 'America/Sao_Paulo') $$,
  '23505', null, 'duas abas ao mesmo tempo também não: quem garante é a tabela');

-- ---------- Rever na data certa ----------

-- As conquistas de teste: um filme em 12 de agosto e os dois faróis.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes) values
  ('teste-luz', 9001, 'teste', 'Luz Acesa', 'Era pra ser só mais uma noite de agosto.', 'incomum', 500, 'data', 0, 'filme', 12, 8),
  ('teste-farois', 9002, 'teste', 'Dois Faróis', 'Um pisca. O outro responde.', 'incomum', 1000, 'combinacao', 2, null, null, null);
insert into segredos.obras (conquista_id, parte, id_na_fonte)
  select id, parte, item from segredos.conquistas, (values (1, 'tmdb-filme-990000001'), (2, 'tmdb-filme-990000003')) as farois (parte, item)
   where codigo = 'teste-farois';
update segredos.conquistas set ativa = true where codigo = 'teste-luz';
create function pg_temp.da_ana() returns text[] language sql as $$
  select coalesce(array_agg(nome order by nome), '{}') from public.descobertas where usuario_id = pg_temp.ana()
$$;
create temporary table xp_de_antes as select motivo, sum(xp) as xp from public.eventos_de_xp where usuario_id = pg_temp.ana() group by motivo;

select pg_temp.rever_em('2026-08-13 03:00Z');
select is(pg_temp.da_ana(), '{}', 'rever no dia 13 não descobre nada');
select pg_temp.rever_em('2026-08-13 02:59:59Z');
select is(pg_temp.da_ana(), array['Luz Acesa'], 'rever no dia 12 descobre');
select results_eq(
  $$ select obras, descoberta_em from public.descobertas where usuario_id = pg_temp.ana() $$,
  $$ values ('[{"id": "tmdb-filme-990000003", "midia": "filme", "titulo": "Farol de Sal"}]'::jsonb, timestamptz '2026-08-13 02:59:59Z') $$,
  'com a obra que a explica e a hora em que a pessoa viu');
select results_eq(
  $$ select motivo, sum(xp) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo <> 'descoberta' group by motivo order by motivo $$,
  $$ select motivo, xp from xp_de_antes order by motivo $$, 'e o filme não dá de novo o XP dele');
select is((select sum(xp) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo = 'descoberta'), 500::bigint, 'só o da conquista');
select pg_temp.rever_em('2027-08-12 15:00Z');
select is((select count(*) from public.descobertas where usuario_id = pg_temp.ana()), 1::bigint, 'no ano seguinte, ela não se repete');

-- Uma sessão que já estava registrada não confere nada outra vez.
delete from public.descobertas where usuario_id = pg_temp.ana();
delete from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo = 'descoberta';
select pg_temp.rever_em('2027-08-12 20:00Z');
select is(pg_temp.da_ana(), '{}', 'o segundo toque do dia não descobre');

-- Os dois faróis já estavam concluídos quando a conquista foi ligada: rever um deles confere a dele.
update segredos.conquistas set ativa = (codigo = 'teste-farois') where codigo in ('teste-luz', 'teste-farois');
select pg_temp.rever_em('2027-08-13 15:00Z');
select is(pg_temp.da_ana(), array['Dois Faróis'], 'rever confere as combinações da obra, como concluir');
select is((select count(*) from public.sessoes where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003' and de_novo), 4::bigint, 'cada dia é uma sessão');
delete from public.descobertas where usuario_id = pg_temp.ana();
delete from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo = 'descoberta';
delete from public.sessoes where usuario_id = pg_temp.ana() and de_novo;
update public.sessoes set em = '2026-05-10 15:00Z', dia = '2026-05-10' where usuario_id = pg_temp.ana();
update segredos.conquistas set ativa = false;

-- ---------- O que não é rever ----------

select pg_temp.entrar_como('ana@teste.quest');
select is(public.ver_de_novo('ol-OL990000004W'), null, 'um livro ainda em andamento não foi relido');
select is(public.ver_de_novo('tmdb-filme-990000099'), null, 'nem uma obra fora do backlog');
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
select is(public.ver_de_novo('tmdb-filme-990000001'), null, 'o Bruno não revê pela conta da Ana');
reset role;
select is((select count(*) from public.sessoes where de_novo and usuario_id in (pg_temp.ana(), 'b0b0b0b0-0000-4000-8000-00000000000b')), 0::bigint, 'e nada disso vira sessão');

-- ---------- O resultado da ação ----------

select function_privs_are('public', 'desfazer_ver_de_novo', array['text', 'date'], 'authenticated', array['EXECUTE'], 'quem entrou desfaz');
select function_privs_are('public', 'desfazer_ver_de_novo', array['text', 'date'], 'anon', array[]::text[], 'quem não entrou não desfaz');

select pg_temp.entrar_como('ana@teste.quest');
select is(
  public.ver_de_novo('tmdb-filme-990000003'),
  jsonb_build_object('nova', true, 'dia', pg_temp.hoje(), 'antes', 1000, 'depois', 1000, 'eventos', '[]'::jsonb, 'descobertas', '[]'::jsonb, 'itens', '[]'::jsonb),
  'num dia comum, a sessão entra sem XP');
select is(
  public.ver_de_novo('tmdb-filme-990000003'),
  jsonb_build_object('nova', false, 'dia', pg_temp.hoje(), 'antes', 1000, 'depois', 1000, 'eventos', '[]'::jsonb, 'descobertas', '[]'::jsonb, 'itens', '[]'::jsonb),
  'o segundo toque diz que a de hoje já estava lá');
reset role;

-- Rever não mexe no item, e as quests e as metas, que olham a primeira conclusão, não avançam.
select pg_temp.entrar_como('ana@teste.quest');
select public.desfazer_ver_de_novo('tmdb-filme-990000003', pg_temp.hoje());
select public.criar_side_quest('filme', 1, 7);
select public.criar_meta_anual('filme', 5, extract(year from pg_temp.hoje())::integer);
reset role;
create temporary table o_item as select to_jsonb(item) as antes from public.itens_do_backlog item where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003';
select pg_temp.entrar_como('ana@teste.quest');
select is(public.ver_de_novo('tmdb-filme-990000003') -> 'eventos', '[]', 'rever um filme não completa a quest de um filme');
reset role;
select is((select count(*) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo in ('quest', 'meta')), 0::bigint, 'nem dá o XP dela, nem o da meta');
select is(
  (select to_jsonb(item) from public.itens_do_backlog item where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003'),
  (select antes from o_item), 'e a data da conclusão e o resto do item continuam iguais');

-- ---------- Desfazer ----------

select pg_temp.entrar_como('bruno@teste.quest');
select is(public.desfazer_ver_de_novo('tmdb-filme-990000003', pg_temp.hoje()), false, 'o Bruno não desfaz a sessão da Ana');
reset role;
select pg_temp.entrar_como('ana@teste.quest');
select is(public.desfazer_ver_de_novo('tmdb-filme-990000003', '2026-05-10'), false, 'a primeira sessão não se desfaz por aqui');
select is(public.desfazer_ver_de_novo('tmdb-filme-990000003', pg_temp.hoje()), true, 'a Ana desfaz a de hoje');
select is(public.desfazer_ver_de_novo('tmdb-filme-990000003', pg_temp.hoje()), false, 'uma vez só');
reset role;
select is(pg_temp.sessoes(), '10/05', 'e só a primeira continua');

-- A descoberta, com o XP dela, e o Desfazer depois.
update segredos.conquistas set ativa = true, dia = extract(day from pg_temp.hoje()), mes = extract(month from pg_temp.hoje()) where codigo = 'teste-luz';
create temporary table resultado (valor jsonb);
grant all on resultado to authenticated;
select pg_temp.entrar_como('ana@teste.quest');
insert into resultado select public.ver_de_novo('tmdb-filme-990000003');
select is((select valor - 'eventos' - 'descobertas' - 'itens' from resultado),
  jsonb_build_object('nova', true, 'dia', pg_temp.hoje(), 'antes', 1000, 'depois', 1500), 'no dia certo, o XP sobe só o da conquista');
select is((select jsonb_path_query_array(valor, '$.eventos[*].motivo') from resultado), '["descoberta"]', 'sem a parcela do filme');
select is((select valor #>> '{descobertas,0,nome}' from resultado), 'Luz Acesa', 'e a conquista vem com o que a telinha mostra');
select is(public.ver_de_novo('tmdb-filme-990000003') -> 'descobertas', '[]', 'o segundo toque não a conta de novo');
select public.desfazer_ver_de_novo('tmdb-filme-990000003', pg_temp.hoje());
reset role;
select is(pg_temp.da_ana(), array['Luz Acesa'], 'desfazer a sessão não desfaz a descoberta');
select is((select sum(xp) from public.eventos_de_xp where usuario_id = pg_temp.ana()), 1500::bigint, 'nem o XP dela');

-- ---------- Ninguém grava sessão por fora ----------

select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$ insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso)
     values (pg_temp.ana(), 'tmdb-filme-990000003', true, '2026-08-12 15:00Z', '2026-08-12', 'America/Sao_Paulo') $$,
  '42501', null, 'ninguém escolhe o dia da sessão');
select throws_ok($$ select count(*) from public.sessoes $$, '42501', null, 'nem lê as sessões direto da tabela');
reset role;

select * from finish();
rollback;
