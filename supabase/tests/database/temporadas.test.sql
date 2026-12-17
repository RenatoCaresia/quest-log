-- As temporadas nas conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): terminar
-- uma temporada, pelo progresso, conta sem a série inteira.
-- Tudo aqui é inventado: as obras, as conquistas, as datas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

-- ---------- A preparação ----------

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

create function pg_temp.ana() returns uuid language sql as $$ select 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid $$;

-- Se o banco local tiver um catálogo, ele não entra nos testes.
update segredos.conquistas set ativa = false;

-- O Último Farol pede a temporada 2 de Ilha de Vidro, o livro Vidro e o filme Céu de Vidro.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes) values
  ('teste-farol', 9001, 'teste', 'O Último Farol', 'Alguém deixou a luz acesa pra você voltar.', 'lendaria', 5000, 'combinacao', 3);
insert into segredos.obras (conquista_id, parte, id_na_fonte, temporada)
select id, parte, obra, temporada
  from segredos.conquistas,
       (values (1, 'tmdb-serie-990000001', 2), (2, 'ol-OL990000004W', null), (3, 'tmdb-filme-990000007', null)) as obras (parte, obra, temporada)
 where codigo = 'teste-farol';
-- A Noite do Vidro é terminar a temporada 2 de Ilha de Vidro em 12 de agosto; a Noite de Série, ver
-- qualquer série nesse dia.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes) values
  ('teste-noite', 9002, 'teste', 'A Noite do Vidro', 'O vidro só brilha uma noite por ano.', 'rara', 1500, 'data', 1, null, 12, 8),
  ('teste-serie', 9003, 'teste', 'Noite de Série', 'Só mais um episódio.', 'incomum', 500, 'data', 0, 'serie', 12, 8);
insert into segredos.obras (conquista_id, parte, id_na_fonte, temporada)
  select id, 1, 'tmdb-serie-990000001', 2 from segredos.conquistas where codigo = 'teste-noite';
update segredos.conquistas set ativa = true where codigo = 'teste-farol';

-- A Ana começa Ilha de Vidro em T1 E5, com temporadas de 10, 8 e 6 episódios, e conclui o livro e o filme.
create function pg_temp.recomecar() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = pg_temp.ana();
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, temporada, episodio, episodios_por_temporada)
    values (pg_temp.ana(), 'tmdb-serie-990000001', 'serie', 'Ilha de Vidro', 'em_andamento', 1, 5, '{10,8,6}');
  alter table public.itens_do_backlog enable trigger user;
  delete from public.descobertas where usuario_id = pg_temp.ana();
  delete from public.sessoes where usuario_id = pg_temp.ana();
  delete from public.temporadas_terminadas where usuario_id = pg_temp.ana();
  delete from public.eventos_de_xp where usuario_id = pg_temp.ana();
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status) values
    (pg_temp.ana(), 'ol-OL990000004W', 'livro', 'Vidro', 'concluido'),
    (pg_temp.ana(), 'tmdb-filme-990000007', 'filme', 'Céu de Vidro', 'concluido');
end;
$$;

-- A Ana muda a série como o app faz: entrando como ela.
create function pg_temp.mudar(mudancas jsonb) returns jsonb language plpgsql as $$
declare
  resultado jsonb;
begin
  perform pg_temp.entrar_como('ana@teste.quest');
  resultado := public.mudar_item('tmdb-serie-990000001', mudancas);
  perform set_config('role', 'postgres', true);
  return resultado;
end;
$$;

create function pg_temp.da_ana() returns text[] language sql as $$
  select coalesce(array_agg(nome order by nome), '{}') from public.descobertas where usuario_id = pg_temp.ana()
$$;

create function pg_temp.recomecar_e_mudar(mudancas jsonb) returns text[] language plpgsql as $$
begin
  perform pg_temp.recomecar();
  perform pg_temp.mudar(mudancas);
  return pg_temp.da_ana();
end;
$$;

-- ---------- Uma temporada conta sem a série inteira ----------

select is(pg_temp.recomecar_e_mudar(mudancas::jsonb), esperado::text[], cenario)
  from (values
    (1, '{"temporada": 2, "episodio": 7}', '{}', 'em T2 E7, o penúltimo, nada acontece'),
    (2, '{"temporada": 2, "episodio": 8}', '{O Último Farol}', 'em T2 E8, o último, a temporada 2 terminou'),
    (3, '{"temporada": 3, "episodio": 1}', '{O Último Farol}', 'em T3 E1, a temporada 2 ficou para trás'),
    (4, '{"status": "concluido"}', '{O Último Farol}', 'concluir a série termina todas')
  ) as casos (ordem, mudancas, esperado, cenario)
 order by ordem;

