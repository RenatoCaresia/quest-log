-- Quem pode comparar as notas com quem (docs/features/ql-14-compatibilidade.feature, 23/12/2026). Ana e Bruno são
-- amigos, Caio só mandou um pedido a Bruno, Davi é um desconhecido, e Eva nunca abriu Amigos. Tudo é inventado.
-- A porcentagem é calculada no app: src/domain/social/compatibilidade.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email)
  select ('f1f1f1f1-0000-4000-8000-0000000000' || quem)::uuid, 'teste-ql-combina-' || quem || '@example.invalid'
  from unnest(array['a1', 'b2', 'c3', 'd4', 'e5']) quem;
insert into public.contas (usuario_id, nome, usuario) values
  ('f1f1f1f1-0000-4000-8000-0000000000a1', 'Ana', 'ana_ql_combina'),
  ('f1f1f1f1-0000-4000-8000-0000000000b2', 'Bruno', 'bruno_ql_combina'),
  ('f1f1f1f1-0000-4000-8000-0000000000c3', 'Caio', 'caio_ql_combina'),
  ('f1f1f1f1-0000-4000-8000-0000000000d4', 'Davi', 'davi_ql_combina');
insert into social.pessoas (dono, chave)
  select ('f1f1f1f1-0000-4000-8000-0000000000' || quem)::uuid, ('f1f1f1f1-0000-4000-9000-0000000000' || quem)::uuid
  from unnest(array['a1', 'b2', 'c3', 'd4']) quem;
insert into social.lacos (de, para, aceite) values
  ('f1f1f1f1-0000-4000-8000-0000000000a1', 'f1f1f1f1-0000-4000-8000-0000000000b2', clock_timestamp()),
  ('f1f1f1f1-0000-4000-8000-0000000000c3', 'f1f1f1f1-0000-4000-8000-0000000000b2', null);

create function pg_temp.obra(quem text, fonte text, nome text, estado text default 'concluido', estrelas int default null) returns void language sql as $$
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, nota)
  values (('f1f1f1f1-0000-4000-8000-0000000000' || quem)::uuid, fonte, case split_part(fonte, '-', 1) when 'igdb' then 'jogo' when 'ol' then 'livro' else split_part(fonte, '-', 2) end, nome, estado, estrelas)
$$;
select pg_temp.obra('a1', 'tmdb-filme-990603', 'Matrix', 'concluido', 8), pg_temp.obra('b2', 'tmdb-filme-990603', 'The Matrix', 'concluido', 10),
  pg_temp.obra('a1', 'igdb-990001', 'Zelda', 'concluido', 9), pg_temp.obra('b2', 'igdb-990001', 'Zelda', 'concluido', 6),
  -- O mesmo número em outra mídia é outra obra.
  pg_temp.obra('a1', 'tmdb-serie-990603', 'Ruptura', 'concluido', 7),
  -- Uma das duas notas falta, ou a obra não foi concluída.
  pg_temp.obra('a1', 'ol-OL990001W', 'Duna', 'concluido', 10), pg_temp.obra('b2', 'ol-OL990001W', 'Duna', 'concluido'),
  pg_temp.obra('a1', 'ol-OL990002W', 'Emma', 'concluido'), pg_temp.obra('b2', 'ol-OL990002W', 'Emma', 'concluido', 9),
  pg_temp.obra('a1', 'tmdb-filme-990604', 'Ran', 'concluido', 9), pg_temp.obra('b2', 'tmdb-filme-990604', 'Ran', 'em_andamento'),
  pg_temp.obra('b2', 'tmdb-filme-990605', 'Segredo do Bruno', 'concluido', 10),
  -- Caio e Davi têm um título em comum com Ana e com Bruno, mas não são amigos de nenhum dos dois.
  pg_temp.obra('c3', 'tmdb-filme-990603', 'Matrix', 'concluido', 5), pg_temp.obra('d4', 'tmdb-filme-990603', 'Matrix', 'concluido', 5);

create function pg_temp.ser(quem text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when quem is null then '' else json_build_object('sub', 'f1f1f1f1-0000-4000-8000-0000000000' || quem, 'role', 'authenticated')::text end, true);
end;
$$;
create function pg_temp.comparar(quem text, com text) returns jsonb language plpgsql as $$
begin
  perform pg_temp.ser(quem);
  return public.comparar_notas(('f1f1f1f1-0000-4000-9000-0000000000' || com)::uuid);
end;
$$;
-- "Matrix 8-10, Zelda 9-6": a minha nota e a da outra pessoa em cada título em comum. A situação, se não há lista.
create function pg_temp.notas(quem text, com text) returns text language sql as $$
  select case when r is null then 'recusado' when not r ? 'titulos' then r ->> 'situacao'
    else coalesce((select string_agg((t ->> 'titulo') || ' ' || (t ->> 'minha') || '-' || (t ->> 'dele'), ', ' order by t ->> 'titulo') from jsonb_array_elements(r -> 'titulos') t), 'nenhum') end
  from pg_temp.comparar(quem, com) r
