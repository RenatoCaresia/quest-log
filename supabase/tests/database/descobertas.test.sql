-- As conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): o banco guarda o catálogo
-- numa área que ninguém lê de fora, registra cada sessão com o dia de quem viu e, junto com a
-- conclusão que completou uma regra, grava a descoberta e o XP dela, uma vez só.
-- Tudo aqui é inventado: as obras, as conquistas, as datas e os ids. O catálogo verdadeiro é privado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(135);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

-- ---------- A área privada ----------

select has_schema('segredos', 'o catálogo tem uma área só dele');
select has_table('segredos', 'conquistas', 'o catálogo fica na área privada');
select has_table('segredos', 'obras', 'as obras de cada conquista ficam na área privada');
select has_table('public', 'sessoes', 'cada sessão de cada pessoa tem uma tabela');
select has_table('public', 'descobertas', 'cada descoberta de cada pessoa tem uma tabela');

select schema_privs_are('segredos', 'authenticated', array[]::text[], 'quem entrou não tem acesso à área privada');
select schema_privs_are('segredos', 'anon', array[]::text[], 'quem não entrou não tem acesso à área privada');
select is_empty(
  $$ select c.relname from pg_class c where c.relnamespace = 'segredos'::regnamespace and c.relkind = 'r' and not c.relrowsecurity $$,
  'toda tabela da área privada tem o RLS ligado');
select is_empty(
  $$ select c.relname, papel from pg_class c cross join unnest(array['anon', 'authenticated']) papel
      where c.relnamespace = 'segredos'::regnamespace and c.relkind = 'r'
        and has_table_privilege(papel, c.oid, 'select, insert, update, delete, truncate') $$,
  'ninguém do app tem permissão nas tabelas da área privada');
select is_empty(
  $$ select p.proname, papel from pg_proc p cross join unnest(array['anon', 'authenticated']) papel
      where p.pronamespace = 'segredos'::regnamespace and has_function_privilege(papel, p.oid, 'execute') $$,
  'ninguém do app chama as funções da área privada');

-- ---------- A preparação ----------

-- Se o banco local tiver um catálogo, ele não entra nos testes.
update segredos.conquistas set ativa = false;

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

-- As obras inventadas, com o id que cada uma teria na fonte.
create temporary table obras (nome text primary key, id_na_fonte text, midia text, titulo text);
grant select on obras to authenticated;
insert into obras values
  ('zinco', 'tmdb-filme-990000001', 'filme', 'Farol de Zinco'),
  ('zinco-restaurado', 'tmdb-filme-990000002', 'filme', 'Farol de Zinco'),
  ('sal', 'tmdb-filme-990000003', 'filme', 'Farol de Sal'),
  ('sal-grosso', 'tmdb-filme-990000004', 'filme', 'Farol de Sal Grosso'),
  ('norte', 'tmdb-filme-990000005', 'filme', 'Porta Norte'),
  ('sul', 'ol-OL990000001W', 'livro', 'Porta Sul'),
  ('sul-de-bolso', 'ol-OL990000002W', 'livro', 'Porta Sul, edição de bolso'),
  ('leste', 'igdb-990000001', 'jogo', 'Porta Leste'),
  ('mare-livro', 'ol-OL990000003W', 'livro', 'Maré'),
  ('mare-filme', 'tmdb-filme-990000006', 'filme', 'Maré'),
  ('ilha', 'tmdb-serie-990000001', 'serie', 'Ilha de Vidro'),
  ('vidro', 'ol-OL990000004W', 'livro', 'Vidro'),
  ('ceu', 'tmdb-filme-990000007', 'filme', 'Céu de Vidro'),
  ('avulso', 'tmdb-filme-990000008', 'filme', 'Um Filme Qualquer');

-- O catálogo de teste, ainda desligado.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes) values
  ('teste-luz', 9001, 'teste', 'Luz Acesa', 'Era pra ser só mais uma noite de agosto.', 'incomum', 500, 'data', 0, 'filme', 12, 8),
  ('teste-farois', 9002, 'teste', 'Dois Faróis', 'Um pisca. O outro responde.', 'incomum', 1000, 'combinacao', 2, null, null, null),
  ('teste-portas', 9003, 'teste', 'Três Portas', 'Você bateu nas três. Alguém abriu por dentro.', 'rara', 1500, 'combinacao', 3, null, null, null),
  ('teste-mare', 9004, 'teste', 'Maré Cheia', 'A água subiu até a última página.', 'epica', 2500, 'combinacao', 2, null, null, null),
  ('teste-farol', 9005, 'teste', 'O Último Farol', 'Alguém deixou a luz acesa pra você voltar.', 'lendaria', 5000, 'combinacao', 3, null, null, null);

create function pg_temp.parte(codigo_da_conquista text, numero integer, variadic nomes text[]) returns void language sql as $$
  insert into segredos.obras (conquista_id, parte, id_na_fonte)
  select conquista.id, numero, obra.id_na_fonte
    from segredos.conquistas conquista join obras obra on obra.nome = any (nomes)
   where conquista.codigo = codigo_da_conquista
