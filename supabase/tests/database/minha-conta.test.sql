-- A conta da pessoa (QL-12, docs/features/ql-12-minha-conta.feature): baixar tudo o que o app guarda
-- dela e excluir tudo de uma vez, com a senha confirmada agora. Com duas contas, para provar que só a
-- própria entra no arquivo e só a própria some.
-- Tudo aqui é inventado: as obras, as conquistas, as datas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(40);

select has_function('public', 'excluir_minha_conta', array[]::text[], 'excluir a conta é uma função do banco');
select function_privs_are('public', 'excluir_minha_conta', array[]::text[], 'authenticated', array['EXECUTE'], 'quem entrou chama');
select function_privs_are('public', 'excluir_minha_conta', array[]::text[], 'anon', array[]::text[], 'quem não entrou não chama');
select has_function('public', 'meus_dados', array[]::text[], 'a cópia dos dados é uma função do banco');
select function_privs_are('public', 'meus_dados', array[]::text[], 'authenticated', array['EXECUTE'], 'quem entrou lê os próprios');
select function_privs_are('public', 'meus_dados', array[]::text[], 'anon', array[]::text[], 'quem não entrou não lê');

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.ana() returns uuid language sql as $$ select 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid $$;
create function pg_temp.bruno() returns uuid language sql as $$ select 'b0b0b0b0-0000-4000-8000-00000000000b'::uuid $$;

-- Entra como a pessoa, com as provas de quem ela é que o Auth põe no token: o jeito e há quanto tempo.
create function pg_temp.entrar_como(email_da_conta text, provas jsonb default '[]') returns void language plpgsql as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated', 'amr', provas)::text,
    true
  );
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.prova(jeito text, ha interval) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('method', jeito, 'timestamp', floor(extract(epoch from now() - ha))::bigint))
$$;

-- Se o banco local tiver um catálogo, ele não entra nos testes.
update segredos.conquistas set ativa = false;

-- As duas contas com uma linha em cada tabela que guarda algo de uma pessoa.
create function pg_temp.encher(dono uuid, nome text) returns void language plpgsql as $$
begin
  insert into public.contas (usuario_id, fuso) values (dono, 'America/Recife');
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status) values
    (dono, 'tmdb-filme-990000001', 'filme', 'Farol de ' || nome, 'concluido'),
    (dono, 'ol-OL990000004W', 'livro', 'Vidro de ' || nome, 'em_andamento');
  update public.itens_do_backlog set total_de_paginas = 300, pagina = 120 where usuario_id = dono and midia = 'livro';
  update public.itens_do_backlog set nota = 9, favorito = true where usuario_id = dono and midia = 'filme';
  insert into public.side_quests (usuario_id, midia, quantidade, dias, criada_em, termina_em) values (dono, 'filme', 3, 30, now(), now() + interval '30 days');
  insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em) values (dono, 'livro', 2027, 24, '2027-01-01 03:00Z', '2028-01-01 03:00Z');
  insert into public.temporadas_terminadas (usuario_id, id_na_fonte, temporada, em, dia, fuso) values (dono, 'tmdb-serie-990000001', 1, '2026-05-10 15:00Z', '2026-05-10', 'America/Recife');
  insert into public.itens_ganhos (usuario_id, item, ganho_em) values (dono, 'fundo:locadora', '2026-05-10 15:00Z');
  insert into public.conquistas (usuario_id, conquista, desbloqueada_em) values (dono, 'primeiro-passo', '2026-05-10 15:00Z');
  insert into public.favoritos_do_perfil (usuario_id, item_id, lugar)
    select dono, id, 1 from public.itens_do_backlog where usuario_id = dono and midia = 'filme';
end;
$$;
select pg_temp.encher(pg_temp.ana(), 'Ana');
select pg_temp.encher(pg_temp.bruno(), 'Bruno');

