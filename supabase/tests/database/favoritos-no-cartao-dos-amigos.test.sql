-- Os seis favoritos no cartão que os amigos veem (docs/features/ql-13-perfil.feature, 23/12/2026).
-- Bruno escolheu os favoritos, Ana é amiga dele, e Caio só mandou um pedido para Ana.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email) values
  ('5d0f1c1e-0000-4000-8000-0000000000a1', 'teste-ql-vitrine-1@example.invalid'),
  ('5d0f1c1e-0000-4000-8000-0000000000b2', 'teste-ql-vitrine-2@example.invalid'),
  ('5d0f1c1e-0000-4000-8000-0000000000c3', 'teste-ql-vitrine-3@example.invalid');
insert into public.contas (usuario_id, nome, usuario, biografia) values
  ('5d0f1c1e-0000-4000-8000-0000000000a1', 'Ana', 'ana_ql_vitrine', null),
  ('5d0f1c1e-0000-4000-8000-0000000000b2', 'Bruno', 'bruno_ql_vitrine', 'Fã de Duna'),
  ('5d0f1c1e-0000-4000-8000-0000000000c3', 'Caio', 'caio_ql_vitrine', null);

-- Tudo entrou antes da amizade, então não há nenhuma atividade compartilhada. O Hobbit só tem o coração.
insert into public.itens_do_backlog (id, usuario_id, id_na_fonte, midia, titulo, status, favorito, nota) values
  ('5d0f1c1e-0000-4000-8000-000000000001', '5d0f1c1e-0000-4000-8000-0000000000b2', 'tmdb-filme-990000001', 'filme', 'Matrix', 'concluido', false, 10),
  ('5d0f1c1e-0000-4000-8000-000000000002', '5d0f1c1e-0000-4000-8000-0000000000b2', 'tmdb-filme-990000002', 'filme', 'Duna', 'concluido', false, null),
  ('5d0f1c1e-0000-4000-8000-000000000003', '5d0f1c1e-0000-4000-8000-0000000000b2', 'tmdb-serie-990000003', 'serie', 'Ruptura', 'em_andamento', true, null),
  ('5d0f1c1e-0000-4000-8000-000000000004', '5d0f1c1e-0000-4000-8000-0000000000b2', 'tmdb-filme-990000004', 'filme', 'O Hobbit', 'concluido', true, null),
  ('5d0f1c1e-0000-4000-8000-000000000005', '5d0f1c1e-0000-4000-8000-0000000000a1', 'tmdb-filme-990000002', 'filme', 'Duna', 'quero', false, null);
insert into social.pessoas (dono, chave) values
  ('5d0f1c1e-0000-4000-8000-0000000000a1', '5d0f1c1e-0000-4000-9000-0000000000a1'),
  ('5d0f1c1e-0000-4000-8000-0000000000b2', '5d0f1c1e-0000-4000-9000-0000000000b2'),
  ('5d0f1c1e-0000-4000-8000-0000000000c3', '5d0f1c1e-0000-4000-9000-0000000000c3');
insert into social.lacos (de, para, aceite) values
  ('5d0f1c1e-0000-4000-8000-0000000000a1', '5d0f1c1e-0000-4000-8000-0000000000b2', clock_timestamp()),
  ('5d0f1c1e-0000-4000-8000-0000000000c3', '5d0f1c1e-0000-4000-8000-0000000000b2', null);

-- Faz um pedido ao Início como uma das contas ('a1', 'b2' ou 'c3').
create function pg_temp.como(quem text, pedido jsonb) returns jsonb language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '5d0f1c1e-0000-4000-8000-0000000000' || quem, 'role', 'authenticated')::text, true);
  return public.inicio_social(pedido);
end;
$$;
-- O cartão de Bruno, como Ana o vê agora.
create function pg_temp.cartao_do_bruno() returns jsonb language sql as $$
  select pg_temp.como('a1', '{"tipo":"feed"}') #> '{amigos,0}'
$$;
create function pg_temp.titulos() returns text language sql as $$
  select string_agg(obra->>'titulo', ', ' order by lugar) from jsonb_array_elements(nullif(pg_temp.cartao_do_bruno()->'favoritos', 'null')) with ordinality o(obra, lugar)
$$;
create function pg_temp.privacidade(opcoes jsonb) returns jsonb language sql as $$
  select pg_temp.como('b2', jsonb_build_object('tipo', 'privacidade', 'preferencias', opcoes))
$$;

set local role authenticated;

