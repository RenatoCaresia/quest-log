-- O progresso dentro do item (QL-10, docs/features/ql-10-progresso.feature): o banco garante
-- as regras do progresso e grava, junto com cada mudança, quanto ele avançou ou voltou, para
-- somar as páginas lidas e os episódios vistos de cada ano. A tabela de avanço é a mesma de
-- src/domain/progresso/progresso.test.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(105);

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'carla@teste.quest');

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

-- Põe um único item no backlog da Ana, sem passar pelas regras nem gravar eventos (é a
-- preparação, e não o que está sendo testado). Os eventos de progresso dela começam vazios.
create function pg_temp.preparar(
  midia_do_item text,
  status_inicial text default 'em_andamento',
  pagina_inicial integer default null,
  total_inicial integer default null,
  temporada_inicial integer default null,
  episodio_inicial integer default null,
  episodios integer[] default null
) returns void language plpgsql as $$
declare
  -- Um id que combina com a mídia, como o banco exige.
  item text := case midia_do_item when 'filme' then 'tmdb-filme-1' when 'serie' then 'tmdb-serie-1'
    when 'jogo' then 'igdb-1' else 'ol-OL1W' end;
begin
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  insert into public.itens_do_backlog
    (usuario_id, id_na_fonte, midia, titulo, status, pagina, total_de_paginas, temporada, episodio, episodios_por_temporada)
  values
    ('a0a0a0a0-0000-4000-8000-00000000000a', item, midia_do_item, 'Item de teste', status_inicial,
     pagina_inicial, total_inicial, temporada_inicial, episodio_inicial, episodios);
  alter table public.itens_do_backlog enable trigger user;
  delete from public.eventos_de_progresso where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
end;
$$;

create function pg_temp.livro_da_ana(status_inicial text, pagina_inicial integer, total_inicial integer)
returns void language plpgsql as $$
begin
  perform pg_temp.preparar('livro', status_inicial, pagina_inicial, total_inicial);
end;
$$;

create function pg_temp.serie_da_ana(status_inicial text, temporada_inicial integer, episodio_inicial integer, episodios integer[])
returns void language plpgsql as $$
begin
  perform pg_temp.preparar('serie', status_inicial, null, null, temporada_inicial, episodio_inicial, episodios);
end;
$$;

-- Faz uma mudança como a Ana, pelo app.
create function pg_temp.como_a_ana(mudanca text) returns void language plpgsql as $$
begin
  perform pg_temp.entrar_como('ana@teste.quest');
  execute mudanca;
  perform set_config('role', 'postgres', true);
end;
$$;

-- Os eventos de progresso da Ana, em ordem, como "pagina:120 pagina:-50".
create function pg_temp.eventos_da_ana() returns text language plpgsql as $$
begin
  return (
    select coalesce(string_agg(unidade || ':' || quantidade, ' ' order by id), '')
      from public.eventos_de_progresso
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'
  );
end;
$$;

-- Faz a mudança como a Ana e devolve os eventos que ela gerou.
create function pg_temp.eventos_de(mudanca text) returns text language plpgsql as $$
begin
  perform pg_temp.como_a_ana(mudanca);
  return pg_temp.eventos_da_ana();
end;
$$;

-- As páginas lidas e os episódios vistos da Ana num ano, perguntados por ela, pelo app.
create function pg_temp.ano_da_ana(ano integer, fuso text default 'America/Sao_Paulo') returns text language plpgsql as $$
declare
  resposta text;
begin
  perform pg_temp.entrar_como('ana@teste.quest');
  select paginas || ' páginas e ' || episodios || ' episódios' into resposta from public.progresso_do_ano(ano, fuso);
  perform set_config('role', 'postgres', true);
  return resposta;
end;
$$;

create function pg_temp.este_ano() returns integer language sql as $$
  select extract(year from now() at time zone 'America/Sao_Paulo')::integer
$$;

-- Dentro do teste, now() é sempre o início da transação: os eventos gravados agora passam
-- para outra data, como se a pessoa tivesse lido naquele dia.
create function pg_temp.datar_os_eventos_de_agora(quando timestamptz) returns void language plpgsql as $$
begin
  update public.eventos_de_progresso set criado_em = quando where criado_em = now();
end;
$$;