-- Só a Ana descobriu uma conquista, e há outra que ninguém descobriu.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, ativa) values
  ('teste-luz', 9001, 'inventado', 'Luz Acesa', 'O farol ficou aceso.', 'incomum', 500, 'combinacao', 1, false),
  ('teste-mare', 9002, 'inventado', 'Maré Cheia', 'A água subiu.', 'rara', 1500, 'combinacao', 1, false);
insert into public.descobertas (usuario_id, conquista_id, nome, frase, raridade, xp, obras, descoberta_em)
  select pg_temp.ana(), id, nome, frase, raridade, xp, '[]', '2026-12-01 15:00Z' from segredos.conquistas where codigo = 'teste-luz';
insert into public.conquistas_fixadas (usuario_id, descoberta_id, lugar) select usuario_id, id, 1 from public.descobertas where usuario_id = pg_temp.ana();

-- Quantas linhas de uma pessoa há em cada tabela com usuario_id. Uma tabela nova entra aqui sozinha.
create function pg_temp.linhas_de(dono uuid) returns table (tabela text, linhas bigint) language plpgsql as $$
begin
  for tabela in
    select format('%I.%I', coluna.table_schema, coluna.table_name)
      from information_schema.columns coluna
      join information_schema.tables t using (table_schema, table_name)
     where coluna.table_schema in ('public', 'segredos') and coluna.column_name = 'usuario_id' and t.table_type = 'BASE TABLE'
     order by 1
  loop
    execute format('select count(*) from %s where usuario_id = $1', tabela) into linhas using dono;
    return next;
  end loop;
end;
$$;

select is_empty(
  $$ select tabela from pg_temp.linhas_de(pg_temp.ana()) where linhas = 0 $$,
  'o teste cobre toda tabela que guarda algo de uma pessoa: numa tabela nova, ponha uma linha em encher()');

-- ---------- Baixar os meus dados ----------

select pg_temp.entrar_como('ana@teste.quest');
do $aviso$ begin perform public.inicio_social('{"tipo":"preferencia_aviso","chave":"curtidas","ativa":false}'); end $aviso$;
create temporary table copia on commit drop as select public.meus_dados() as dados;
reset role;

