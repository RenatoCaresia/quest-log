-- Adicionar já com um status (QL-03, docs/features/ql-03-adicionar.feature, "a seta ao lado deixa
-- escolher outro status"): entrar e mudar de status é uma gravação só, com as mesmas regras de mudar
-- pela ficha. Com duas contas, e tudo inventado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

select has_function('public', 'adicionar_item', array['jsonb', 'jsonb'], 'adicionar com um status tem uma função');
select function_privs_are('public', 'adicionar_item', array['jsonb', 'jsonb'], 'authenticated', array['EXECUTE'], 'quem entrou chama');
select function_privs_are('public', 'adicionar_item', array['jsonb', 'jsonb'], 'anon', array[]::text[], 'quem não entrou não chama');

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.capa(id text, midia text) returns jsonb language sql as $$
  select jsonb_build_object('id_na_fonte', id, 'midia', midia, 'titulo', 'Farol ' || id)
$$;
update segredos.conquistas set ativa = false;

select pg_temp.entrar_como('ana@teste.quest');

-- ---------- O status e o XP ----------

select is(
  public.adicionar_item(pg_temp.capa('igdb-990000001', 'jogo'), '{"status": "em_andamento"}'),
  '{"antes": 0, "depois": 0, "eventos": [], "descobertas": []}', 'jogando não dá XP');
select is(
  public.adicionar_item(pg_temp.capa('igdb-990000002', 'jogo'), '{"status": "concluido"}'),
  '{"antes": 0, "depois": 2000, "eventos": [{"motivo": "conclusao", "xp": 2000, "origem": "igdb-990000002"}], "descobertas": []}',
  'concluído dá os 2.000 XP do jogo');
select is(
  public.adicionar_item(pg_temp.capa('igdb-990000003', 'jogo'), '{"status": "abandonado"}') -> 'depois', '2000', 'abandonado não dá XP');
select results_eq(
  $$select id_na_fonte, status from public.itens_do_backlog order by id_na_fonte$$,
  $$values ('igdb-990000001', 'em_andamento'), ('igdb-990000002', 'concluido'), ('igdb-990000003', 'abandonado')$$,
  'cada um entra com o status escolhido');
select is((select count(*) from public.itens_do_backlog where status_desde = now() and adicionado_em = now()), 3::bigint, 'com a data de agora');

-- ---------- O progresso que vem da fonte ----------

select lives_ok(
  $$select public.adicionar_item(pg_temp.capa('ol-OL990000004W', 'livro'), '{"status": "em_andamento", "total_de_paginas": 300}')$$,
  'um livro já sendo lido leva o total de páginas da fonte');
select is((select total_de_paginas from public.itens_do_backlog where midia = 'livro'), 300::smallint, 'e ele fica guardado');

-- ---------- O que as regras recusam ----------

select throws_ok(
  $$select public.adicionar_item(pg_temp.capa('igdb-990000005', 'jogo'), '{"status": "pausado"}')$$, '23514', null,
  'pausado não: só dá para pausar o que está em andamento');
select is_empty($$select 1 from public.itens_do_backlog where id_na_fonte = 'igdb-990000005'$$, 'e o título não fica como Quero: ou entra certo, ou não entra');
select throws_ok(
  $$select public.adicionar_item(pg_temp.capa('igdb-990000001', 'jogo'), '{"status": "concluido"}')$$, '23505', null,
  'o que já está no backlog não entra de novo');
select is((select status from public.itens_do_backlog where id_na_fonte = 'igdb-990000001'), 'em_andamento', 'nem muda de status por aqui');
select throws_ok(
  $$select public.adicionar_item(pg_temp.capa('igdb-990000006', 'jogo') || '{"usuario_id": "b0b0b0b0-0000-4000-8000-00000000000b"}', '{"status": "concluido"}')$$,
  '42501', null, 'ninguém adiciona no backlog de outra pessoa');
select throws_ok(
  $$select public.adicionar_item(pg_temp.capa('igdb-990000006', 'jogo'), '{"status": "concluido", "status_desde": "2020-01-01"}')$$,
  '42501', null, 'nem escolhe a data por fora');

-- ---------- A quest, e o Desfazer ----------

select lives_ok($$select public.criar_side_quest('filme', 2, 30)$$, 'uma quest de dois filmes');
select is(public.adicionar_item(pg_temp.capa('tmdb-filme-990000001', 'filme'), '{"status": "concluido"}') ->> 'depois', '2500', 'o primeiro filme dá só o XP dele');
select ok(
  public.adicionar_item(pg_temp.capa('tmdb-filme-990000002', 'filme'), '{"status": "concluido"}') -> 'eventos' @> '[{"motivo": "quest"}]',
  'o segundo completa a quest, como se tivesse sido concluído na ficha');
select lives_ok($$delete from public.itens_do_backlog where id_na_fonte = 'igdb-990000002'$$, 'o Desfazer tira o jogo concluído');
select is((select sum(xp) from public.eventos_de_xp where id_na_fonte = 'igdb-990000002'), 0::numeric, 'e os 2.000 XP saem junto');

select pg_temp.entrar_como('ana@teste.quest');
reset role;
select is_empty($$select 1 from public.itens_do_backlog where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$, 'nada entrou no backlog do Bruno');

select * from finish();
rollback;
