-- As imagens próprias do cartão (QL-13, docs/features/ql-13-perfil.feature, fatia 3): o avatar e o fundo de uma
-- foto da pessoa, guardados num balde privado, com uma pasta por conta. Duas contas, para provar que ninguém
-- abre, troca nem apaga a imagem da outra. Tudo aqui é inventado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Um caminho de imagem: a pasta da conta, o lugar e um nome que não se repete.
create function pg_temp.caminho(dono text, lugar text, numero int) returns text language sql as $$
  select (case dono when 'ana' then 'a0a0a0a0-0000-4000-8000-00000000000a' else 'b0b0b0b0-0000-4000-8000-00000000000b' end)
    || '/' || lugar || '-' || lpad(numero::text, 8, '0') || '-0000-4000-8000-000000000000.jpg'
$$;

create function pg_temp.imagem(dono text, lugar text, numero int, x numeric default 50, y numeric default 50, zoom numeric default 1) returns jsonb language sql as $$
  select jsonb_build_object('caminho', pg_temp.caminho(dono, lugar, numero), 'x', x, 'y', y, 'zoom', zoom)
$$;

-- ---------- O balde ----------

select is((select public from storage.buckets where id = 'imagens-do-perfil'), false, 'o balde das imagens é privado');
select is((select file_size_limit from storage.buckets where id = 'imagens-do-perfil'), 2097152::bigint, 'e guarda cópias de até 2 MB');
select is((select allowed_mime_types from storage.buckets where id = 'imagens-do-perfil'), array['image/jpeg'], 'só em JPG, o formato da cópia');

-- ---------- A Ana envia, e só ela abre ----------

select pg_temp.entrar_como('ana@teste.quest');

