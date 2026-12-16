-- O resultado de uma ação (QL-06, "O XP é só o desta ação"): mudar um item pela função mudar_item
-- devolve o XP de antes, o de depois e só o que aquela gravação deu, na ordem em que entrou. O que
-- outra aba ganhou no mesmo instante fica no XP de antes.
-- Tudo aqui é inventado: as obras, as conquistas e os ids.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

select has_function('public', 'mudar_item', array['text', 'jsonb'], 'mudar um item tem uma função que devolve o resultado');
select function_privs_are('public', 'mudar_item', array['text', 'jsonb'], 'authenticated', array['EXECUTE'], 'quem entrou chama');
select function_privs_are('public', 'mudar_item', array['text', 'jsonb'], 'anon', array[]::text[], 'quem não entrou não chama');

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

-- As dez conquistas antigas já desbloqueadas, para os números daqui serem só os da ação.
insert into public.conquistas (usuario_id, conquista, desbloqueada_em)
  select conta.id, antiga, now()
    from auth.users conta
   cross join unnest(array['primeiro-passo', 'maratonista', 'cinefilo-1', 'seriador-1', 'leitor-1', 'zerador-1',
                           'multiverso', 'critico', 'missao-cumprida', 'desapego']) as antiga
   where conta.email in ('ana@teste.quest', 'bruno@teste.quest');

-- Uma conquista de teste: os dois faróis.
update segredos.conquistas set ativa = false;
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes) values
  ('teste-farois', 9002, 'teste', 'Dois Faróis', 'Um pisca. O outro responde.', 'incomum', 1000, 'combinacao', 2);
insert into segredos.obras (conquista_id, parte, id_na_fonte)
  select id, parte, item from segredos.conquistas, (values (1, 'tmdb-filme-990000001'), (2, 'tmdb-filme-990000003')) as farois (parte, item)
   where codigo = 'teste-farois';
update segredos.conquistas set ativa = true where codigo = 'teste-farois';

select pg_temp.entrar_como('ana@teste.quest');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values
  ('tmdb-filme-990000001', 'filme', 'Farol de Zinco'),
  ('tmdb-filme-990000003', 'filme', 'Farol de Sal'),
  ('tmdb-filme-990000008', 'filme', 'Um Filme Qualquer'),
  ('ol-OL990000004W', 'livro', 'Vidro');

-- ---------- O que cada mudança dá ----------

select is(
  public.mudar_item('tmdb-filme-990000001', '{"status": "concluido"}'),
  '{"antes": 0, "depois": 500, "eventos": [{"motivo": "conclusao", "xp": 500, "origem": "tmdb-filme-990000001"}], "descobertas": []}',
  'concluir um filme devolve os 500 XP dele');
select is(
  public.mudar_item('tmdb-filme-990000001', '{"nota": 9}'),
  '{"antes": 500, "depois": 700, "eventos": [{"motivo": "nota", "xp": 200, "origem": "tmdb-filme-990000001"}], "descobertas": []}',
  'a primeira nota devolve só os 200 XP dela');
select is(
  public.mudar_item('tmdb-filme-990000001', '{"nota": 7}'),
  '{"antes": 700, "depois": 700, "eventos": [], "descobertas": []}', 'trocar a nota não dá nada');
select is(
  public.mudar_item('tmdb-filme-990000001', '{"favorito": true}'),
  '{"antes": 700, "depois": 700, "eventos": [], "descobertas": []}', 'nem marcar como favorito');
select results_eq(
  $$ select status, nota, favorito from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-990000001' $$,
  $$ values ('concluido', 7::smallint, true) $$, 'cada mudança grava só o que veio nela');

select is(
  public.mudar_item('tmdb-filme-990000001', '{"status": "em_andamento"}') - 'descobertas',
  '{"antes": 700, "depois": 0, "eventos": [{"motivo": "conclusao", "xp": -500, "origem": "tmdb-filme-990000001"},
                                           {"motivo": "nota", "xp": -200, "origem": "tmdb-filme-990000001"}]}',
  'desmarcar devolve o que saiu');

-- O progresso: vários campos juntos, uma lista e um campo que volta a ficar vazio.
select is(
  public.mudar_item('ol-OL990000004W', '{"status": "em_andamento", "total_de_paginas": 300}') -> 'eventos', '[]', 'começar um livro não dá XP');
select public.mudar_item('ol-OL990000004W', '{"pagina": 120}');
select results_eq(
  $$ select status, pagina, total_de_paginas from public.itens_do_backlog where id_na_fonte = 'ol-OL990000004W' $$,
  $$ values ('em_andamento', 120::smallint, 300::smallint) $$, 'a página entra, e o resto fica como estava');
