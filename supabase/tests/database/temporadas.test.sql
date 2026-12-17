-- As temporadas nas conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): terminar
-- uma temporada, pelo progresso, conta sem a série inteira.
-- Tudo aqui é inventado: as obras, as conquistas, as datas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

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

select * from finish();
rollback;
