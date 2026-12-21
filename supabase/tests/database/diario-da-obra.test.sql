-- QL-04. Duas contas fictícias com a mesma obra. Não usa dados das contas reais.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
select has_column('public', 'itens_do_backlog', 'diario', 'o diário acompanha a obra na conta');
select schema_privs_are('diario_privado','authenticated',array[]::text[],'sem acesso direto ao esquema do diário');
select ok(not has_column_privilege('anon','public.itens_do_backlog','diario','select'), 'sem acesso anônimo');
select ok(not has_column_privilege('authenticated','public.itens_do_backlog','atividade_da_ficha','update'), 'histórico automático protegido');
select ok(not has_function_privilege('anon','public.repeticoes_da_ficha(text,timestamptz)','execute'), 'sem sessões anônimas');

insert into auth.users (id, email) values
 ('00ea1300-c211-4000-8000-000000000001', 'diario1@teste.quest'),
 ('00ea1300-c211-4000-8000-000000000002', 'diario2@teste.quest');
insert into public.itens_do_backlog(usuario_id,id_na_fonte,titulo,midia) values
 ('00ea1300-c211-4000-8000-000000000001','ol-OL988751W','Vento','livro'),
 ('00ea1300-c211-4000-8000-000000000002','ol-OL988751W','Vento','livro');

select set_config('request.jwt.claims','{"sub":"00ea1300-c211-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
create temporary table saldo on commit drop as select public.meus_dados() -> 'xp' as xp;
update public.itens_do_backlog set diario =
 '{"versao":1,"escolha":"Físico","registros":[{"id":"93c3553d-1ca9-44c3-9871-45f09d452178","dia":"2026-01-01","tipo":"Memória","texto":"Minha anotação","onde":"Página 1"}],"eventos":[],"importados":[]}';
select is(public.meus_dados() #>> '{titulos,0,diario,registros,0,texto}', 'Minha anotação', 'diário na exportação da dona');
select is(public.meus_dados() -> 'xp', (select xp from saldo), 'não dá XP');
select throws_ok($$update public.itens_do_backlog set diario = diario || '{"escolha":"Digital"}'$$,
 'P0001', 'diario-desatualizado', 'a versão antiga não substitui a nova');
select throws_ok($$update public.itens_do_backlog set diario = diario || '{"versao":2,"escolha":"Cinema"}'$$,
 '22023', 'diario-invalido', 'livro não aceita cinema');
select throws_ok($$update public.itens_do_backlog set diario = jsonb_set(diario || '{"versao":2}', '{registros,0,texto}', '""')$$,
 '22023', 'diario-invalido', 'não aceita texto vazio');
select throws_ok($$update public.itens_do_backlog set diario = jsonb_set(diario || '{"versao":2}', '{registros,0,texto}', to_jsonb(repeat('x',1801)))$$,
 '22023', 'diario-invalido', '1.801 caracteres não cabem');
update public.itens_do_backlog set diario = jsonb_set(diario || '{"versao":2}', '{registros,0,texto}', to_jsonb(repeat('x',1800)));
select is((select diario->>'versao' from public.itens_do_backlog),'2','1.800 caracteres cabem');
update public.itens_do_backlog set status='em_andamento';
update public.itens_do_backlog set total_de_paginas=300, pagina=30;
update public.itens_do_backlog set status='pausado';
select is((select jsonb_array_length(atividade_da_ficha) from public.itens_do_backlog),2,'progresso e status anterior guardados uma vez');
select is((select atividade_da_ficha #>> '{1,pagina}' from public.itens_do_backlog), '30', 'o progresso está no histórico');
select is((select public.repeticoes_da_ficha(id_na_fonte,adicionado_em) from public.itens_do_backlog),'{}'::date[], 'a leitura só tem as sessões dela');

select set_config('request.jwt.claims','{"sub":"00ea1300-c211-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*) from public.itens_do_backlog where diario is not null),0::bigint,'a mesma obra tem outro diário');
select is_empty($$update public.itens_do_backlog set diario=null where usuario_id='00ea1300-c211-4000-8000-000000000001' returning 1$$, 'outra pessoa não apaga o diário');
select is(public.meus_dados() #> '{titulos,0,diario}', 'null'::jsonb, 'outra conta não exporta o diário');
select set_config('request.jwt.claims','{"sub":"00ea1300-c211-4000-8000-000000000001","role":"authenticated"}',true);
update public.itens_do_backlog set diario=diario || '{"versao":3,"registros":[]}';
select is((select diario->'registros' from public.itens_do_backlog),'[]'::jsonb,'a dona exclui uma anotação');
delete from public.itens_do_backlog where id_na_fonte='ol-OL988751W';
select is(public.meus_dados()->'titulos','[]'::jsonb,'remover o item leva o diário junto');
reset role;
select * from finish();
rollback;