$$;
select pg_temp.parte('teste-farois', 1, 'zinco');
select pg_temp.parte('teste-farois', 2, 'sal');
select pg_temp.parte('teste-portas', 1, 'norte');
select pg_temp.parte('teste-portas', 2, 'sul', 'sul-de-bolso');
select pg_temp.parte('teste-portas', 3, 'leste');
select pg_temp.parte('teste-mare', 1, 'mare-livro');
select pg_temp.parte('teste-mare', 2, 'mare-filme');
select pg_temp.parte('teste-farol', 1, 'ilha');
select pg_temp.parte('teste-farol', 2, 'vidro');
select pg_temp.parte('teste-farol', 3, 'ceu');

-- Adiciona a obra, se ela não está no backlog, e muda o status, como o app faz: entrando como a pessoa.
create function pg_temp.mudar(email text, nome_da_obra text, variadic status_novos text[] default '{}') returns void language plpgsql as $$
declare
  obra obras;
  para text;
begin
  select * into strict obra from obras where nome = nome_da_obra;
  perform pg_temp.entrar_como(email);
  insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values (obra.id_na_fonte, obra.midia, obra.titulo)
    on conflict do nothing;
  foreach para in array status_novos loop
    update public.itens_do_backlog set status = para where id_na_fonte = obra.id_na_fonte;
  end loop;
  perform set_config('role', 'postgres', true);
end;
$$;

create function pg_temp.concluir(variadic nomes text[]) returns void language plpgsql as $$
declare
  nome text;
begin
  foreach nome in array nomes loop
    perform pg_temp.mudar('ana@teste.quest', nome, 'concluido');
  end loop;
end;
$$;

create function pg_temp.tirar(nome_da_obra text) returns void language plpgsql as $$
begin
  perform pg_temp.entrar_como('ana@teste.quest');
  delete from public.itens_do_backlog where id_na_fonte = (select id_na_fonte from obras where nome = nome_da_obra);
  perform set_config('role', 'postgres', true);
end;
$$;

-- Apaga o que a Ana tem, sem passar pelas regras.
create function pg_temp.recomecar() returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = pg_temp.ana();
  alter table public.itens_do_backlog enable trigger user;
  delete from public.descobertas where usuario_id = pg_temp.ana();
  delete from public.sessoes where usuario_id = pg_temp.ana();
  delete from public.conquistas where usuario_id = pg_temp.ana();
  delete from public.eventos_de_xp where usuario_id = pg_temp.ana();
  delete from public.contas where usuario_id = pg_temp.ana();
end;
$$;

-- A Ana conclui a obra num instante escolhido: o mesmo que o gatilho faz, com o relógio injetado.
create function pg_temp.concluir_em(nome_da_obra text, instante timestamptz) returns void language plpgsql as $$
declare
  obra obras;
begin
  select * into strict obra from obras where nome = nome_da_obra;
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde)
    values (pg_temp.ana(), obra.id_na_fonte, obra.midia, obra.titulo, 'concluido', instante)
    on conflict (usuario_id, id_na_fonte) do update set status = 'concluido', status_desde = instante;
  alter table public.itens_do_backlog enable trigger user;
  perform segredos.registrar_conclusao(pg_temp.ana(), obra.id_na_fonte, obra.midia, instante);
end;
$$;

create function pg_temp.da_ana() returns text[] language sql as $$
  select coalesce(array_agg(nome order by nome), '{}') from public.descobertas where usuario_id = pg_temp.ana()
$$;

create function pg_temp.xp_das_descobertas() returns bigint language sql as $$
  select coalesce(sum(xp), 0) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo = 'descoberta'
$$;

-- ---------- O catálogo confere o que entra ----------

select is((select count(*) from segredos.conquistas where lote = 'teste' and ativa), 0::bigint, 'toda conquista entra desligada');

select lives_ok(
  format($$ insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
            values ('vale-%1$s-%2$s', %3$s, 'teste', 'Nome', 'Frase', %1$L, %2$s, 'combinacao', 1) $$, raridade, xp, 9100 + ordem),
  format('%s vale %s XP', raridade, xp))
  from (values ('incomum', 500, 1), ('incomum', 1000, 2), ('rara', 1500, 3), ('epica', 2500, 4), ('lendaria', 5000, 5)) as casos (raridade, xp, ordem)
 order by ordem;

select throws_ok(
  format($$ insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
            values ('nao-vale', 9200, 'teste', 'Nome', 'Frase', %L, %s, 'combinacao', 1) $$, raridade, xp),
  '23514', null, format('%s não vale %s XP', raridade, xp))
  from (values ('incomum', 1500, 1), ('rara', 1000, 2), ('epica', 5000, 3), ('lendaria', 2500, 4), ('comum', 500, 5)) as casos (raridade, xp, ordem)
 order by ordem;

create function pg_temp.regra(regra text, partes integer, midia text, dia integer, mes integer) returns text language sql as $$
  select format($f$ insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes)
                    values ('regra', 9300, 'teste', 'Nome', 'Frase', 'rara', 1500, %L, %s, %L, %L, %L) $f$, regra, partes, midia, dia, mes)