select public.mudar_item('ol-OL990000004W', '{"pagina": null}');
select is((select pagina from public.itens_do_backlog where id_na_fonte = 'ol-OL990000004W'), null::smallint, 'um campo pode voltar a ficar vazio');
insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-serie-990000001', 'serie', 'Ilha de Vidro');
select public.mudar_item('tmdb-serie-990000001', '{"status": "em_andamento", "temporada": 2, "episodio": 3, "episodios_por_temporada": [10, 8]}');
select results_eq(
  $$ select temporada, episodio, episodios_por_temporada from public.itens_do_backlog where id_na_fonte = 'tmdb-serie-990000001' $$,
  $$ values (2::smallint, 3::smallint, '{10,8}'::smallint[]) $$, 'a lista de episódios entra junto');

-- ---------- A descoberta, a quest e a meta ----------

select public.mudar_item('tmdb-filme-990000001', '{"status": "concluido"}');
create temporary table resultado (valor jsonb);
grant all on resultado to authenticated;
select public.criar_side_quest('filme', 1, 7);
select public.criar_meta_anual('filme', 2, extract(year from now() at time zone 'America/Sao_Paulo')::integer);
insert into resultado select public.mudar_item('tmdb-filme-990000003', '{"status": "concluido"}');

select is(
  (select jsonb_path_query_array(valor, '$.eventos[*].motivo') from resultado),
  '["conclusao", "meta", "quest", "descoberta"]', 'a conclusão vem primeiro, e a descoberta, por último');
select is(
  (select jsonb_path_query_array(valor, '$.eventos[*].xp') from resultado), '[500, 500, 250, 1000]', 'cada parcela com o valor dela');
select is((select valor -> 'antes' from resultado), '500', 'o XP de antes');
select is((select valor -> 'depois' from resultado), '2750', 'e o de depois, com tudo');
select is(
  (select valor #>> '{eventos,2,origem}' from resultado), (select id::text from public.side_quests), 'a quest diz qual é');
select is(
  (select valor #> '{descobertas,0}' from resultado),
  (select jsonb_build_object('id', id, 'nome', 'Dois Faróis', 'frase', 'Um pisca. O outro responde.', 'raridade', 'incomum', 'xp', 1000,
     'obras', '[{"id": "tmdb-filme-990000001", "midia": "filme", "titulo": "Farol de Zinco"},
                {"id": "tmdb-filme-990000003", "midia": "filme", "titulo": "Farol de Sal"}]'::jsonb) from public.descobertas),
  'a descoberta vem com o que a telinha mostra, e mais nada');
select is((select jsonb_array_length(valor -> 'descobertas') from resultado), 1, 'e só a que esta ação descobriu');
select is(
  public.mudar_item('tmdb-filme-990000003', '{"nota": 8}') -> 'descobertas', '[]', 'a ação seguinte não conta a descoberta de novo');

-- ---------- Outra aba, no mesmo instante ----------

reset role;
-- No meio da gravação da Ana, outra aba dela ganha 2.000 XP: um evento de outra transação.
create function pg_temp.outra_aba() returns trigger language plpgsql security definer as $$
begin
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, transacao)
    values (new.usuario_id, 'igdb-990000001', 'conclusao', 2000, '3');
  return null;
end;
$$;
create trigger outra_aba after update on public.itens_do_backlog for each row execute function pg_temp.outra_aba();
select pg_temp.entrar_como('ana@teste.quest');
select is(
  public.mudar_item('tmdb-filme-990000008', '{"status": "concluido"}'),
  '{"antes": 4950, "depois": 5450, "eventos": [{"motivo": "conclusao", "xp": 500, "origem": "tmdb-filme-990000008"}], "descobertas": []}',
  'os 2.000 XP da outra aba ficam no XP de antes, e não no desta ação');
reset role;
drop trigger outra_aba on public.itens_do_backlog;

-- ---------- O que a função recusa ----------

select pg_temp.entrar_como('ana@teste.quest');
select is(public.mudar_item('tmdb-filme-990000099', '{"status": "concluido"}'), null, 'um item que não está no backlog não devolve nada');
select throws_ok(
  $$ select public.mudar_item('ol-OL990000004W', '{"status": "quero", "pagina": 10}') $$, '23514', null,
  'as regras do backlog continuam valendo');
select throws_ok($$ select public.mudar_item('ol-OL990000004W', '{}') $$, '22023', null, 'uma mudança vazia é um erro');
select throws_ok(
  $$ select public.mudar_item('ol-OL990000004W', '{"usuario_id": "b0b0b0b0-0000-4000-8000-00000000000b"}') $$, '42501', null,
  'ninguém passa um item para outra conta');
select throws_ok(
  $$ select public.mudar_item('ol-OL990000004W', '{"status = ''concluido'', nota": 10}') $$, '42703', null,
  'o nome de um campo não vira comando');
reset role;

select pg_temp.entrar_como('bruno@teste.quest');
select is(public.mudar_item('tmdb-filme-990000008', '{"status": "em_andamento"}'), null, 'o Bruno não muda o item da Ana');
reset role;
select is(
  (select status from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and id_na_fonte = 'tmdb-filme-990000008'),
  'concluido', 'que continua como estava');
select is(
  (select count(*) from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and transacao is null), 0::bigint,
  'todo evento novo guarda a gravação que o criou');

select * from finish();
rollback;