select is(pg_temp.como('b2', '{"tipo":"feed"}') #>> '{preferencias,favoritos}', 'true', 'a opção já vem marcada');
select is(pg_temp.titulos(), null, 'sem nenhum favorito escolhido, o cartão não mostra nada, nem o que só tem o coração');

select lives_ok($$ select public.guardar_favoritos(array['5d0f1c1e-0000-4000-8000-000000000001', '5d0f1c1e-0000-4000-8000-000000000002', '5d0f1c1e-0000-4000-8000-000000000003']::uuid[])
  from (select pg_temp.como('b2', '{"tipo":"feed"}')) entrar $$, 'Bruno escolhe três');
select is(pg_temp.titulos(), 'Matrix, Duna, Ruptura', 'a amiga vê os escolhidos, na ordem dele, mesmo os de antes da amizade');
select is(
  (select string_agg(chave, ',' order by chave) from jsonb_object_keys(pg_temp.cartao_do_bruno() #> '{favoritos,0}') chave),
  'ano,autoria,capa,id,midia,nota,status,titulo,tituloOriginal,volumeGoogle', 'só o que é da obra, sem datas nem progresso');
select is(pg_temp.cartao_do_bruno() #>> '{favoritos,0,nota}', null, 'a nota dele não vai');
select is(pg_temp.cartao_do_bruno() #>> '{favoritos,0,status}', null, 'o status dele também não: a amiga não tem Matrix');
select is(pg_temp.cartao_do_bruno() #>> '{favoritos,1,status}', 'quero', 'em Duna, o status é o da amiga');

select lives_ok($$ select public.guardar_favoritos(array['5d0f1c1e-0000-4000-8000-000000000003', '5d0f1c1e-0000-4000-8000-000000000001']::uuid[])
  from (select pg_temp.como('b2', '{"tipo":"feed"}')) entrar $$, 'Bruno troca a ordem e tira uma');
select is(pg_temp.titulos(), 'Ruptura, Matrix', 'a prateleira é a de agora');
select is(jsonb_array_length(pg_temp.como('a1', '{"tipo":"feed"}')->'atividades'), 0, 'mexer nos favoritos não vira atividade');

-- Quem ainda não é amigo.
select is(pg_temp.como('b2', '{"tipo":"feed"}') #>> '{pedidos,0,favoritos}', null, 'um pedido pendente não mostra os favoritos de ninguém');
select is(pg_temp.como('c3', '{"tipo":"pessoas","texto":"bruno_ql_vitrine"}') #>> '{0,favoritos}', null, 'a busca por pessoas não mostra');

-- A amiga pode indicar o que vê.
select is(pg_temp.como('c3', '{"tipo":"vitrine"}'), 'false', 'sem amigo, o Perfil não avisa');
select is(pg_temp.como('b2', '{"tipo":"vitrine"}'), 'true', 'com um amigo e a opção marcada, o Perfil avisa');
select is(pg_temp.como('a1', '{"tipo":"indicar","alvo":"5d0f1c1e-0000-4000-9000-0000000000b2","obra":"tmdb-filme-990000001","texto":""}'), 'true', 'a amiga pode indicar uma obra que viu na prateleira');

-- As opções de privacidade.
select is(pg_temp.privacidade('{"obras":false}') || to_jsonb(pg_temp.titulos()), '[true, "Ruptura, Matrix"]', 'esconder só as obras não esconde a prateleira');
select is(pg_temp.privacidade('{"favoritos":false}') || jsonb_build_array(pg_temp.titulos(), pg_temp.cartao_do_bruno()->>'biografia'), '[true, null, "Fã de Duna"]', 'desmarcar a opção esconde os favoritos, e o resto do cartão continua');
select is(pg_temp.como('b2', '{"tipo":"vitrine"}'), 'false', 'escondidos, o Perfil não avisa');
select is(pg_temp.como('a1', '{"tipo":"indicar","alvo":"5d0f1c1e-0000-4000-9000-0000000000b2","obra":"tmdb-serie-990000003","texto":""}'), 'false', 'escondidos, a amiga não indica o que não vê');
select is(pg_temp.privacidade('{"amigos":false,"favoritos":true}') || jsonb_build_array(pg_temp.titulos(), pg_temp.como('b2', '{"tipo":"vitrine"}')), '[true, null, false]', '"Só eu" esconde também os favoritos');
select is(pg_temp.privacidade('{"coracao":true}'), 'false', 'uma opção que não existe continua recusada');

select is(pg_temp.privacidade('{"amigos":true}') || pg_temp.como('a1', '{"tipo":"remover","alvo":"5d0f1c1e-0000-4000-9000-0000000000b2"}') || (pg_temp.como('a1', '{"tipo":"feed"}')->'amigos'), '[true, true]', 'desfeita a amizade, o cartão deixa de vir');

select * from finish();
rollback;