$$;
select throws_ok(pg_temp.regra('combinacao', 0, null, null, null), '23514', null, 'uma combinação pede pelo menos uma parte');
select throws_ok(pg_temp.regra('combinacao', 2, null, 12, 8), '23514', null, 'uma combinação não tem dia');
select throws_ok(pg_temp.regra('data', 0, 'filme', 12, null), '23514', null, 'uma data pede o dia e o mês');
select throws_ok(pg_temp.regra('data', 0, null, 12, 8), '23514', null, 'uma data pede a mídia ou as obras');
select throws_ok(pg_temp.regra('data', 1, 'filme', 12, 8), '23514', null, 'uma data não pede a mídia e as obras ao mesmo tempo');
select throws_ok(pg_temp.regra('data', 0, 'filme', 30, 2), '22008', null, '30 de fevereiro não existe');
select lives_ok(pg_temp.regra('data', 0, 'filme', 29, 2), '29 de fevereiro existe');
select throws_ok(pg_temp.regra('texto-livre', 1, null, null, null), '23514', null, 'só entram as regras que o motor conhece');

select throws_ok(
  $$ select pg_temp.parte('teste-farois', 2, 'zinco') $$, '23505', null,
  'a mesma obra não vale por duas partes');
select throws_ok(
  $$ insert into segredos.obras (conquista_id, parte, id_na_fonte) select id, 2, 'farol de sal' from segredos.conquistas where codigo = 'teste-farois' $$,
  '23514', null, 'um título não é um id da fonte');
select throws_ok(
  $$ insert into segredos.obras (conquista_id, parte, id_na_fonte) select id, 3, 'tmdb-filme-990000009' from segredos.conquistas where codigo = 'teste-farois';
     update segredos.conquistas set ativa = true where codigo = 'teste-farois' $$,
  '23514', null, 'com uma parte além das pedidas, a conquista não liga');
select throws_ok(
  $$ update segredos.conquistas set ativa = true where codigo = 'vale-rara-1500' $$, '23514', null,
  'uma conquista sem as obras de todas as partes não liga');
select lives_ok(
  $$ update segredos.conquistas set ativa = true where codigo in ('teste-farois', 'teste-portas', 'teste-mare', 'teste-farol') $$,
  'com as obras de todas as partes, liga');

-- ---------- As sessões ----------

select pg_temp.mudar('ana@teste.quest', 'avulso', 'em_andamento', 'pausado', 'abandonado');
select is((select count(*) from public.sessoes where usuario_id = pg_temp.ana()), 0::bigint, 'começar, pausar e abandonar não são uma sessão');

select pg_temp.concluir('avulso');
select results_eq(
  $$ select id_na_fonte, de_novo, em, dia, fuso from public.sessoes where usuario_id = pg_temp.ana() $$,
  $$ values ('tmdb-filme-990000008', false, now(), (now() at time zone 'America/Sao_Paulo')::date, 'America/Sao_Paulo') $$,
  'concluir registra a sessão, com o dia e o fuso de quem viu');

select pg_temp.mudar('ana@teste.quest', 'avulso', 'em_andamento', 'concluido');
select is((select count(*) from public.sessoes where usuario_id = pg_temp.ana()), 1::bigint, 'desmarcar e concluir de novo não cria outra sessão');

select pg_temp.tirar('avulso');
select pg_temp.concluir('avulso');
select is((select count(*) from public.sessoes where usuario_id = pg_temp.ana()), 1::bigint, 'tirar, adicionar e concluir de novo também não');

select pg_temp.recomecar();
insert into public.contas (usuario_id, fuso) values (pg_temp.ana(), 'Asia/Tokyo');
select pg_temp.concluir_em('avulso', '2026-08-11 15:00Z');
select is((select dia from public.sessoes where usuario_id = pg_temp.ana()), date '2026-08-12', 'em Tóquio, 15h UTC já é o dia seguinte');
update public.contas set fuso = 'America/Sao_Paulo' where usuario_id = pg_temp.ana();
select is((select dia from public.sessoes where usuario_id = pg_temp.ana()), date '2026-08-12', 'mudar de fuso não reescreve o dia da sessão');

-- As conclusões de antes desta migration viram sessões, pela data do primeiro XP de conclusão.
select pg_temp.recomecar();
insert into public.contas (usuario_id, fuso) values (pg_temp.ana(), 'Asia/Tokyo');
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em) values
  (pg_temp.ana(), 'tmdb-filme-990000001', 'conclusao', 500, '2026-11-02 02:59Z'),
  (pg_temp.ana(), 'tmdb-filme-990000001', 'nota', 200, '2026-11-01 12:00Z'),
  (pg_temp.ana(), 'tmdb-filme-990000001', 'conclusao', -500, '2026-11-10 12:00Z'),
  (pg_temp.ana(), 'tmdb-filme-990000001', 'conclusao', 500, '2026-11-20 12:00Z'),
  (pg_temp.ana(), 'tmdb-filme-990000003', 'conclusao', 500, '2026-12-03 03:00Z');
