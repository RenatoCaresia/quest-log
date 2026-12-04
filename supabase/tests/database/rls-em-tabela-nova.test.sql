-- Toda tabela nova do schema public nasce com o RLS ligado, para nenhuma nascer aberta
-- a quem tem a chave pública do app (QL-03). Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

create table public.tabela_esquecida (id integer);

select is(
  (select relrowsecurity from pg_class where oid = 'public.tabela_esquecida'::regclass),
  true,
  'uma tabela nova do public nasce com o RLS ligado, mesmo sem ninguém pedir'
);

select * from finish();
rollback;