create function pg_temp.pagina_da_ana() returns smallint language plpgsql as $$
begin
  return (select pagina from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a');
end;
$$;

select has_column('public', 'itens_do_backlog', 'pagina', 'um livro guarda a página em que a pessoa está');
select has_column('public', 'itens_do_backlog', 'total_de_paginas', 'e o total de páginas da edição dela');
select has_column('public', 'itens_do_backlog', 'temporada', 'uma série guarda a temporada em que a pessoa está');
select has_column('public', 'itens_do_backlog', 'episodio', 'e o episódio');
select has_column('public', 'itens_do_backlog', 'episodios_por_temporada', 'e quantos episódios cada temporada tem');
select has_table('public', 'eventos_de_progresso', 'cada avanço ou volta do progresso é um evento');
select has_function('public', 'progresso_do_ano', array['integer', 'text'], 'as páginas lidas e os episódios vistos de um ano');

-- Os valores-limite da página, num livro de 352 páginas.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 0$$, '23514', null, 'a página 0 é recusada');
select lives_ok($$update public.itens_do_backlog set pagina = 1$$, 'a página 1 de 352 é aceita');
select lives_ok($$update public.itens_do_backlog set pagina = 351$$, 'a página 351 de 352 é aceita');
select lives_ok($$update public.itens_do_backlog set pagina = 352$$, 'a página 352 de 352 é aceita');
select throws_ok($$update public.itens_do_backlog set pagina = 353$$, '23514', null, 'a página 353 de 352 é recusada');
reset role;

-- Sem o total, a página vai até 10.000. Sem o número na fonte, a pessoa informa o total.
select pg_temp.livro_da_ana('em_andamento', null, null);
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$update public.itens_do_backlog set pagina = 10000$$, 'sem o total, a página 10.000 é aceita');
select throws_ok($$update public.itens_do_backlog set pagina = 10001$$, '23514', null, 'sem o total, a página 10.001 é recusada');
select lives_ok(
  $$update public.itens_do_backlog set pagina = 40, total_de_paginas = 300$$,
  'a página 40 e o total de 300, informados juntos, são aceitos'
);
reset role;

-- Os valores-limite do total, com a pessoa na página 120.
select pg_temp.livro_da_ana('em_andamento', 120, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set total_de_paginas = 119$$, '23514', null,
  'o total de 119, menor que a página 120, é recusado'
);
select lives_ok($$update public.itens_do_backlog set total_de_paginas = 120$$, 'o total de 120 na página 120 é aceito');
select lives_ok($$update public.itens_do_backlog set total_de_paginas = 121$$, 'o total de 121 é aceito');
select lives_ok($$update public.itens_do_backlog set total_de_paginas = 10000$$, 'o total de 10.000 é aceito');
select throws_ok($$update public.itens_do_backlog set total_de_paginas = 10001$$, '23514', null, 'o total de 10.001 é recusado');
reset role;
select pg_temp.livro_da_ana('em_andamento', null, null);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set total_de_paginas = 0$$, '23514', null, 'o total de 0 é recusado');
select lives_ok($$update public.itens_do_backlog set total_de_paginas = 1$$, 'o total de 1 é aceito');
reset role;

-- Os valores-limite do episódio, numa série de 2 temporadas, de 10 e 8 episódios.
select pg_temp.serie_da_ana('em_andamento', null, null, '{10,8}');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set temporada = 0, episodio = 1$$, '23514', null, 'T0 · E1 é recusado');
select throws_ok($$update public.itens_do_backlog set temporada = 1, episodio = 0$$, '23514', null, 'T1 · E0 é recusado');
select lives_ok($$update public.itens_do_backlog set temporada = 1, episodio = 1$$, 'T1 · E1 é aceito');
select lives_ok($$update public.itens_do_backlog set temporada = 1, episodio = 10$$, 'T1 · E10 é aceito');
select throws_ok($$update public.itens_do_backlog set temporada = 1, episodio = 11$$, '23514', null, 'T1 · E11 é recusado');
select lives_ok($$update public.itens_do_backlog set temporada = 2, episodio = 7$$, 'T2 · E7 é aceito');
select lives_ok($$update public.itens_do_backlog set temporada = 2, episodio = 8$$, 'T2 · E8 é aceito');
select throws_ok($$update public.itens_do_backlog set temporada = 3, episodio = 1$$, '23514', null, 'T3 · E1 é recusado');
select throws_ok(
  $$update public.itens_do_backlog set temporada = 1, episodio = null$$, '23514', null,
  'a temporada sem o episódio é recusada'
);
reset role;