select segredos.registrar_as_conclusoes_de_antes();
select segredos.registrar_as_conclusoes_de_antes();
select results_eq(
  $$ select id_na_fonte, em, dia, fuso from public.sessoes where usuario_id = pg_temp.ana() order by em $$,
  $$ values ('tmdb-filme-990000001', timestamptz '2026-11-02 02:59Z', date '2026-11-01', 'America/Sao_Paulo'),
            ('tmdb-filme-990000003', timestamptz '2026-12-03 03:00Z', date '2026-12-03', 'America/Sao_Paulo') $$,
  'as conclusões de antes entram uma vez cada, na primeira data, no dia de São Paulo');
select is(pg_temp.da_ana(), '{}', 'e, sozinhas, elas não descobrem nada');

-- ---------- Uma combinação ----------

select pg_temp.recomecar();
select pg_temp.concluir('zinco');
select is(pg_temp.da_ana(), '{}', 'com um farol só, nada acontece');

select pg_temp.mudar('ana@teste.quest', 'sal');
select is(pg_temp.da_ana(), '{}', 'adicionar o outro não completa');
select pg_temp.mudar('ana@teste.quest', 'sal', 'em_andamento');
select is(pg_temp.da_ana(), '{}', 'começar não completa');
select pg_temp.mudar('ana@teste.quest', 'sal', 'pausado');
select is(pg_temp.da_ana(), '{}', 'pausar não completa');
select pg_temp.mudar('ana@teste.quest', 'sal', 'abandonado');
select is(pg_temp.da_ana(), '{}', 'abandonar não completa');
update public.itens_do_backlog set favorito = true where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003';
select is(pg_temp.da_ana(), '{}', 'marcar como favorito não completa');
select pg_temp.concluir('sal-grosso');
select is(pg_temp.da_ana(), '{}', 'um filme de título parecido não completa');
select pg_temp.concluir('zinco-restaurado');
select is(pg_temp.da_ana(), '{}', 'outra edição do mesmo farol não completa');
select pg_temp.mudar('bruno@teste.quest', 'sal', 'concluido');
select is(pg_temp.da_ana(), '{}', 'o filme do Bruno não completa a da Ana');
select is((select count(*) from public.descobertas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), 0::bigint, 'nem o filme da Ana completa a do Bruno');

select pg_temp.concluir('sal');
select results_eq(
  $$ select nome, frase, raridade, xp, descoberta_em, obras from public.descobertas where usuario_id = pg_temp.ana() $$,
  $$ values ('Dois Faróis', 'Um pisca. O outro responde.', 'incomum', 1000, now(),
             '[{"id": "tmdb-filme-990000001", "midia": "filme", "titulo": "Farol de Zinco"},
               {"id": "tmdb-filme-990000003", "midia": "filme", "titulo": "Farol de Sal"}]'::jsonb) $$,
  'concluir o outro descobre Dois Faróis, com a frase, a data e as duas obras');
select results_eq(
  $$ select evento.xp, evento.criado_em from public.eventos_de_xp evento join public.descobertas descoberta on descoberta.id::text = evento.id_na_fonte
      where evento.usuario_id = pg_temp.ana() and evento.motivo = 'descoberta' $$,
  $$ values (1000, now()) $$, 'e o XP dela entra no extrato, ligado à descoberta');

-- Três Portas, nas seis ordens possíveis.
create function pg_temp.na_ordem(variadic nomes text[]) returns text language plpgsql as $$
begin
  perform pg_temp.recomecar();
  perform pg_temp.concluir(variadic nomes[1:2]);
  if pg_temp.da_ana() <> '{}' then
    return 'descobriu antes da hora';
  end if;
  perform pg_temp.concluir(nomes[3]);
  return array_to_string(pg_temp.da_ana(), ', ');
end;
$$;
select is(pg_temp.na_ordem(a, b, c), 'Três Portas', format('%s, %s e %s: só a última descobre', a, b, c))
  from (values ('norte', 'sul', 'leste'), ('norte', 'leste', 'sul'), ('sul', 'norte', 'leste'),
               ('sul', 'leste', 'norte'), ('leste', 'norte', 'sul'), ('leste', 'sul', 'norte')) as ordens (a, b, c);
select is(pg_temp.xp_das_descobertas(), 1500::bigint, 'uma Rara de três mídias dá 1.500 XP');
select is(
  (select array_agg(obra ->> 'titulo' order by posicao) from public.descobertas, jsonb_array_elements(obras) with ordinality as lista (obra, posicao) where usuario_id = pg_temp.ana()),
  array['Porta Norte', 'Porta Sul', 'Porta Leste'], 'e mostra as obras na ordem da conquista, e não na que foram vistas');

-- Uma edição equivalente vale pela obra, e duas edições contam uma vez.
select pg_temp.recomecar();
select pg_temp.concluir('sul', 'sul-de-bolso', 'norte');
select is(pg_temp.da_ana(), '{}', 'duas edições do mesmo livro contam uma vez');
select pg_temp.recomecar();
select pg_temp.concluir('norte', 'leste', 'sul-de-bolso');
select is(
  (select obras -> 1 ->> 'titulo' from public.descobertas where usuario_id = pg_temp.ana()),
  'Porta Sul, edição de bolso', 'uma edição equivalente completa, e o detalhe mostra a que a Ana leu');

