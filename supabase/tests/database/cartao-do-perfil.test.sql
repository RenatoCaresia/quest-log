-- O cartão de identidade do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 1): o nome de usuário,
-- a biografia, o fundo e a moldura, com duas contas, para provar que ninguém vê nem muda os da outra.
-- Tudo aqui é inventado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(43);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

select has_column('public', 'contas', 'usuario', 'a conta guarda o nome de usuário');
select has_column('public', 'contas', 'biografia', 'a conta guarda a biografia');
select has_column('public', 'contas', 'fundo', 'a conta guarda o fundo');
select has_column('public', 'contas', 'moldura', 'a conta guarda a moldura');

select pg_temp.entrar_como('ana@teste.quest');

-- Quem ainda não gravou o fuso também monta o cartão, e tudo entra de uma vez.
select lives_ok($$insert into public.contas (nome, usuario, biografia, fundo, moldura) values ('Ana', 'analima', 'Leio antes do filme.', 'telhados', 'quatro-cores')$$, 'a Ana preenche o cartão');
select results_eq($$select usuario, biografia, fundo, moldura from public.contas$$, $$values ('analima', 'Leio antes do filme.', 'telhados', 'quatro-cores')$$, 'e ele fica guardado');

-- O formato do nome de usuário: de 3 a 20 letras minúsculas, números ou _.
select throws_ok($$update public.contas set usuario = 'an'$$, '23514', null, '2 caracteres não cabem');
select lives_ok($$update public.contas set usuario = 'ana'$$, '3 cabem');
select lives_ok($$update public.contas set usuario = 'anap'$$, '4 cabem');
select lives_ok($$update public.contas set usuario = 'ana_lima_2024_filme'$$, '19 cabem');
select lives_ok($$update public.contas set usuario = 'ana_lima_2024_filmes'$$, '20 cabem');
select throws_ok($$update public.contas set usuario = 'ana_lima_2024_filmes1'$$, '23514', null, '21 não cabem');
select throws_ok(format($$update public.contas set usuario = %L$$, usuario), '23514', null, format('"%s" não entra', replace(usuario, E'\n', '⏎')))
  from unnest(array['', 'AnaLima', 'ana lima', 'ana.lima', 'joão', E'ana\nlima', E'analima\n']) usuario;
select throws_ok(format($$update public.contas set usuario = %L$$, usuario), '23514', null, usuario || ' é do app')
  from unnest(array['astralyze', 'questlog', 'quest_log', 'admin', 'suporte', 'ajuda', 'perfil', 'conta', 'moderacao']) usuario;

-- O tamanho da biografia: de 1 a 120, sem espaço nas pontas e numa linha corrida.
select lives_ok($$update public.contas set biografia = 'a'$$, '1 caractere cabe');
select lives_ok(format($$update public.contas set biografia = %L$$, repeat('a', 119)), '119 cabem');
select lives_ok(format($$update public.contas set biografia = %L$$, repeat('🎬', 120)), '120 emojis cabem');
select throws_ok(format($$update public.contas set biografia = %L$$, repeat('a', 121)), '23514', null, '121 não cabem');
select throws_ok(format($$update public.contas set biografia = %L$$, biografia), '23514', null, format('"%s" não entra', replace(biografia, E'\n', '⏎')))
  from unnest(array['', ' Leio.', E'Leio.\nJogo.']) biografia;

-- Só os itens que existem.
select throws_ok($$update public.contas set fundo = 'https://site.com/foto.png'$$, '23514', null, 'um fundo que não existe não entra');
select throws_ok($$update public.contas set moldura = 'prata'$$, '23514', null, 'nem uma moldura');
select lives_ok($$update public.contas set usuario = null, biografia = null, fundo = null, moldura = null$$, 'dá para voltar ao cartão do começo');

-- O arquivo dos dados leva o cartão.
update public.contas set usuario = 'analima', biografia = 'Leio antes do filme.', fundo = 'fita', moldura = 'simples';
select is(public.meus_dados() -> 'conta',
  '{"fuso": "America/Sao_Paulo", "nome": "Ana", "avatar": null, "usuario": "analima", "biografia": "Leio antes do filme.", "fundo": "fita", "moldura": "simples", "titulo": null, "imagem_do_avatar": null, "imagem_do_fundo": null, "fotos": "amigos"}'::jsonb,
  'o arquivo leva o cartão');

-- O nome de usuário é de uma pessoa só, mesmo sem ela ver a conta da outra.
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
insert into public.contas (nome) values ('Bruno');
select throws_ok($$update public.contas set usuario = 'analima'$$, '23505', null, 'o Bruno não fica com o nome da Ana');
select is_empty($$select usuario from public.contas where nome = 'Ana'$$, 'nem vê o cartão dela');
update public.contas set biografia = 'Invadida';
reset role;
select is((select biografia from public.contas where usuario_id = (select id from auth.users where email = 'ana@teste.quest')), 'Leio antes do filme.', 'nem muda');

-- Quando a Ana troca, o antigo fica livre na hora.
update public.contas set usuario = 'ana_filmes' where usuario_id = (select id from auth.users where email = 'ana@teste.quest');
select lives_ok($$update public.contas set usuario = 'analima' where usuario_id = (select id from auth.users where email = 'bruno@teste.quest')$$, 'o nome que a Ana deixou fica livre');

select * from finish();
rollback;