$$;
create function pg_temp.pedir(quem text, pedido jsonb) returns jsonb language plpgsql as $$
begin
  perform pg_temp.ser(quem);
  return public.inicio_social(pedido);
end;
$$;
create function pg_temp.mostrar(quem text, opcoes jsonb) returns jsonb language sql as $$
  select pg_temp.pedir(quem, jsonb_build_object('tipo', 'privacidade', 'preferencias', '{"amigos":true,"obras":true,"notas":true,"quests":true,"conquistas":true,"favoritos":true}'::jsonb || opcoes))
$$;

set local role authenticated;

-- ---------- Os títulos em comum ----------

select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10, Zelda 9-6', 'só entram as obras que os dois concluíram e avaliaram, com a minha nota primeiro');
select is(pg_temp.notas('b2', 'a1'), 'The Matrix 10-8, Zelda 6-9', 'o amigo vê os mesmos títulos, com a nota dele primeiro e o nome que ele guardou');
select is(pg_temp.comparar('a1', 'b2') ->> 'situacao', 'comparacao', 'a resposta diz que há uma comparação');
select is((select t from jsonb_array_elements(pg_temp.comparar('a1', 'b2') -> 'titulos') t where t ->> 'midia' = 'jogo'),
  '{"id":"igdb-990001","titulo":"Zelda","tituloOriginal":null,"ano":null,"midia":"jogo","autoria":null,"capa":null,"nota":null,"volumeGoogle":null,"status":"concluido","minha":9,"dele":6}'::jsonb,
  'cada título leva a obra, o meu status e as duas notas, e mais nada');
select is(pg_temp.comparar('a1', 'b2')::text ~ 'Segredo|Duna|Emma|f1f1f1f1', false, 'sem o que só um avaliou e sem o identificador de ninguém');

-- ---------- As notas de agora ----------

select pg_temp.ser('b2');
update public.itens_do_backlog set nota = 7 where id_na_fonte = 'igdb-990001';
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10, Zelda 9-7', 'mudar a nota muda a comparação');
select pg_temp.ser('b2');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-990604';
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10, Zelda 9-7', 'concluir sem dar nota ainda não conta');
select pg_temp.ser('b2');
update public.itens_do_backlog set nota = 1 where id_na_fonte = 'tmdb-filme-990604';
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10, Ran 9-1, Zelda 9-7', 'com a nota, passa a contar');
select pg_temp.ser('b2');
update public.itens_do_backlog set status = 'em_andamento', nota = null where id_na_fonte = 'tmdb-filme-990604';
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10, Zelda 9-7', 'desmarcar a conclusão a tira');
select pg_temp.ser('b2');
delete from public.itens_do_backlog where id_na_fonte = 'igdb-990001';
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10', 'e tirar do backlog também');

reset role;
update public.itens_do_backlog set status_desde = now() - interval '3 years', avaliado_em = now() - interval '3 years' where id_na_fonte = 'tmdb-filme-990603';
set local role authenticated;
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10', 'a nota de antes da amizade conta');

-- ---------- A privacidade dos dois lados ----------

create function pg_temp.escondendo(quem text, opcoes jsonb) returns text language plpgsql as $$
declare resposta text;
begin
  perform pg_temp.mostrar(quem, opcoes);
  resposta := pg_temp.notas('a1', 'b2') || ' | ' || pg_temp.notas('b2', 'a1');
  perform pg_temp.mostrar(quem, '{}');
  return resposta;
end;
$$;
select is(pg_temp.escondendo('b2', '{"notas":false}'), 'amigo | eu', 'Bruno esconde as notas: Ana não compara, nem ele');
select is(pg_temp.escondendo('b2', '{"obras":false}'), 'amigo | eu', 'Bruno esconde as obras: o mesmo');
select is(pg_temp.escondendo('b2', '{"amigos":false}'), 'amigo | eu', 'Bruno escolhe "Só eu": o mesmo');
select is(pg_temp.escondendo('a1', '{"notas":false}'), 'eu | amigo', 'e vale igual quando é Ana quem esconde as notas');
select is(pg_temp.escondendo('a1', '{"obras":false}'), 'eu | amigo', 'as obras');
select is(pg_temp.escondendo('a1', '{"amigos":false}'), 'eu | amigo', 'ou tudo');
select is(pg_temp.escondendo('b2', '{"quests":false,"conquistas":false,"favoritos":false}'), 'Matrix 8-10 | The Matrix 10-8', 'esconder o resto não muda a comparação');