-- Vale o que está concluído agora.
select pg_temp.recomecar();
select pg_temp.concluir('zinco');
select pg_temp.mudar('ana@teste.quest', 'zinco', 'em_andamento');
select pg_temp.concluir('sal');
select is(pg_temp.da_ana(), '{}', 'uma obra desmarcada não conta');
select pg_temp.concluir('zinco');
select is(pg_temp.da_ana(), array['Dois Faróis'], 'concluir de novo a que faltava completa');
select pg_temp.recomecar();
select pg_temp.concluir('zinco');
select pg_temp.tirar('zinco');
select pg_temp.concluir('sal');
select is(pg_temp.da_ana(), '{}', 'uma obra tirada do backlog não conta');

-- A Épica e a Lendária.
select pg_temp.recomecar();
select pg_temp.concluir('mare-livro', 'mare-filme');
select results_eq(
  $$ select nome, raridade, pg_temp.xp_das_descobertas() from public.descobertas where usuario_id = pg_temp.ana() $$,
  $$ values ('Maré Cheia', 'epica', 2500::bigint) $$, 'a Épica dá 2.500 XP');
select pg_temp.recomecar();
select pg_temp.concluir('ilha', 'vidro', 'ceu');
select results_eq(
  $$ select nome, raridade, pg_temp.xp_das_descobertas() from public.descobertas where usuario_id = pg_temp.ana() $$,
  $$ values ('O Último Farol', 'lendaria', 5000::bigint) $$, 'a Lendária dá 5.000 XP');

-- Desligada, nada acontece, e nada conta que ela existe.
update segredos.conquistas set ativa = false where codigo = 'teste-mare';
select pg_temp.recomecar();
select pg_temp.concluir('mare-livro', 'mare-filme');
select is(pg_temp.da_ana(), '{}', 'uma conquista desligada não se descobre');
select is(pg_temp.xp_das_descobertas(), 0::bigint, 'nem dá XP');
update segredos.conquistas set ativa = true where codigo = 'teste-mare';

-- ---------- Uma vez só, e para sempre ----------

select pg_temp.recomecar();
select pg_temp.concluir('zinco', 'sal');
create temporary table como_foi as select * from public.descobertas where usuario_id = pg_temp.ana();

select pg_temp.mudar('ana@teste.quest', 'sal', 'em_andamento');
select is(pg_temp.xp_das_descobertas(), 1000::bigint, 'desmarcar não tira o XP da descoberta');
select pg_temp.concluir('sal');
select is(pg_temp.xp_das_descobertas(), 1000::bigint, 'nem concluir de novo dá outra vez');
select pg_temp.tirar('sal');
select pg_temp.concluir('sal');
select is(pg_temp.xp_das_descobertas(), 1000::bigint, 'nem tirar, adicionar e concluir de novo');
select segredos.descobrir(pg_temp.ana(), (select array_agg(id) from segredos.conquistas), now());
select is(pg_temp.xp_das_descobertas(), 1000::bigint, 'nem conferir tudo outra vez');

select pg_temp.tirar('sal');
select pg_temp.tirar('zinco');
update segredos.conquistas set xp = 500, nome = 'Outro nome', ativa = false where codigo = 'teste-farois';
select results_eq(
  $$ select * from public.descobertas where usuario_id = pg_temp.ana() $$, $$ select * from como_foi $$,
  'sem as obras no backlog e com o catálogo mudado, a descoberta fica como foi');
select is(
  (select sum(xp) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo in ('conclusao', 'descoberta')),
  1000::bigint, 'e saem só os 500 XP de cada filme');
select throws_ok(
  $$ insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp) select usuario_id, id::text, 'descoberta', xp from como_foi $$,
  '23505', null, 'o extrato não aceita a mesma descoberta duas vezes');
select throws_ok(
  $$ delete from segredos.conquistas where codigo = 'teste-farois' $$, '23503', null,
  'uma conquista que alguém descobriu não sai do catálogo');
update segredos.conquistas set xp = 1000, nome = 'Dois Faróis', ativa = true where codigo = 'teste-farois';

