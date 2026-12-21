-- O nome e o avatar da conta (QL-12, docs/features/ql-12-minha-conta.feature, segunda fatia), com duas
-- contas, para provar que ninguém vê nem muda os da outra.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

select has_column('public', 'contas', 'nome', 'a conta guarda o nome');
select has_column('public', 'contas', 'avatar', 'a conta guarda o avatar');

select pg_temp.entrar_como('ana@teste.quest');

-- Quem ainda não gravou o fuso também pode pôr o nome: o fuso começa no de São Paulo.
select lives_ok($$insert into public.contas (nome) values ('Ana')$$, 'a Ana põe o nome antes de o app gravar o fuso');
select results_eq($$select nome, avatar, fuso from public.contas$$, $$values ('Ana', null::text, 'America/Sao_Paulo')$$, 'com o fuso padrão, e sem avatar');

-- O tamanho do nome: 1 a 40, e sem espaço nas pontas.
select lives_ok($$update public.contas set nome = 'A'$$, '1 caractere cabe');
select lives_ok(format($$update public.contas set nome = %L$$, repeat('a', 39)), '39 cabem');
select lives_ok(format($$update public.contas set nome = %L$$, repeat('a', 40)), '40 cabem');
select lives_ok(format($$update public.contas set nome = %L$$, repeat('🎬', 40)), '40 emojis cabem');
select throws_ok(format($$update public.contas set nome = %L$$, repeat('a', 41)), '23514', null, '41 não cabem');
select throws_ok($$update public.contas set nome = ''$$, '23514', null, 'o nome vazio não entra: sem nome é null');
select throws_ok($$update public.contas set nome = ' Ana'$$, '23514', null, 'nem com espaço antes');
select throws_ok($$update public.contas set nome = 'Ana '$$, '23514', null, 'nem depois');
select lives_ok($$update public.contas set nome = null$$, 'dá para ficar sem nome');

-- O avatar é um dos desenhos do app.
select lives_ok(format($$update public.contas set avatar = %L$$, desenho), 'o desenho ' || desenho || ' existe')
  from unnest(array['claquete', 'televisao', 'controle', 'livro', 'coracao', 'estrela']) desenho;
select throws_ok($$update public.contas set avatar = 'https://site.com/foto.png'$$, '23514', null, 'uma foto não entra');
select lives_ok($$update public.contas set avatar = null$$, 'dá para voltar para a inicial');

-- O arquivo dos dados leva os dois.
update public.contas set nome = 'Ana', avatar = 'estrela';
select ok(public.meus_dados() -> 'conta' @> '{"fuso": "America/Sao_Paulo", "nome": "Ana", "avatar": "estrela"}'::jsonb, 'o arquivo leva o nome e o avatar');

-- O Bruno não vê nem muda os da Ana.
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
update public.contas set nome = 'Invadida', avatar = 'livro';
select is_empty($$select nome from public.contas$$, 'o Bruno não vê o nome da Ana');
reset role;
select results_eq($$select nome, avatar from public.contas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'$$, $$values ('Ana', 'estrela')$$, 'nem muda');

select * from finish();
rollback;