select lives_ok(format($$insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', %L, auth.uid()::text)$$, pg_temp.caminho('ana', 'avatar', 1)),
  'a Ana envia uma imagem para a pasta dela');
select lives_ok(format($$insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', %L, auth.uid()::text)$$, pg_temp.caminho('ana', 'fundo', 1)),
  'e outra para o fundo');
select throws_ok(format($$insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', %L, auth.uid()::text)$$, pg_temp.caminho('bruno', 'avatar', 9)),
  '42501', null, 'mas não para a pasta do Bruno');
select throws_ok(format($$insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', %L, auth.uid()::text)$$, nome),
  '42501', null, format('nem com o nome "%s"', nome))
  from unnest(array[
    'a0a0a0a0-0000-4000-8000-00000000000a/gato.jpg',
    'a0a0a0a0-0000-4000-8000-00000000000a/avatar-00000001-0000-4000-8000-000000000000.png',
    'a0a0a0a0-0000-4000-8000-00000000000a/outra/avatar-00000001-0000-4000-8000-000000000000.jpg',
    'avatar-00000001-0000-4000-8000-000000000000.jpg'
  ]) nome;
select is((select count(*) from storage.objects where bucket_id = 'imagens-do-perfil'), 2::bigint, 'a Ana vê as duas imagens dela');

reset role;
select pg_temp.entrar_como('bruno@teste.quest');
select lives_ok(format($$insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', %L, auth.uid()::text)$$, pg_temp.caminho('bruno', 'avatar', 2)),
  'o Bruno envia a dele');
select is((select count(*) from storage.objects where bucket_id = 'imagens-do-perfil'), 1::bigint, 'e vê só a dele, sem as da Ana');
select is((select count(*) from storage.objects where name like 'a0a0a0a0%'), 0::bigint, 'nem procurando pela pasta da Ana');

-- A API do Storage apaga com esta configuração ligada; aqui ela vale só para a transação do teste.
set local storage.allow_delete_query = 'true';
delete from storage.objects where name = pg_temp.caminho('ana', 'avatar', 1);
update storage.objects set name = pg_temp.caminho('bruno', 'avatar', 3) where name = pg_temp.caminho('ana', 'fundo', 1);
reset role;
select is((select count(*) from storage.objects where name like 'a0a0a0a0%'), 2::bigint, 'o Bruno não apaga nem troca as imagens da Ana');

select pg_temp.entrar_como('ana@teste.quest');
insert into storage.objects (bucket_id, name, owner_id) values ('imagens-do-perfil', pg_temp.caminho('ana', 'avatar', 7), auth.uid()::text);
delete from storage.objects where name = pg_temp.caminho('ana', 'avatar', 7);
reset role;
select is((select count(*) from storage.objects where name = pg_temp.caminho('ana', 'avatar', 7)), 0::bigint, 'a Ana apaga a própria imagem');

set local role anon;
select is((select count(*) from storage.objects where bucket_id = 'imagens-do-perfil'), 0::bigint, 'quem não entrou não vê imagem nenhuma');
reset role;

-- ---------- A imagem no cartão ----------

select has_column('public', 'contas', 'imagem_do_avatar', 'a conta guarda a imagem do avatar');
select has_column('public', 'contas', 'imagem_do_fundo', 'e a do fundo');

select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(format($$insert into public.contas (avatar, imagem_do_avatar, fundo, imagem_do_fundo) values ('imagem', %L, 'imagem', %L)$$,
  pg_temp.imagem('ana', 'avatar', 1, 40, 30, 1.5), pg_temp.imagem('ana', 'fundo', 1)), 'a Ana usa as duas imagens no cartão');
select results_eq($$select avatar, imagem_do_avatar ->> 'zoom', fundo from public.contas$$, $$values ('imagem', '1.5', 'imagem')$$, 'com o enquadramento');

-- O enquadramento: o centro de 0 a 100 e o zoom de 1 a 3.
select lives_ok(format($$update public.contas set imagem_do_avatar = %L$$, pg_temp.imagem('ana', 'avatar', 1, x, y, zoom)), format('x %s, y %s e zoom %s cabem', x, y, zoom))
  from (values (0, 100, 1), (100, 0, 3)) limites(x, y, zoom);
select throws_ok(format($$update public.contas set imagem_do_avatar = %L$$, pg_temp.imagem('ana', 'avatar', 1, x, y, zoom)), '23514', null, format('x %s, y %s e zoom %s não cabem', x, y, zoom))
  from (values (-0.1, 50, 1), (100.1, 50, 1), (50, -0.1, 1), (50, 100.1, 1), (50, 50, 0.99), (50, 50, 3.01)) fora(x, y, zoom);

-- O caminho é de uma imagem da Ana, para o lugar certo.
select throws_ok(format($$update public.contas set imagem_do_avatar = %L$$, imagem), '23514', null, motivo)
  from (values
    (pg_temp.imagem('bruno', 'avatar', 2), 'uma imagem do Bruno não entra'),
    (pg_temp.imagem('ana', 'fundo', 1), 'nem a do fundo no lugar do avatar'),
    ('{"caminho": "a0a0a0a0-0000-4000-8000-00000000000a/gato.jpg", "x": 50, "y": 50, "zoom": 1}'::jsonb, 'nem um nome qualquer'),
    (pg_temp.imagem('ana', 'avatar', 1) - 'zoom', 'nem sem o zoom'),
    (pg_temp.imagem('ana', 'avatar', 1) || '{"url": "https://site.com/x.jpg"}', 'nem com um campo a mais'),
    (pg_temp.imagem('ana', 'avatar', 1) || '{"x": "50"}', 'nem com o x em texto'),
    ('"a0a0a0a0-0000-4000-8000-00000000000a/avatar-00000001-0000-4000-8000-000000000000.jpg"'::jsonb, 'nem só o caminho')
  ) recusadas(imagem, motivo);

-- "Imagem" pede a imagem guardada.
select throws_ok($$update public.contas set imagem_do_avatar = null$$, '23514', null, 'o avatar "imagem" não fica sem a imagem');
select throws_ok($$update public.contas set imagem_do_fundo = null$$, '23514', null, 'nem o fundo');
select throws_ok($$update public.contas set avatar = 'foto'$$, '23514', null, 'um avatar que não existe continua de fora');

-- Voltar para um desenho mantém a imagem guardada; apagar volta para a inicial e para a fita.
select lives_ok($$update public.contas set avatar = 'claquete'$$, 'a Ana volta para a claquete');
select isnt((select imagem_do_avatar from public.contas), null, 'e a imagem continua guardada');
select lives_ok($$update public.contas set avatar = null, imagem_do_avatar = null, fundo = 'fita', imagem_do_fundo = null$$, 'a Ana apaga as duas imagens');

-- O arquivo dos dados leva as imagens.
update public.contas set avatar = 'imagem', imagem_do_avatar = pg_temp.imagem('ana', 'avatar', 1, 40, 30, 1.5);
select is(public.meus_dados() -> 'conta' -> 'imagem_do_avatar', pg_temp.imagem('ana', 'avatar', 1, 40, 30, 1.5), 'o arquivo leva a imagem do avatar');
select is(public.meus_dados() -> 'conta' -> 'imagem_do_fundo', 'null'::jsonb, 'e o fundo sem imagem');

-- O Bruno não grava a imagem da Ana no cartão dele, nem vê o cartão dela.
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
select throws_ok(format($$insert into public.contas (avatar, imagem_do_avatar) values ('imagem', %L)$$, pg_temp.imagem('ana', 'avatar', 1)),
  '23514', null, 'o Bruno não usa a imagem da Ana');
select is((select count(*) from public.contas where imagem_do_avatar is not null), 0::bigint, 'nem vê o cartão dela');

select * from finish();
rollback;