-- Ou entra tudo, ou nada.
select pg_temp.recomecar();
select pg_temp.concluir('zinco');
alter table public.eventos_de_xp add constraint falha_de_teste check (motivo <> 'descoberta') not valid;
select throws_ok($$ select pg_temp.concluir('sal') $$, '23514', null, 'se o XP da descoberta falha, a conclusão falha junto');
reset role;
alter table public.eventos_de_xp drop constraint falha_de_teste;
select is(pg_temp.da_ana(), '{}', 'a descoberta não fica pela metade');
select is(
  (select count(*) from public.itens_do_backlog where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003' and status = 'concluido'),
  0::bigint, 'nem o filme fica concluído');
select is((select count(*) from public.sessoes where usuario_id = pg_temp.ana()), 1::bigint, 'nem a sessão dele fica');

-- ---------- Uma data ----------

update segredos.conquistas set ativa = true where codigo = 'teste-luz';

-- O dia é o de quem viu, com os limites da meia-noite em São Paulo.
create function pg_temp.no_instante(instante timestamptz, obra text default 'avulso') returns text language plpgsql as $$
begin
  perform pg_temp.recomecar();
  perform pg_temp.concluir_em(obra, instante);
  return array_to_string(pg_temp.da_ana(), ', ');
end;
$$;
select is(pg_temp.no_instante('2026-08-12 02:59:59Z'), '', '12/08 às 02h59 UTC ainda é dia 11 em São Paulo');
select is(pg_temp.no_instante('2026-08-12 03:00Z'), 'Luz Acesa', '12/08 às 03h00 UTC já é dia 12');
select is(pg_temp.no_instante('2026-08-13 02:59:59Z'), 'Luz Acesa', '13/08 às 02h59 UTC ainda é dia 12');
select is((select descoberta_em from public.descobertas where usuario_id = pg_temp.ana()), timestamptz '2026-08-13 02:59:59Z', 'com a data de quando viu');
select is((select obras -> 0 ->> 'titulo' from public.descobertas where usuario_id = pg_temp.ana()), 'Um Filme Qualquer', 'e o filme que a explica');
select is(pg_temp.xp_das_descobertas(), 500::bigint, 'e os 500 XP dela');
select is(pg_temp.no_instante('2026-08-13 03:00Z'), '', '13/08 às 03h00 UTC já é dia 13');
select is(pg_temp.no_instante('2031-08-12 12:00Z'), 'Luz Acesa', 'em qualquer ano');
select is(pg_temp.no_instante('2026-12-08 12:00Z'), '', '8 de dezembro não é 12 de agosto');
select is(pg_temp.no_instante('2026-08-12 12:00Z', 'vidro'), '', 'um livro não vale por um filme');

-- Mudar de fuso não descobre pelo passado, e concluir de novo no dia certo não é outra sessão.
select pg_temp.no_instante('2026-08-13 03:00Z');
insert into public.contas (usuario_id, fuso) values (pg_temp.ana(), 'America/Los_Angeles');
select is(pg_temp.da_ana(), '{}', 'viajar para onde ainda era dia 12 não descobre');
select pg_temp.no_instante('2026-05-10 12:00Z');
select pg_temp.concluir_em('avulso', '2026-08-12 12:00Z');
select is(pg_temp.da_ana(), '{}', 'desmarcar e concluir de novo em 12 de agosto não descobre');

-- Uma data que só vale para algumas obras.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, dia, mes) values
  ('teste-noite', 9006, 'teste', 'Noite de Porta', 'Era a única porta aberta.', 'incomum', 1000, 'data', 1, 20, 9);
select pg_temp.parte('teste-noite', 1, 'norte', 'sul');
update segredos.conquistas set ativa = true where codigo = 'teste-noite';
select is(pg_temp.no_instante('2026-09-20 12:00Z', 'norte'), 'Noite de Porta', 'uma das obras, no dia certo, descobre');
select is(pg_temp.no_instante('2026-09-20 12:00Z', 'sul'), 'Noite de Porta', 'e a outra também, mesmo de outra mídia');
select is(pg_temp.no_instante('2026-09-21 12:00Z', 'norte'), '', 'no dia seguinte, não');
select is(pg_temp.no_instante('2026-09-20 12:00Z', 'zinco'), '', 'outra obra, no dia certo, não');

-- Pelo gatilho, com o relógio de verdade: uma data que é hoje.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes)
  select 'teste-hoje', 9007, 'teste', 'Hoje', 'É hoje.', 'incomum', 500, 'data', 0, 'filme', extract(day from hoje), extract(month from hoje)
    from (select (now() at time zone 'America/Sao_Paulo')::date as hoje) as agora;
update segredos.conquistas set ativa = false where codigo in ('teste-luz', 'teste-noite');
update segredos.conquistas set ativa = true where codigo = 'teste-hoje';
select pg_temp.recomecar();
select pg_temp.concluir('zinco');
select is(pg_temp.da_ana(), array['Hoje'], 'concluir pelo app, no dia certo, descobre');

-- ---------- Uma conquista ligada depois ----------