select is(
  (select obras from public.descobertas where usuario_id = pg_temp.ana()),
  '[{"id": "tmdb-serie-990000001", "midia": "serie", "titulo": "Ilha de Vidro", "temporada": 2},
    {"id": "ol-OL990000004W", "midia": "livro", "titulo": "Vidro"},
    {"id": "tmdb-filme-990000007", "midia": "filme", "titulo": "Céu de Vidro"}]'::jsonb,
  'a descoberta diz qual temporada, e só da série');

-- ---------- O que a gravação devolve ----------

select pg_temp.recomecar();
create temporary table resposta as select pg_temp.mudar('{"temporada": 2, "episodio": 8}') as r;
select is((select (r ->> 'depois')::int - (r ->> 'antes')::int from resposta), 5000, 'o progresso devolve o XP da descoberta, e só ele');
select is((select r #>> '{descobertas,0,nome}' from resposta), 'O Último Farol', 'e qual foi');

-- ---------- Voltar e terminar de novo ----------

select is(pg_temp.mudar('{"temporada": 2, "episodio": 7}') -> 'eventos', '[]', 'voltar um episódio não mexe no XP');
select is(pg_temp.da_ana(), '{O Último Farol}', 'e a descoberta continua');
select is(pg_temp.mudar('{"temporada": 2, "episodio": 8}') -> 'descobertas', '[]', 'terminar de novo não descobre outra vez');

-- ---------- A última obra chega depois ----------

create function pg_temp.sem_o_filme() returns void language sql as $$
  select pg_temp.recomecar();
  delete from public.itens_do_backlog where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000007';
$$;
create function pg_temp.concluir_o_filme() returns text[] language plpgsql as $$
begin
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
    values (pg_temp.ana(), 'tmdb-filme-990000007', 'filme', 'Céu de Vidro', 'concluido');
  return pg_temp.da_ana();
end;
$$;

select pg_temp.sem_o_filme();
select pg_temp.mudar('{"temporada": 2, "episodio": 8}');
select is(pg_temp.da_ana(), '{}', 'sem o filme, terminar a temporada ainda não descobre');
select is(pg_temp.concluir_o_filme(), '{O Último Farol}', 'o filme chega depois e completa');

select pg_temp.sem_o_filme();
select pg_temp.mudar('{"temporada": 2, "episodio": 8}');
select pg_temp.mudar('{"temporada": 2, "episodio": 7}');
select is(pg_temp.concluir_o_filme(), '{}', 'quem voltou para T2 E7 não tem a temporada');

select pg_temp.sem_o_filme();
select pg_temp.mudar('{"temporada": 2, "episodio": 8}');
select pg_temp.mudar('{"status": "abandonado"}');
select is(pg_temp.concluir_o_filme(), '{O Último Farol}', 'abandonar a série depois não desfaz a temporada que terminou');

-- ---------- Só de quem terminou ----------

select pg_temp.sem_o_filme();
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, temporada, episodio, episodios_por_temporada)
  values ('b0b0b0b0-0000-4000-8000-00000000000b', 'tmdb-serie-990000001', 'serie', 'Ilha de Vidro', 'em_andamento', 3, 6, '{10,8,6}');
select is(pg_temp.concluir_o_filme(), '{}', 'a temporada que o Bruno terminou não conta para a Ana');

delete from public.itens_do_backlog where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b';

-- ---------- O dia em que cada temporada terminou ----------

select is_empty(
  $$ select papel from unnest(array['anon', 'authenticated']) papel
      where has_table_privilege(papel, 'public.temporadas_terminadas', 'select, insert, update, delete, truncate') $$,
  'ninguém do app lê nem grava os dias das temporadas');
select ok((select relrowsecurity from pg_class where oid = 'public.temporadas_terminadas'::regclass), 'e a tabela tem o RLS ligado');

create function pg_temp.hoje() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create function pg_temp.terminadas() returns text language sql as $$
  select coalesce(string_agg(temporada || ' em ' || case dia when pg_temp.hoje() then 'hoje' else to_char(dia, 'DD/MM') end, ', ' order by temporada), '')
    from public.temporadas_terminadas where usuario_id = pg_temp.ana()
$$;

select pg_temp.recomecar();
select pg_temp.mudar('{"temporada": 1, "episodio": 9}');
select is(pg_temp.terminadas(), '', 'em T1 E9, nenhuma terminou');
select pg_temp.mudar('{"temporada": 3, "episodio": 1}');
select is(pg_temp.terminadas(), '1 em hoje, 2 em hoje', 'ir para T3 E1 termina a 1 e a 2 hoje');
select results_eq(
  $$ select em, fuso from public.temporadas_terminadas where usuario_id = pg_temp.ana() and temporada = 2 $$,
  $$ values (now(), 'America/Sao_Paulo') $$, 'com o instante e o fuso de quem viu');
select pg_temp.mudar('{"temporada": 2, "episodio": 7}');
select is(pg_temp.terminadas(), '1 em hoje', 'voltar no mesmo dia esquece a 2');
update public.temporadas_terminadas set dia = '2026-05-10', em = '2026-05-10 15:00Z' where usuario_id = pg_temp.ana();
select pg_temp.mudar('{"temporada": 1, "episodio": 1}');
select pg_temp.mudar('{"temporada": 1, "episodio": 10}');
select is(pg_temp.terminadas(), '1 em 10/05', 'voltar outro dia e terminar de novo guarda a primeira vez');

-- ---------- Uma temporada no dia certo ----------

update segredos.conquistas set ativa = codigo in ('teste-noite', 'teste-serie') where lote = 'teste';

-- O progresso da Ana num instante escolhido: o mesmo que o gatilho faz, com o relógio injetado.
create function pg_temp.em(instante timestamptz, temporada_nova smallint, episodio_novo smallint) returns void language plpgsql as $$
declare
  antes integer;
  depois integer;
begin
  select segredos.temporadas_vistas(temporada, episodio, episodios_por_temporada) into antes
    from public.itens_do_backlog where usuario_id = pg_temp.ana() and midia = 'serie';
  alter table public.itens_do_backlog disable trigger user;
  update public.itens_do_backlog set temporada = temporada_nova, episodio = episodio_novo
   where usuario_id = pg_temp.ana() and midia = 'serie'
   returning segredos.temporadas_vistas(temporada, episodio, episodios_por_temporada) into depois;
  alter table public.itens_do_backlog enable trigger user;
  perform segredos.mudar_as_temporadas(pg_temp.ana(), 'tmdb-serie-990000001', antes, depois, instante);
end;
$$;
-- "12/08 20:00 T2 E8" e assim por diante, um passo por vez, em 2026 e no horário de São Paulo.
create function pg_temp.passos(variadic passos text[]) returns text[] language plpgsql as $$
declare
  passo text;
  p text[];
begin
  perform pg_temp.recomecar();
  foreach passo in array passos loop
    p := regexp_match(passo, '^(\d\d)/(\d\d) (\d\d:\d\d:\d\d) T(\d+) E(\d+)$');
    perform pg_temp.em((format('2026-%s-%s %s', p[2], p[1], p[3])::timestamp at time zone 'America/Sao_Paulo'), p[4]::smallint, p[5]::smallint);
  end loop;
  return pg_temp.da_ana();
end;
$$;

select is(pg_temp.passos('11/08 23:59:59 T2 E8'), '{}', 'às 23:59:59 do dia 11, ainda não');
select is(pg_temp.passos('12/08 00:00:00 T2 E8'), '{A Noite do Vidro}', 'à meia-noite do dia 12, descobre');
select is(pg_temp.passos('12/08 23:59:59 T2 E8'), '{A Noite do Vidro}', 'no último segundo do dia 12, também, e uma temporada não vale por "qualquer série"');
select is(pg_temp.passos('13/08 00:00:00 T2 E8'), '{}', 'à meia-noite do dia 13, não mais');
select is(pg_temp.passos('12/08 20:00:00 T1 E10'), '{}', 'terminar outra temporada no dia 12 não vale');
select is(pg_temp.passos('10/05 20:00:00 T2 E8', '12/08 20:00:00 T3 E6'), '{}', 'a 2 terminou em maio: terminar a 3 no dia 12 não vale por ela');
select is(pg_temp.passos('10/05 20:00:00 T2 E8', '12/08 20:00:00 T2 E7', '12/08 20:01:00 T2 E8'), '{}', 'voltar e terminar de novo no dia 12 não vale');
select is(pg_temp.passos('11/08 20:00:00 T2 E8', '11/08 20:01:00 T2 E7', '12/08 20:00:00 T2 E8'), '{A Noite do Vidro}', 'um toque sem querer, desfeito no mesmo dia, é esquecido');
select is(pg_temp.passos('11/08 20:00:00 T2 E8', '12/08 19:00:00 T2 E7', '12/08 20:00:00 T2 E8'), '{}', 'desfeito só no dia seguinte, não');

select pg_temp.passos('12/08 20:00:00 T2 E8');
select is(
  (select obras from public.descobertas where usuario_id = pg_temp.ana()),
  '[{"id": "tmdb-serie-990000001", "midia": "serie", "titulo": "Ilha de Vidro", "temporada": 2}]'::jsonb,
  'e o detalhe diz a temporada');

-- ---------- A série inteira também vale ----------

select pg_temp.recomecar();
alter table public.itens_do_backlog disable trigger user;
update public.itens_do_backlog set status = 'concluido' where usuario_id = pg_temp.ana() and midia = 'serie';
alter table public.itens_do_backlog enable trigger user;
select segredos.registrar_conclusao(pg_temp.ana(), 'tmdb-serie-990000001', 'serie', '2026-08-12 20:00-03');
select is(pg_temp.da_ana(), '{A Noite do Vidro,Noite de Série}', 'concluir a série no dia 12 vale pela temporada e pela série');
select is(
  (select obras from public.descobertas where usuario_id = pg_temp.ana() and nome = 'Noite de Série'),
  '[{"id": "tmdb-serie-990000001", "midia": "serie", "titulo": "Ilha de Vidro"}]'::jsonb,
  'e a que pede a série não fala em temporada');

select pg_temp.recomecar();
alter table public.itens_do_backlog disable trigger user;
update public.itens_do_backlog set status = 'concluido' where usuario_id = pg_temp.ana() and midia = 'serie';
alter table public.itens_do_backlog enable trigger user;
select segredos.registrar_conclusao(pg_temp.ana(), 'tmdb-serie-990000001', 'serie', '2026-05-10 20:00-03');
select segredos.registrar_de_novo(pg_temp.ana(), 'tmdb-serie-990000001', '2026-08-12 20:00-03');
select is(pg_temp.da_ana(), '{A Noite do Vidro,Noite de Série}', 'e ver a série de novo no dia 12, também');

-- ---------- O que já tinha sido terminado ----------

-- A Ana está em T3 E1. O histórico: T1 E9 em 01/05, T2 E1 em 10/05, T2 E8 em 12/08 às 03h00 UTC (já
-- dia 12 em São Paulo), voltou para T2 E5 e chegou a T3 E1 em 20/08.
create function pg_temp.historico() returns void language plpgsql as $$
begin
  perform pg_temp.recomecar();
  perform pg_temp.em('2026-08-20 20:00-03', 3::smallint, 1::smallint);
  delete from public.temporadas_terminadas where usuario_id = pg_temp.ana();
  delete from public.eventos_de_progresso where usuario_id = pg_temp.ana();
  insert into public.eventos_de_progresso (usuario_id, id_na_fonte, unidade, quantidade, criado_em) values
    (pg_temp.ana(), 'tmdb-serie-990000001', 'episodio', 9, '2026-05-01 20:00-03'),
    (pg_temp.ana(), 'tmdb-serie-990000001', 'episodio', 2, '2026-05-10 20:00-03'),
    (pg_temp.ana(), 'tmdb-serie-990000001', 'episodio', 7, '2026-08-12 03:00Z'),
    (pg_temp.ana(), 'tmdb-serie-990000001', 'episodio', -3, '2026-08-13 20:00-03'),
    (pg_temp.ana(), 'tmdb-serie-990000001', 'episodio', 4, '2026-08-20 20:00-03');
end;
$$;

select pg_temp.historico();
select segredos.registrar_as_temporadas_de_antes();
select is(pg_temp.terminadas(), '1 em 10/05, 2 em 12/08', 'cada temporada entra no dia em que o progresso passou por ela da primeira vez');
select is(pg_temp.da_ana(), '{}', 'sem descobrir nada: isso fica para quando o histórico contar');
select segredos.registrar_as_temporadas_de_antes();
select is(pg_temp.terminadas(), '1 em 10/05, 2 em 12/08', 'e rodar de novo não repete');

select * from finish();
rollback;
