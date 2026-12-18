-- A data do status é da pessoa (QL-04, docs/features/ql-04-backlog.feature, aprovada em 17/12/2026).
-- Ela muda o que a ficha e o card mostram, e nada do que conta pelo dia do registro.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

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

-- Hoje, no fuso de quem não gravou o seu: o de São Paulo.
create function pg_temp.hoje(dias integer default 0) returns date language sql stable as $$
  select (now() at time zone 'America/Sao_Paulo')::date + dias
$$;

create function pg_temp.duna() returns public.itens_do_backlog language sql as $$
  select * from public.itens_do_backlog where id_na_fonte = 'ol-OL893415W' and usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'
$$;

-- Põe "Duna" num status sem passar pelas regras: é a preparação, não o que está sendo testado.
create function pg_temp.duna_em(status_inicial text, data_inicial date default null) returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  update public.itens_do_backlog
     set status = status_inicial, data_do_status = data_inicial, status_desde = '2026-11-12 12:00:00+00'
   where id_na_fonte = 'ol-OL893415W' and usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  alter table public.itens_do_backlog enable trigger user;
end;
$$;

-- Muda a data de "Duna" pelo app, como a Ana, e devolve o código do erro, ou "gravou".
create function pg_temp.marcar(data date) returns text language plpgsql as $$
begin
  perform pg_temp.entrar_como('ana@teste.quest');
  update public.itens_do_backlog set data_do_status = data where id_na_fonte = 'ol-OL893415W';
  reset role;
  return 'gravou';
exception when others then
  reset role;
  return sqlstate;
end;
$$;

-- Tudo o que conta pelo dia do registro, para comparar antes e depois de trocar a data.
create function pg_temp.o_que_conta() returns jsonb language sql as $$
  select jsonb_build_object(
    'xp', (select jsonb_agg(to_jsonb(evento) order by evento.id) from public.eventos_de_xp evento where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
    'quests', (select jsonb_agg(to_jsonb(quest)) from public.andamento_das_side_quests('a0a0a0a0-0000-4000-8000-00000000000a', now()) quest),
    'metas', (select jsonb_agg(to_jsonb(meta)) from public.andamento_das_metas('a0a0a0a0-0000-4000-8000-00000000000a', now()) meta),
    'sessoes', (select jsonb_agg(to_jsonb(sessao) order by sessao.id) from public.sessoes sessao where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
    'registro', (pg_temp.duna()).status_desde
  )
$$;

select has_column('public', 'itens_do_backlog', 'data_do_status', 'cada item pode ter a data da pessoa');

-- A Ana tem uma quest e uma meta de 1 livro, e conclui "Duna" hoje. O Bruno tem o mesmo livro.
select pg_temp.entrar_como('bruno@teste.quest');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL893415W', 'livro', 'Duna');
update public.itens_do_backlog set status = 'concluido';
reset role;
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_side_quest('livro', 1, 7);
select public.criar_meta_anual('livro', 1, extract(year from pg_temp.hoje())::integer);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, data_do_status) values ('ol-OL1W', 'livro', 'Outro', '2024-03-03')$$,
  '42501', null, 'um título não entra já com uma data: ela é do status, e Quero não tem'
);
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL893415W', 'livro', 'Duna');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'ol-OL893415W';
reset role;
select is((pg_temp.duna()).data_do_status, null::date, 'sem a pessoa mexer, vale o dia do registro');

-- Trocar a data não dá nem tira nada.
create temp table antes as select pg_temp.o_que_conta() as tudo;
select ok(jsonb_array_length((select tudo -> 'xp' from antes)) >= 3, 'a conclusão, a quest e a meta deram XP');
select is(pg_temp.marcar('2024-03-03'), 'gravou', 'a Ana diz que terminou em 3 de março de 2024');
select is((pg_temp.duna()).data_do_status, '2024-03-03'::date, 'e o livro guarda essa data');
select is(pg_temp.o_que_conta(), (select tudo from antes), 'o XP, a quest, a meta, as sessões e o dia do registro ficam como estavam');
select is(
  (select data_do_status from public.itens_do_backlog where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), null::date,
  'e o "Duna" do Bruno não muda'
);