-- O histórico conta numa conferência à parte, com a data certa. Enquanto ela não roda, uma ação que
-- não completa nada também não descobre nada: a descoberta teria a data e a obra erradas.
update segredos.conquistas set ativa = false where lote = 'teste';
select pg_temp.recomecar();
select pg_temp.concluir_em('zinco', '2026-03-01 12:00Z');
select pg_temp.concluir_em('sal', '2026-08-12 12:00Z');
select segredos.descobrir(pg_temp.ana(), (select array_agg(id) from segredos.conquistas), now());
select is(pg_temp.da_ana(), '{}', 'conferir uma conquista desligada não descobre');
update segredos.conquistas set ativa = true where codigo in ('teste-luz', 'teste-farois');
select pg_temp.concluir_em('avulso', '2026-08-13 12:00Z');
select is(pg_temp.da_ana(), '{}', 'outra obra, em outro dia do mês, não descobre');
select pg_temp.concluir_em('norte', '2026-09-12 12:00Z');
select is(pg_temp.da_ana(), '{}', 'nem no mesmo dia de outro mês');
select pg_temp.concluir_em('vidro', '2027-08-12 12:00Z');
select is(pg_temp.da_ana(), '{}', 'nem uma obra de outra mídia, no dia certo');
select pg_temp.concluir_em('avulso', '2027-08-12 12:00Z');
select is(pg_temp.da_ana(), '{}', 'nem concluir de novo, no dia certo, o que já tinha sido visto');
update public.itens_do_backlog set status = 'concluido' where usuario_id = pg_temp.ana() and id_na_fonte = 'tmdb-filme-990000003';
select is(pg_temp.da_ana(), '{}', 'nem gravar outra vez um filme que já estava concluído');

-- O que a pessoa cumpre, sem depender do que acabou de acontecer: a conta que a conferência usa.
create function pg_temp.cumpre(codigo_da_conquista text) returns jsonb language sql as $$
  select jsonb_path_query_array(obras, '$[*].titulo')
    from segredos.cumpridas(pg_temp.ana(), array(select id from segredos.conquistas where codigo = codigo_da_conquista))
$$;
select is(pg_temp.cumpre('teste-farois'), '["Farol de Zinco", "Farol de Sal"]', 'ela cumpre Dois Faróis');
select is(pg_temp.cumpre('teste-portas'), null, 'e não cumpre Três Portas, sem o jogo');
select is(pg_temp.cumpre('teste-luz'), '["Farol de Sal"]', 'e cumpre Luz Acesa pelo filme de 12 de agosto');
select pg_temp.recomecar();
select pg_temp.concluir_em('vidro', '2026-08-12 12:00Z');
select pg_temp.concluir_em('avulso', '2026-08-13 12:00Z');
select pg_temp.concluir_em('norte', '2026-09-12 12:00Z');
select is(pg_temp.cumpre('teste-luz'), null, 'um livro no dia, um filme no dia seguinte e outro no mês seguinte não cumprem');
update segredos.conquistas set ativa = false where codigo = 'teste-luz';
select pg_temp.concluir_em('sal', '2026-08-12 12:00Z');
select pg_temp.concluir_em('zinco', '2028-08-12 12:00Z');
select is(pg_temp.cumpre('teste-luz'), '["Farol de Sal"]', 'com dois filmes em 12 de agosto, vale o primeiro');
select pg_temp.concluir_em('sul-de-bolso', '2026-01-10 12:00Z');
select pg_temp.concluir_em('sul', '2026-02-10 12:00Z');
select pg_temp.concluir_em('leste', '2026-04-10 12:00Z');
select is(pg_temp.cumpre('teste-portas'), '["Porta Norte", "Porta Sul, edição de bolso", "Porta Leste"]', 'com duas edições lidas, vale a primeira');

-- As mesmas obras em duas contas: cada uma só conta com o próprio backlog e as próprias sessões.
create function pg_temp.o_bruno_viu_em(nome_da_obra text, instante timestamptz) returns void language plpgsql as $$
declare
  obra obras;
  bruno uuid := 'b0b0b0b0-0000-4000-8000-00000000000b';
begin
  select * into strict obra from obras where nome = nome_da_obra;
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
    values (bruno, obra.id_na_fonte, obra.midia, obra.titulo, 'concluido')
    on conflict (usuario_id, id_na_fonte) do update set status = 'concluido';
  alter table public.itens_do_backlog enable trigger user;
  delete from public.sessoes where usuario_id = bruno and id_na_fonte = obra.id_na_fonte;
  insert into public.sessoes (usuario_id, id_na_fonte, em, dia, fuso)
    values (bruno, obra.id_na_fonte, instante, (instante at time zone 'America/Sao_Paulo')::date, 'America/Sao_Paulo');
end;
$$;