-- Os episódios de cada temporada vêm do TMDB, pelo app, e o banco confere se fazem sentido.
select pg_temp.serie_da_ana('em_andamento', null, null, null);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set temporada = 1, episodio = 1$$, '23514', null,
  'sem os episódios de cada temporada, o episódio é recusado'
);
select throws_ok($$update public.itens_do_backlog set episodios_por_temporada = '{}'$$, '23514', null, 'uma série sem temporadas é recusada');
select throws_ok($$update public.itens_do_backlog set episodios_por_temporada = '{10,0}'$$, '23514', null, 'uma temporada sem episódios é recusada');
select throws_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = '{10,null}'$$, '23514', null,
  'uma temporada sem o número de episódios é recusada'
);
select throws_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = '{{10,8}}'$$, '23514', null,
  'uma lista com duas dimensões é recusada'
);
select throws_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = '[0:1]={10,8}'$$, '23514', null,
  'uma lista que não começa na temporada 1 é recusada'
);
select lives_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = array_fill(10000, array[200])$$,
  '200 temporadas de 10.000 episódios são aceitas'
);
select throws_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = array_fill(1, array[201])$$, '23514', null,
  '201 temporadas são recusadas'
);
select throws_ok(
  $$update public.itens_do_backlog set episodios_por_temporada = '{10001}'$$, '23514', null,
  'uma temporada de 10.001 episódios é recusada'
);
reset role;

-- Só livros e séries têm progresso.
select pg_temp.preparar('filme');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 10$$, '23514', null, 'um filme não tem página');
reset role;
select pg_temp.preparar('jogo');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set temporada = 1, episodio = 1, episodios_por_temporada = '{10}'$$, '23514', null,
  'um jogo não tem episódio'
);
reset role;
select pg_temp.preparar('livro');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set episodios_por_temporada = '{10}'$$, '23514', null, 'um livro não tem temporadas');
reset role;
select pg_temp.preparar('serie');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set total_de_paginas = 300$$, '23514', null, 'uma série não tem páginas');
reset role;

-- O progresso se registra com o item em andamento.
select pg_temp.livro_da_ana('quero', null, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 120$$, '23514', null, 'em Quero, a página não muda');
reset role;
select pg_temp.livro_da_ana('pausado', 120, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 121$$, '23514', null, 'em Pausado, a página não muda');
select throws_ok($$update public.itens_do_backlog set total_de_paginas = 410$$, '23514', null, 'nem o total');
reset role;
select pg_temp.livro_da_ana('abandonado', 120, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 121$$, '23514', null, 'em Abandonado, a página não muda');
reset role;
select pg_temp.livro_da_ana('concluido', 352, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 351$$, '23514', null, 'em Concluído, a página não muda');
reset role;
select pg_temp.serie_da_ana('pausado', 1, 1, '{10,8}');
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set episodio = 2$$, '23514', null, 'em Pausado, o episódio não muda');
reset role;
select pg_temp.livro_da_ana('em_andamento', 340, 352);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set status = 'concluido', pagina = 352$$, '23514', null,
  'concluir e mudar a página de uma vez é recusado: a página muda antes, em andamento'
);
reset role;

-- Começar a ler já grava o total que veio da fonte.
select pg_temp.livro_da_ana('quero', null, null);
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  $$update public.itens_do_backlog set status = 'em_andamento', total_de_paginas = 352$$,
  'começar a ler, já com o total da fonte, é aceito'
);
reset role;

-- Concluir e desmarcar não mexem no progresso.
select pg_temp.livro_da_ana('em_andamento', 352, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set status = 'concluido'$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set status = 'em_andamento'$$);
select is(pg_temp.pagina_da_ana(), 352::smallint, 'concluir e desmarcar não mexem na página');
select is(pg_temp.eventos_da_ana(), '', 'nem nas páginas lidas');