select is((select count(*)::int from jsonb_object_keys((select dados from copia))), 13, 'a cópia tem uma parte para cada tabela');
select is((select dados #>> '{conta,notificacoes,preferencias,curtidas}' from copia), 'false', 'o que escolhi receber no sino');
select is((select dados #>> '{conta,fuso}' from copia), 'America/Recife', 'com o fuso da conta');
select is((select jsonb_array_length(dados -> 'titulos') from copia), 2, 'os dois títulos da Ana');
select results_eq(
  $$ select titulo ->> 'titulo', titulo ->> 'status', (titulo ->> 'nota')::int, (titulo ->> 'favorito')::boolean, (titulo ->> 'pagina')::int
       from copia, jsonb_array_elements(dados -> 'titulos') titulo order by 1 $$,
  $$ values ('Farol de Ana', 'concluido', 9, true, null::int), ('Vidro de Ana', 'em_andamento', null, false, 120) $$,
  'com o status, a nota, o favorito e a página');
select ok((select dados #>> '{titulos,0,status_desde}' from copia) is not null, 'com a data do status');
select is((select sum((evento ->> 'xp')::int)::int from copia, jsonb_array_elements(dados -> 'xp') evento), 700, 'o XP, evento por evento');
select is((select dados #>> '{side_quests,0,quantidade}' from copia), '3', 'a side quest');
select is((select dados #>> '{metas_anuais,0,ano}' from copia), '2027', 'a meta');
select is((select jsonb_array_length(dados -> 'sessoes') from copia), 1, 'os dias em que viu cada obra');
select is((select dados #>> '{temporadas_terminadas,0,dia}' from copia), '2026-05-10', 'as temporadas terminadas');
select is((select jsonb_array_length(dados -> 'progresso') from copia), 1, 'o progresso registrado');
select is((select dados #>> '{conquistas_antigas,0,conquista}' from copia), 'primeiro-passo', 'as conquistas antigas');
select is((select dados #>> '{conquistas,0,nome}' from copia), 'Luz Acesa', 'e a conquista que a Ana descobriu');
select is((select dados #>> '{favoritos,0,titulo}' from copia), 'Farol de Ana', 'os favoritos do Perfil');
select is((select dados #>> '{conquistas_fixadas,0,nome}' from copia), 'Luz Acesa', 'e a conquista fixada');

select unalike((select dados::text from copia), '%Maré Cheia%', 'a que ela não descobriu não aparece');
select unalike((select dados::text from copia), '%teste-%', 'nem o código do catálogo');
select unalike((select dados::text from copia), '%Bruno%', 'nem os dados do Bruno');
select unalike((select dados::text from copia), '%usuario_id%', 'nem o id interno da conta');

select pg_temp.entrar_como('bruno@teste.quest');
select is(public.meus_dados() -> 'conquistas', '[]'::jsonb, 'o Bruno não descobriu nenhuma, e a lista dele vem vazia');
reset role;

-- ---------- Excluir a conta pede a senha de agora ----------

select pg_temp.entrar_como('ana@teste.quest');
select throws_ok('select public.excluir_minha_conta()', '28000', 'Confirme a sua senha para excluir a conta.', 'sem a prova da senha, não exclui');
reset role;
select pg_temp.entrar_como('ana@teste.quest', pg_temp.prova('password', interval '5 minutes 1 second'));
select throws_ok('select public.excluir_minha_conta()', '28000', 'Confirme a sua senha para excluir a conta.', 'com a senha digitada há mais de 5 minutos, também não');
reset role;
select pg_temp.entrar_como('ana@teste.quest', pg_temp.prova('otp', interval '0'));
select throws_ok('select public.excluir_minha_conta()', '28000', 'Confirme a sua senha para excluir a conta.', 'nem por um link do e-mail, que não é a senha');
reset role;

select set_config('request.jwt.claims', '', true);
select set_config('role', 'anon', true);
select throws_ok('select public.excluir_minha_conta()', '42501', null, 'quem não entrou não exclui nada');
reset role;

select is_empty($$ select tabela from pg_temp.linhas_de(pg_temp.ana()) where linhas = 0 $$, 'depois das recusas, a Ana continua com tudo');

-- ---------- Excluir ----------

create temporary table do_bruno on commit drop as select * from pg_temp.linhas_de(pg_temp.bruno());

select pg_temp.entrar_como('ana@teste.quest', pg_temp.prova('password', interval '5 minutes'));
select lives_ok('select public.excluir_minha_conta()', 'com a senha digitada há 5 minutos, exclui');
reset role;

select is_empty($$ select 1 from auth.users where id = pg_temp.ana() $$, 'a conta da Ana não existe mais');
select is_empty($$ select tabela, linhas from pg_temp.linhas_de(pg_temp.ana()) where linhas > 0 $$, 'e nada dela fica em nenhuma tabela');
select results_eq($$ select * from pg_temp.linhas_de(pg_temp.bruno()) $$, $$ select * from do_bruno $$, 'o Bruno continua com tudo');
select isnt_empty($$ select 1 from segredos.conquistas where codigo = 'teste-luz' $$, 'e o catálogo também');

-- Um token da Ana que ainda não venceu, depois da exclusão.
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ana(), 'role', 'authenticated', 'amr', pg_temp.prova('password', interval '0'))::text, true);
select set_config('role', 'authenticated', true);
select throws_ok('select public.excluir_minha_conta()', '28000', 'Essa conta não existe mais.', 'excluir de novo diz que ela já não existe');
reset role;

-- A conta nova com o mesmo e-mail começa do zero.
insert into auth.users (id, email) values ('a0a0a0a0-0000-4000-8000-00000000000c', 'ana@teste.quest');
select is_empty(
  $$ select tabela from pg_temp.linhas_de('a0a0a0a0-0000-4000-8000-00000000000c') where linhas > 0 $$,
  'e a conta nova com o mesmo e-mail começa do zero');

select * from finish();
rollback;