select pg_temp.recomecar();
select pg_temp.concluir_em('norte', '2026-05-10 12:00Z');
select pg_temp.o_bruno_viu_em('norte', '2026-08-12 12:00Z');
select is(pg_temp.cumpre('teste-luz'), null, 'o dia em que o Bruno viu não vale para o mesmo filme da Ana');
select pg_temp.concluir_em('ceu', '2026-08-12 12:00Z');
select pg_temp.tirar('ceu');
select pg_temp.o_bruno_viu_em('ceu', '2026-05-10 12:00Z');
select is(pg_temp.cumpre('teste-luz'), null, 'o filme que a Ana tirou não conta, mesmo concluído no backlog do Bruno');
select pg_temp.concluir_em('avulso', '2026-08-12 12:00Z');
select is(pg_temp.cumpre('teste-luz'), '["Um Filme Qualquer"]', 'um concluído no dia conta');
select pg_temp.mudar('ana@teste.quest', 'avulso', 'em_andamento');
select is(pg_temp.cumpre('teste-luz'), null, 'e deixa de contar quando ela desmarca');
select pg_temp.recomecar();
select pg_temp.concluir('zinco');
select pg_temp.tirar('zinco');
select pg_temp.o_bruno_viu_em('zinco', '2026-05-10 12:00Z');
select pg_temp.concluir('sal');
select is(pg_temp.da_ana(), '{}', 'o farol que só o Bruno ainda tem não completa os da Ana');
select pg_temp.recomecar();
select pg_temp.concluir_em('norte', '2026-01-05 12:00Z');
select pg_temp.concluir_em('sul-de-bolso', '2026-01-10 12:00Z');
select pg_temp.concluir_em('sul', '2026-02-10 12:00Z');
select pg_temp.concluir_em('leste', '2026-04-10 12:00Z');
select pg_temp.o_bruno_viu_em('sul', '2025-01-10 12:00Z');
select is(pg_temp.cumpre('teste-portas') ->> 1, 'Porta Sul, edição de bolso', 'a primeira edição é a que a Ana leu antes, e não a do Bruno');
update segredos.conquistas set ativa = true where codigo = 'teste-hoje';

-- ---------- Várias na mesma ação ----------

select pg_temp.recomecar();
select pg_temp.concluir_em('zinco', '2026-05-10 12:00Z');
select pg_temp.concluir('sal');
select is(pg_temp.da_ana(), array['Dois Faróis', 'Hoje'], 'uma ação pode descobrir duas');
select is(
  (select array_agg(descoberta.nome order by evento.id) from public.eventos_de_xp evento
     join public.descobertas descoberta on descoberta.id::text = evento.id_na_fonte
    where evento.usuario_id = pg_temp.ana() and evento.motivo = 'descoberta'),
  array['Dois Faróis', 'Hoje'], 'no extrato, a que vale mais vem primeiro');
select is(
  (select array_agg(motivo order by id) from public.eventos_de_xp where usuario_id = pg_temp.ana() and motivo in ('conclusao', 'descoberta')),
  array['conclusao', 'descoberta', 'descoberta'], 'e todas depois da conclusão');

-- No mesmo XP, a ordem do catálogo.
update segredos.conquistas set xp = 1000, ordem = 9000 where codigo = 'teste-hoje';
select pg_temp.recomecar();
select pg_temp.concluir_em('zinco', '2026-05-10 12:00Z');
select pg_temp.concluir('sal');
select is(
  (select array_agg(descoberta.nome order by evento.id) from public.eventos_de_xp evento
     join public.descobertas descoberta on descoberta.id::text = evento.id_na_fonte
    where evento.usuario_id = pg_temp.ana() and evento.motivo = 'descoberta'),
  array['Hoje', 'Dois Faróis'], 'no empate, vale a ordem do catálogo');

-- ---------- Cada um vê só o que descobriu, e ninguém escolhe o próprio prêmio ----------

select pg_temp.entrar_como('ana@teste.quest');
select is((select count(*) from public.descobertas), 2::bigint, 'a Ana vê as descobertas dela');
select throws_ok($$ select conquista_id from public.descobertas $$, '42501', null, 'mas não o id da conquista no catálogo');
select throws_ok($$ select usuario_id from public.descobertas $$, '42501', null, 'nem o da conta');
select throws_ok($$ select * from segredos.conquistas $$, '42501', null, 'nem o catálogo');
select throws_ok($$ select segredos.descobrir(auth.uid(), '{}', now()) $$, '42501', null, 'e não chama o motor');
select throws_ok(
  $$ insert into public.descobertas (nome, frase, raridade, xp, obras) values ('Minha', 'Minha', 'lendaria', 5000, '[]') $$,
  '42501', null, 'ninguém grava uma descoberta');
select throws_ok($$ update public.descobertas set xp = 5000 $$, '42501', null, 'nem muda');
select throws_ok($$ delete from public.descobertas $$, '42501', null, 'nem apaga');
select throws_ok($$ select * from public.sessoes $$, '42501', null, 'as sessões ainda não são lidas pelo app');
select throws_ok(
  $$ insert into public.sessoes (usuario_id, id_na_fonte, em, dia, fuso) values (auth.uid(), 'tmdb-filme-990000001', now(), '2026-08-12', 'UTC') $$,
  '42501', null, 'e ninguém inventa uma sessão');
reset role;

select pg_temp.entrar_como('bruno@teste.quest');
select is((select count(*) from public.descobertas), 0::bigint, 'o Bruno não vê as da Ana');
reset role;

set local role anon;
select throws_ok($$ select id from public.descobertas $$, '42501', null, 'quem não entrou não lê descoberta');
reset role;

-- Apagar a conta leva as sessões e as descobertas.
delete from auth.users where id = pg_temp.ana();
select is(
  (select count(*) from public.descobertas where usuario_id = pg_temp.ana()) + (select count(*) from public.sessoes where usuario_id = pg_temp.ana()),
  0::bigint, 'apagar a conta leva as descobertas e as sessões dela');

select * from finish();
rollback;