-- Quanto cada mudança avança ou volta: a tabela de src/domain/progresso/progresso.test.ts.
select pg_temp.preparar('filme', 'quero');
select is(
  pg_temp.eventos_de($$update public.itens_do_backlog set status = 'concluido'$$), '',
  'concluir um filme não conta progresso'
);
select is(
  pg_temp.eventos_de($$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL2W', 'livro', 'Livro')$$),
  '',
  'adicionar um livro não conta nada'
);
select pg_temp.livro_da_ana('em_andamento', null, 352);
select is(pg_temp.eventos_de($$update public.itens_do_backlog set pagina = 120$$), 'pagina:120', 'a primeira página conta inteira');
select pg_temp.livro_da_ana('em_andamento', 120, 352);
select is(pg_temp.eventos_de($$update public.itens_do_backlog set pagina = 200$$), 'pagina:80', 'avançar conta a diferença');
select pg_temp.livro_da_ana('em_andamento', 200, 352);
select is(pg_temp.eventos_de($$update public.itens_do_backlog set pagina = 150$$), 'pagina:-50', 'voltar desconta');
-- O Desfazer do primeiro registro apaga o progresso (decidido em 08/12/2026).
select pg_temp.livro_da_ana('em_andamento', 40, 352);
select is(pg_temp.eventos_de($$update public.itens_do_backlog set pagina = null$$), 'pagina:-40', 'apagar a página desconta tudo');
select pg_temp.livro_da_ana('em_andamento', 120, 352);
select is(pg_temp.eventos_de($$update public.itens_do_backlog set total_de_paginas = 410$$), '', 'corrigir o total não conta nada');
select pg_temp.livro_da_ana('em_andamento', null, null);
select is(
  pg_temp.eventos_de($$update public.itens_do_backlog set total_de_paginas = 300$$), '',
  'informar o total sem a página não conta nada'
);
select pg_temp.livro_da_ana('em_andamento', 120, 352);
select is(pg_temp.eventos_de($$delete from public.itens_do_backlog$$), 'pagina:-120', 'tirar um livro lido desconta tudo');
select pg_temp.livro_da_ana('em_andamento', null, 352);
select is(pg_temp.eventos_de($$delete from public.itens_do_backlog$$), '', 'tirar um livro sem progresso não conta nada');
select pg_temp.serie_da_ana('em_andamento', null, null, '{10,8}');
select is(
  pg_temp.eventos_de($$update public.itens_do_backlog set temporada = 2, episodio = 5$$), 'episodio:15',
  'o primeiro registro em T2 · E5 conta os 15 episódios'
);
select pg_temp.serie_da_ana('em_andamento', 2, 5, '{10,8}');
select is(pg_temp.eventos_de($$update public.itens_do_backlog set episodio = 6$$), 'episodio:1', 'mais um episódio conta 1');
select pg_temp.serie_da_ana('em_andamento', 1, 1, '{10,8}');
select is(
  pg_temp.eventos_de($$update public.itens_do_backlog set temporada = null, episodio = null$$), 'episodio:-1',
  'apagar o episódio desconta tudo'
);
select pg_temp.serie_da_ana('em_andamento', 2, 5, '{10,8}');
select is(
  pg_temp.eventos_de($$update public.itens_do_backlog set temporada = 1, episodio = 3$$), 'episodio:-12',
  'voltar para T1 · E3 desconta 12'
);
select pg_temp.serie_da_ana('em_andamento', 2, 5, '{10,8}');
select is(pg_temp.eventos_de($$delete from public.itens_do_backlog$$), 'episodio:-15', 'tirar uma série em T2 · E5 desconta tudo');

-- O progresso não dá XP: com 1.000 XP, a Ana registra páginas e episódios e continua com 1.000.
delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-9', 'conclusao', 1000);
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.serie_da_ana('em_andamento', 1, 1, '{10,8}');
select pg_temp.como_a_ana($$update public.itens_do_backlog set episodio = 2$$);
select is(
  (select sum(xp) from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  1000::bigint,
  'registrar páginas e episódios não dá XP'
);

-- As páginas lidas e os episódios vistos no ano somam o que o progresso avançou nele.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '120 páginas e 0 episódios', 'o primeiro registro conta inteiro no ano');
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 200$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '200 páginas e 0 episódios', 'avançar soma a diferença');
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 150$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '150 páginas e 0 episódios', 'voltar desconta');
select pg_temp.como_a_ana($$update public.itens_do_backlog set total_de_paginas = 410$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '150 páginas e 0 episódios', 'corrigir o total não muda as páginas lidas');
select pg_temp.serie_da_ana('em_andamento', null, null, '{10,8}');
select pg_temp.como_a_ana($$update public.itens_do_backlog set temporada = 2, episodio = 5$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '0 páginas e 15 episódios', 'escolher T2 · E5 conta 15 episódios vistos');

select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.como_a_ana($$delete from public.itens_do_backlog$$);
select is(pg_temp.ano_da_ana(pg_temp.este_ano()), '0 páginas e 0 episódios', 'tirar o livro do backlog tira as páginas dele do ano');

