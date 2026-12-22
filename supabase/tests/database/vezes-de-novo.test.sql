-- O "Assisti de novo" no histórico do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 8): uma função só
-- de leitura, porque a tabela das sessões não é exposta. O que foi desfeito não aparece.
-- Tudo aqui é inventado: as obras, as datas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

select has_function('public', 'vezes_de_novo', array[]::text[], 'o histórico lê o que a pessoa viu de novo');
select function_privs_are('public', 'vezes_de_novo', array[]::text[], 'authenticated', array['EXECUTE'], 'quem entrou chama');
select function_privs_are('public', 'vezes_de_novo', array[]::text[], 'anon', array[]::text[], 'quem não entrou não chama');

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
create function pg_temp.bruno() returns uuid language sql as $$ select 'b0b0b0b0-0000-4000-8000-00000000000b'::uuid $$;

-- Se o banco local tiver um catálogo, ele não entra nos testes.
update segredos.conquistas set ativa = false;

-- As duas contas concluíram Farol de Sal em maio. A Ana também concluiu Farol de Zinco.
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, adicionado_em) values
  (pg_temp.ana(), 'tmdb-filme-990000001', 'filme', 'Farol de Zinco', 'concluido', '2026-05-01 15:00Z'),
  (pg_temp.ana(), 'tmdb-filme-990000003', 'filme', 'Farol de Sal', 'concluido', '2026-05-01 15:00Z'),
  (pg_temp.bruno(), 'tmdb-filme-990000003', 'filme', 'Farol de Sal', 'concluido', '2026-05-01 15:00Z');
update public.sessoes set em = '2026-05-10 15:00Z', dia = '2026-05-10' where usuario_id in (pg_temp.ana(), pg_temp.bruno());

select pg_temp.entrar_como('ana@teste.quest');
select is_empty($$ select * from public.vezes_de_novo() $$, 'a primeira vez não é "de novo"');
reset role;

-- 23h30 de 12 de agosto em São Paulo já é dia 13 em UTC: vale o dia que o banco anotou para a pessoa.
insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso) values
  (pg_temp.ana(), 'tmdb-filme-990000003', true, '2026-08-13 02:30Z', '2026-08-12', 'America/Sao_Paulo'),
  (pg_temp.ana(), 'tmdb-filme-990000003', true, '2026-09-01 15:00Z', '2026-09-01', 'America/Sao_Paulo'),
  (pg_temp.ana(), 'tmdb-filme-990000001', true, '2026-08-20 15:00Z', '2026-08-20', 'America/Sao_Paulo'),
  (pg_temp.bruno(), 'tmdb-filme-990000003', true, '2026-10-01 15:00Z', '2026-10-01', 'America/Sao_Paulo');

create function pg_temp.vezes() returns text[] language sql as $$
  select coalesce(array_agg(id_na_fonte || ' ' || dia order by em), '{}') from public.vezes_de_novo()
$$;
grant execute on all functions in schema pg_temp to authenticated;

select pg_temp.entrar_como('ana@teste.quest');
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-08-12', 'tmdb-filme-990000001 2026-08-20', 'tmdb-filme-990000003 2026-09-01'],
  'a Ana lê cada vez dela, com a obra e o dia dela, e nada do Bruno');
select results_eq($$ select em from public.vezes_de_novo() where dia = '2026-08-12' $$, $$ values (timestamptz '2026-08-13 02:30Z') $$, 'com a hora');
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-10-01'], 'o Bruno lê só a dele');
reset role;

-- ---------- O que foi desfeito ----------

select pg_temp.entrar_como('ana@teste.quest');
select public.desfazer_ver_de_novo('tmdb-filme-990000003', '2026-09-01');
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-08-12', 'tmdb-filme-990000001 2026-08-20'], 'a vez desfeita sai');

update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-990000003';
select is(pg_temp.vezes(), array['tmdb-filme-990000001 2026-08-20'], 'sem a conclusão, as vezes da obra saem');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-990000003';
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-08-12', 'tmdb-filme-990000001 2026-08-20'], 'e voltam com ela');

delete from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-990000001';
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-08-12'], 'a obra que saiu do backlog leva as vezes dela');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-990000001', 'filme', 'Farol de Zinco');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-990000001';
select is(pg_temp.vezes(), array['tmdb-filme-990000003 2026-08-12'], 'e, adicionada outra vez, começa sem elas, como na ficha');
reset role;

select set_config('request.jwt.claims', '', true);
select set_config('role', 'anon', true);
select throws_ok($$ select * from public.vezes_de_novo() $$, '42501', null, 'sem entrar, ninguém lê');
reset role;

select * from finish();
rollback;