-- Quais datas valem: de 1º de janeiro de 1900 a hoje, no fuso da conta.
select is(pg_temp.marcar('1899-12-31'), '23514', '31 de dezembro de 1899 é recusado');
select is(pg_temp.marcar('1900-01-01'), 'gravou', '1º de janeiro de 1900 vale');
select is(pg_temp.marcar(pg_temp.hoje(-1)), 'gravou', 'ontem vale');
select is(pg_temp.marcar(pg_temp.hoje()), 'gravou', 'hoje vale');
select is(pg_temp.marcar(pg_temp.hoje(1)), '23514', 'amanhã é recusado, mesmo direto no banco');
select is(pg_temp.marcar('infinity'), '23514', 'e uma data sem fim também');
select is((pg_temp.duna()).data_do_status, pg_temp.hoje(), 'o que foi recusado não muda a data de antes');
select is(pg_temp.marcar(null), 'gravou', 'sem data, volta a valer o dia do registro');

-- Entre Kiritimati e Pago Pago são 25 horas: o hoje de uma é sempre amanhã, ou depois, na outra.
insert into public.contas (usuario_id, fuso) values ('a0a0a0a0-0000-4000-8000-00000000000a', 'Pacific/Pago_Pago')
  on conflict (usuario_id) do update set fuso = excluded.fuso;
select is(pg_temp.marcar((now() at time zone 'Pacific/Kiritimati')::date), '23514', 'o "hoje" é o do fuso da conta: em Pago Pago ainda não é esse dia');
update public.contas set fuso = 'Pacific/Kiritimati' where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
select is(pg_temp.marcar((now() at time zone 'Pacific/Kiritimati')::date), 'gravou', 'e em Kiritimati já é');
-- A pessoa viajou, e a data dela ficou no "amanhã" do fuso novo: o resto do item continua mudando.
update public.contas set fuso = 'Pacific/Pago_Pago' where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$update public.itens_do_backlog set nota = 8 where id_na_fonte = 'ol-OL893415W'$$, 'uma data já gravada não trava a nota');
reset role;
delete from public.contas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';

-- Em quais status a data é da pessoa: todos, menos Quero.
alter table public.itens_do_backlog disable trigger user;
update public.itens_do_backlog set nota = null where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
alter table public.itens_do_backlog enable trigger user;
select pg_temp.duna_em('quero');
select is(pg_temp.marcar('2024-03-03'), '23514', 'Quero não tem: é o dia em que o título entrou no backlog');
select pg_temp.duna_em('em_andamento');
select is(pg_temp.marcar('2024-03-03'), 'gravou', 'Em andamento tem');
select pg_temp.duna_em('pausado');
select is(pg_temp.marcar('2024-03-03'), 'gravou', 'Pausado tem');
select pg_temp.duna_em('abandonado');
select is(pg_temp.marcar('2024-03-03'), 'gravou', 'Abandonado tem');

-- Mudar de status começa uma data nova.
select pg_temp.duna_em('em_andamento', '2025-11-01');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'pausado' where id_na_fonte = 'ol-OL893415W';
reset role;
select is((pg_temp.duna()).data_do_status, null::date, 'a data corrigida de "Lendo" não passa para "Pausado"');
select ok((pg_temp.duna()).status_desde > '2026-11-12 12:00:00+00', 'que vale desde agora');
select pg_temp.duna_em('em_andamento', '2025-11-01');
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$update public.itens_do_backlog set status = 'quero' where id_na_fonte = 'ol-OL893415W'$$, 'nem impede de voltar para Quero');
reset role;
select pg_temp.duna_em('em_andamento');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'abandonado', data_do_status = '2024-03-03' where id_na_fonte = 'ol-OL893415W';
reset role;
select is((pg_temp.duna()).data_do_status, null::date, 'mesmo com as duas mudanças juntas, o status novo começa com a de hoje');

-- A gravação do app, por mudar_item, e a cópia dos dados.
select pg_temp.entrar_como('ana@teste.quest');
select is(
  (select (depois - antes) from jsonb_to_record(public.mudar_item('ol-OL893415W', '{"data_do_status": "2024-03-03"}')) as resultado(antes bigint, depois bigint)),
  0::bigint, 'por mudar_item, o XP de antes e o de depois são o mesmo'
);
select is(public.meus_dados() -> 'titulos' -> 0 ->> 'data_do_status', '2024-03-03', 'a data vai na cópia dos dados da pessoa');
reset role;
select pg_temp.entrar_como('bruno@teste.quest');
update public.itens_do_backlog set data_do_status = '2020-05-05';
reset role;
select is((pg_temp.duna()).data_do_status, '2024-03-03'::date, 'o Bruno não muda a data da Ana, mesmo sem "where"');
select is(
  (select data_do_status from public.itens_do_backlog where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), '2020-05-05'::date,
  'só a dele'
);

select * from finish();
rollback;