-- O que li no ano passado fica no ano passado: dezembro de 2026 e janeiro de 2027.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 100$$);
select pg_temp.datar_os_eventos_de_agora('2026-12-15 12:00:00-03');
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 180$$);
select pg_temp.datar_os_eventos_de_agora('2027-01-10 12:00:00-03');
select is(pg_temp.ano_da_ana(2026), '100 páginas e 0 episódios', 'as páginas lidas em 2026 ficam em 2026');
select is(pg_temp.ano_da_ana(2027), '80 páginas e 0 episódios', 'e 2027 tem só o que avançou em 2027');

-- Voltar mais do que li no ano não deixa o ano negativo.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 100$$);
select pg_temp.datar_os_eventos_de_agora('2026-12-15 12:00:00-03');
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 90$$);
select pg_temp.datar_os_eventos_de_agora('2027-01-10 12:00:00-03');
select is(pg_temp.ano_da_ana(2027), '0 páginas e 0 episódios', 'voltar para a 90 em 2027 deixa 2027 em 0, e não negativo');
select is(pg_temp.ano_da_ana(2026), '100 páginas e 0 episódios', 'e 2026 continua com 100');

-- O zero vale para cada item, dentro de cada ano (decidido em 07/12/2026, no PR #103): tirar
-- em 2027 um livro lido em 2026 não desconta as páginas que outro livro teve em 2027.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.datar_os_eventos_de_agora('2026-12-15 12:00:00-03');
select pg_temp.como_a_ana($$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL2W', 'livro', 'Outro livro')$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'ol-OL2W'$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 50 where id_na_fonte = 'ol-OL2W'$$);
select pg_temp.como_a_ana($$delete from public.itens_do_backlog where id_na_fonte = 'ol-OL1W'$$);
select pg_temp.datar_os_eventos_de_agora('2027-01-10 12:00:00-03');
select is(
  pg_temp.ano_da_ana(2027), '50 páginas e 0 episódios',
  'tirar em 2027 um livro lido em 2026 não desconta as 50 páginas de outro livro'
);
select is(pg_temp.ano_da_ana(2026), '120 páginas e 0 episódios', 'e 2026 continua com 120');

-- Voltar num livro também não desconta de outro: o A, que estava na 100 no fim de 2026, vai à
-- 120 e volta à 90 em 2027, enquanto o B tem 50 páginas lidas.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 100$$);
select pg_temp.datar_os_eventos_de_agora('2026-12-15 12:00:00-03');
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120 where id_na_fonte = 'ol-OL1W'$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 90 where id_na_fonte = 'ol-OL1W'$$);
select pg_temp.como_a_ana($$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('ol-OL2W', 'livro', 'Outro livro')$$);
select pg_temp.como_a_ana($$update public.itens_do_backlog set status = 'em_andamento', pagina = 50 where id_na_fonte = 'ol-OL2W'$$);
select pg_temp.datar_os_eventos_de_agora('2027-01-10 12:00:00-03');
select is(pg_temp.ano_da_ana(2027), '50 páginas e 0 episódios', 'voltar um livro em 2027 não desconta as 50 páginas de outro');
select is(pg_temp.ano_da_ana(2026), '100 páginas e 0 episódios', 'e 2026 continua com 100');

-- O mesmo com episódios: a série 1 estava em T2 · E5 no fim de 2026 e volta a T1 · E1 em 2027,
-- enquanto a série 2 chega a T1 · E3.
select pg_temp.serie_da_ana('em_andamento', null, null, '{10,8}');
select pg_temp.como_a_ana($$update public.itens_do_backlog set temporada = 2, episodio = 5$$);
select pg_temp.datar_os_eventos_de_agora('2026-12-15 12:00:00-03');
select pg_temp.como_a_ana($$update public.itens_do_backlog set temporada = 1, episodio = 1 where id_na_fonte = 'tmdb-serie-1'$$);
select pg_temp.como_a_ana($$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-serie-2', 'serie', 'Outra série')$$);
select pg_temp.como_a_ana(
  $$update public.itens_do_backlog
       set status = 'em_andamento', episodios_por_temporada = '{10}', temporada = 1, episodio = 3
     where id_na_fonte = 'tmdb-serie-2'$$
);
select pg_temp.datar_os_eventos_de_agora('2027-01-10 12:00:00-03');
select is(pg_temp.ano_da_ana(2027), '0 páginas e 3 episódios', 'voltar uma série em 2027 não desconta os 3 episódios de outra');
select is(pg_temp.ano_da_ana(2026), '0 páginas e 15 episódios', 'e 2026 continua com 15');

-- O ano é o do fuso de quem usa: 1h de 1º de janeiro em UTC ainda é 31 de dezembro em São Paulo.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 50$$);
select pg_temp.datar_os_eventos_de_agora('2027-01-01 01:00:00+00');
select is(pg_temp.ano_da_ana(2026), '50 páginas e 0 episódios', 'às 22h de 31/12 em São Paulo, as páginas contam em 2026');
select is(pg_temp.ano_da_ana(2027), '0 páginas e 0 episódios', 'e não em 2027');
select is(pg_temp.ano_da_ana(2027, 'UTC'), '50 páginas e 0 episódios', 'em UTC, já é 2027');