select pg_temp.mostrar('a1', '{"notas":false}'), pg_temp.mostrar('b2', '{"notas":false}');
select is(pg_temp.comparar('a1', 'b2'), '{"situacao":"eu"}', 'com os dois escondendo, cada um lê o que depende dele, e nada diz se há títulos em comum');
select pg_temp.mostrar('a1', '{}');
select is(pg_temp.comparar('a1', 'b2'), '{"situacao":"amigo"}', 'e a resposta de quem escondeu não leva título, nota nem quantidade');
select pg_temp.mostrar('b2', '{}');
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-10', 'mostrar de novo traz a comparação de volta');

-- A comparação olha a privacidade de agora, e não a do dia da nota.
select pg_temp.mostrar('b2', '{"amigos":false}');
update public.itens_do_backlog set nota = 3 where id_na_fonte = 'tmdb-filme-990603';
select is(pg_temp.notas('a1', 'b2'), 'amigo', 'a nota dada em "Só eu" fica escondida enquanto Bruno não mostra');
select pg_temp.mostrar('b2', '{}');
select is(pg_temp.notas('a1', 'b2'), 'Matrix 8-3', 'e conta quando ele volta a mostrar');
select pg_temp.ser('b2');
update public.itens_do_backlog set nota = 10 where id_na_fonte = 'tmdb-filme-990603';

-- ---------- Só amigos ----------

select is(pg_temp.notas('c3', 'b2'), 'recusado', 'quem mandou um pedido ainda não compara');
select is(pg_temp.notas('b2', 'c3'), 'recusado', 'nem quem o recebeu');
select is(pg_temp.notas('a1', 'd4'), 'recusado', 'um desconhecido com um título em comum');
select is(pg_temp.notas('a1', 'ff'), 'recusado', 'e uma pessoa que não existe têm a mesma resposta');
select is(pg_temp.notas('a1', 'a1'), 'recusado', 'ninguém se compara consigo');
select is(pg_temp.notas('e5', 'b2'), 'recusado', 'quem nunca abriu Amigos não compara');
select pg_temp.ser('a1');
select is(public.comparar_notas(null), null, 'nem um pedido sem a pessoa');

select is(pg_temp.pedir('a1', '{"tipo":"remover","alvo":"f1f1f1f1-0000-4000-9000-0000000000b2"}'), 'true', 'Ana desfaz a amizade');
select is(pg_temp.notas('a1', 'b2') || ' | ' || pg_temp.notas('b2', 'a1'), 'recusado | recusado', 'e nenhum dos dois compara mais');
reset role;
insert into social.lacos (de, para, aceite) values ('f1f1f1f1-0000-4000-8000-0000000000b2', 'f1f1f1f1-0000-4000-8000-0000000000a1', clock_timestamp());
set local role authenticated;
select is(pg_temp.notas('a1', 'b2') || ' | ' || pg_temp.notas('b2', 'a1'), 'Matrix 8-10 | The Matrix 10-8', 'não importa quem pediu a amizade');
-- O bloqueio já desfaz a amizade. Se uma das duas coisas falhasse, a outra ainda recusaria.
reset role;
insert into social.bloqueios (de, para) values ('f1f1f1f1-0000-4000-8000-0000000000b2', 'f1f1f1f1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(pg_temp.notas('a1', 'b2') || ' | ' || pg_temp.notas('b2', 'a1'), 'recusado | recusado', 'com um bloqueio, nenhum dos dois compara');
reset role;
delete from social.bloqueios where de = 'f1f1f1f1-0000-4000-8000-0000000000b2';

-- ---------- Sem usar a tela ----------

select is(has_function_privilege('anon', 'public.comparar_notas(uuid)', 'execute'), false, 'quem não entrou não chama a comparação');
select is(has_function_privilege('authenticated', 'public.comparar_notas(uuid)', 'execute'), true, 'quem entrou chama');
select is(has_function_privilege('authenticated', 'social.mostra_as_notas(uuid)', 'execute'), false, 'mas não pergunta à parte o que alguém esconde');
select is(has_function_privilege('anon', 'social.comparar(uuid)', 'execute'), false, 'nem há outra entrada para quem não entrou');
select is((select string_agg(proname || ' ' || provolatile::text, ', ' order by proname) from pg_proc where proname in ('comparar', 'comparar_notas') and pronamespace in ('social'::regnamespace, 'public'::regnamespace)), 'comparar s, comparar_notas s', 'comparar só lê: não dá XP nem vira atividade');
set local role authenticated;
select pg_temp.ser(null);
select is(public.comparar_notas('f1f1f1f1-0000-4000-9000-0000000000b2'), null, 'uma sessão sem conta não recebe nada');

select * from finish();
rollback;
