-- O backlog de cada pessoa (QL-03, docs/features/ql-03-adicionar.feature).
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

-- A Ana e o Bruno, duas contas do Quest Log.
insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

-- Entra como uma das contas, como o Supabase faz a cada pedido do app: o papel
-- "authenticated" e o "sub" do token, que o auth.uid() lê.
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

select has_table('public', 'itens_do_backlog', 'o backlog de cada pessoa tem uma tabela');

select * from finish();
rollback;