-- Cada um vê só o próprio progresso.
select pg_temp.livro_da_ana('em_andamento', null, 352);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.entrar_como('bruno@teste.quest');
select is_empty($$select 1 from public.eventos_de_progresso$$, 'o Bruno não vê os eventos da Ana');
select is(
  (select paginas from public.progresso_do_ano(pg_temp.este_ano(), 'America/Sao_Paulo')),
  0::bigint,
  'e as páginas lidas do Bruno não têm as da Ana'
);
update public.itens_do_backlog set pagina = 300 where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
reset role;
select is(pg_temp.pagina_da_ana(), 120::smallint, 'o Bruno não muda a página da Ana');

-- Ninguém grava páginas lidas sem ler: só o banco grava os eventos.
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$insert into public.eventos_de_progresso (usuario_id, id_na_fonte, unidade, quantidade)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL1W', 'pagina', 5000)$$,
  '42501', null, 'a Ana não grava páginas lidas pelo app'
);
select throws_ok($$update public.eventos_de_progresso set quantidade = 5000$$, '42501', null, 'nem muda os eventos');
select throws_ok($$delete from public.eventos_de_progresso$$, '42501', null, 'nem apaga');
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, pagina) values ('ol-OL2W', 'livro', 'Outro', 300)$$,
  '42501', null, 'nem adiciona um livro já com a página'
);
reset role;

-- Quem não entrou não lê o progresso.
set local role anon;
select throws_ok($$select 1 from public.eventos_de_progresso$$, '42501', null, 'sem entrar, ninguém lê o progresso');
select throws_ok(
  $$select * from public.progresso_do_ano(2026, 'America/Sao_Paulo')$$, '42501', null,
  'sem entrar, ninguém pergunta as páginas lidas'
);
reset role;

select is(
  (select relrowsecurity from pg_class where oid = 'public.eventos_de_progresso'::regclass),
  true,
  'os eventos de progresso têm o RLS ligado'
);

-- O progresso e o registro do ano são gravados juntos.
select pg_temp.livro_da_ana('em_andamento', null, 150);
select pg_temp.como_a_ana($$update public.itens_do_backlog set pagina = 120$$);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 200$$, '23514', null, 'a página 200 de 150 é recusada');
reset role;
select is(pg_temp.eventos_da_ana(), 'pagina:120', 'e as páginas lidas não mudam');
-- E, se o registro do ano falhar, a página também não muda.
alter table public.eventos_de_progresso add constraint so_neste_teste check (quantidade < 0) not valid;
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$update public.itens_do_backlog set pagina = 140$$, '23514', null, 'quando o registro do ano falha, a página falha junto');
reset role;
alter table public.eventos_de_progresso drop constraint so_neste_teste;
select is(pg_temp.pagina_da_ana(), 120::smallint, 'e o livro continua na página 120');

-- Apagar uma conta leva o progresso junto, sem o desconto travar no meio.
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, total_de_paginas)
  values ('c0c0c0c0-0000-4000-8000-00000000000c', 'ol-OL3W', 'livro', 'Livro', 'em_andamento', 352);
alter table public.itens_do_backlog enable trigger user;
select pg_temp.entrar_como('carla@teste.quest');
update public.itens_do_backlog set pagina = 50;
reset role;
select lives_ok(
  $$delete from auth.users where id = 'c0c0c0c0-0000-4000-8000-00000000000c'$$,
  'apagar a conta da Carla, com um livro lido, funciona'
);
select is_empty(
  $$select 1 from public.eventos_de_progresso where usuario_id = 'c0c0c0c0-0000-4000-8000-00000000000c'$$,
  'e o progresso dela sai junto'
);

select * from finish();
rollback;
