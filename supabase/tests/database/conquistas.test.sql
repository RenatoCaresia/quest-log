-- Conquistas (QL-06, docs/features/ql-06-conquistas.feature): o banco desbloqueia cada
-- conquista junto com a mudança no backlog que a cumpriu, uma vez só, com a data e +500 XP.
-- As regras são as de src/domain/conquistas/conquistas.ts, com os mesmos casos de
-- conquistas.test.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(85);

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

-- Um id que combina com a mídia, como o banco exige.
create function pg_temp.id_de(midia text, numero integer) returns text language sql as $$
  select case midia when 'filme' then 'tmdb-filme-' when 'serie' then 'tmdb-serie-' when 'jogo' then 'igdb-' else 'ol-OL' end
    || numero || case midia when 'livro' then 'W' else '' end
$$;

-- Apaga o que a Ana tem, sem passar pelas regras: é a preparação, e não o que está sendo testado.
create function pg_temp.recomecar_a_ana() returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  delete from public.itens_do_backlog where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  alter table public.itens_do_backlog enable trigger user;
  delete from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.contas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
end;
$$;

-- Põe um item no backlog da Ana, no status e na data pedidos, sem passar pelas regras. Com
-- avaliado_em, o item tem nota (8, quatro estrelas).
create function pg_temp.item_da_ana(
  midia text, numero integer, status text, desde timestamptz, avaliado_em timestamptz default null
) returns void language plpgsql as $$
begin
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde, nota, avaliado_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), midia, 'Item de teste', status, desde,
            case when avaliado_em is null then null else 8 end, avaliado_em);
  alter table public.itens_do_backlog enable trigger user;
end;
$$;

-- Itens da mídia concluídos um por dia, a partir de 1º/11 ao meio-dia (UTC), numerados a partir de `primeiro`.
create function pg_temp.concluidos_da_ana(midia text, quantos integer, primeiro integer default 1) returns void
language plpgsql as $$
begin
  perform pg_temp.item_da_ana(midia, primeiro + dia - 1, 'concluido', timestamptz '2026-11-01 12:00Z' + (dia - 1) * interval '1 day')
     from generate_series(1, quantos) dia;
end;
$$;

-- Filmes concluídos em novembro e avaliados em dezembro, um por dia.
create function pg_temp.avaliados_da_ana(quantos integer) returns void language plpgsql as $$
begin
  perform pg_temp.item_da_ana('filme', dia, 'concluido', timestamptz '2026-11-01 12:00Z' + (dia - 1) * interval '1 day',
                              timestamptz '2026-12-01 12:00Z' + (dia - 1) * interval '1 day')
     from generate_series(1, quantos) dia;
end;
$$;

-- Um filme diferente concluído ao meio-dia (UTC) de cada dia de dezembro da lista.
create function pg_temp.concluidos_nos_dias(dias integer[]) returns void language plpgsql as $$
begin
  perform pg_temp.item_da_ana('filme', (100 + ordem)::integer, 'concluido', make_timestamptz(2026, 12, dia, 12, 0, 0, 'UTC'))
     from unnest(dias) with ordinality as lista (dia, ordem);
end;
$$;

-- Quando a conquista foi cumprida para a Ana, pelas datas de agora: "AAAA-MM-DD HH:MI" em UTC,
-- ou null se ainda não foi.
create function pg_temp.quando(conquista_pedida text, fuso text default 'America/Sao_Paulo') returns text language sql as $$
  select to_char(cumprida.em at time zone 'UTC', 'YYYY-MM-DD HH24:MI')
    from public.conquistas_cumpridas('a0a0a0a0-0000-4000-8000-00000000000a', fuso) cumprida
   where cumprida.conquista = conquista_pedida
$$;

-- Recomeça a Ana com `quantos` itens concluídos da mídia e diz quando a conquista foi cumprida.
create function pg_temp.com_concluidos(midia text, quantos integer, conquista text) returns text language plpgsql as $$
begin
  perform pg_temp.recomecar_a_ana();
  perform pg_temp.concluidos_da_ana(midia, quantos);
  return pg_temp.quando(conquista);
end;
$$;

-- Recomeça a Ana com `quantos` filmes avaliados e diz quando o Crítico foi cumprido.
create function pg_temp.com_avaliados(quantos integer) returns text language plpgsql as $$
begin
  perform pg_temp.recomecar_a_ana();
  perform pg_temp.avaliados_da_ana(quantos);
  return pg_temp.quando('critico');
end;
$$;

-- Recomeça a Ana com um filme concluído em cada dia de dezembro da lista e diz quando o
-- Maratonista foi cumprido.
create function pg_temp.maratona(dias integer[]) returns text language plpgsql as $$
begin
  perform pg_temp.recomecar_a_ana();
  perform pg_temp.concluidos_nos_dias(dias);
  return pg_temp.quando('maratonista');
end;
$$;

-- O XP das conquistas da Ana, por conquista, como "cinefilo-1:500 maratonista:500".
create function pg_temp.xp_de_conquistas_da_ana() returns text language sql as $$
  select coalesce(string_agg(id_na_fonte || ':' || xp, ' ' order by id_na_fonte, id), '')
    from public.eventos_de_xp
   where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'conquista'
$$;

-- As conquistas da Ana, em ordem alfabética, como "desapego primeiro-passo".
create function pg_temp.conquistas_da_ana() returns text language sql as $$
  select coalesce(string_agg(conquista, ' ' order by conquista), '')
    from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'
$$;

-- Marca uma conquista como já desbloqueada antes, sem XP: o ponto de partida de um cenário.
create function pg_temp.ja_desbloqueada(conquista_pedida text) returns void language sql as $$
  insert into public.conquistas (usuario_id, conquista, desbloqueada_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', conquista_pedida, '2026-10-01 12:00Z')
$$;

select has_table('public', 'conquistas', 'cada conquista desbloqueada é uma linha, com a data');
select has_table('public', 'contas', 'a conta guarda o fuso de quem usa');
select has_column('public', 'itens_do_backlog', 'avaliado_em', 'o item guarda quando ganhou a nota de agora');

-- As regras, com os casos de src/domain/conquistas/conquistas.test.ts.

-- Primeiro Passo: a conclusão mais antiga de agora.
select pg_temp.recomecar_a_ana();
select is(pg_temp.quando('primeiro-passo'), null, 'Primeiro Passo: sem itens, ainda não');
select pg_temp.item_da_ana('filme', 1, 'quero', '2026-12-01 12:00Z');
select pg_temp.item_da_ana('jogo', 2, 'abandonado', '2026-12-02 12:00Z');
select is(pg_temp.quando('primeiro-passo'), null, 'Primeiro Passo: em Quero e abandonado não contam');
select pg_temp.item_da_ana('livro', 3, 'concluido', '2026-12-05 12:00Z');
select is(pg_temp.quando('primeiro-passo'), '2026-12-05 12:00', 'Primeiro Passo: um concluído entre outros');
select pg_temp.item_da_ana('serie', 4, 'concluido', '2026-11-20 12:00Z');
select is(pg_temp.quando('primeiro-passo'), '2026-11-20 12:00', 'Primeiro Passo: o mais antigo, mesmo depois na lista');

-- As contagens por mídia: um abaixo, o exato e um acima. A data é a do item que completou a contagem.
select is(pg_temp.com_concluidos('filme', 9, 'cinefilo-1'), null, 'Cinéfilo I com 9 filmes: ainda não');
select is(pg_temp.com_concluidos('filme', 10, 'cinefilo-1'), '2026-11-10 12:00', 'Cinéfilo I com 10 filmes: na data do 10º');
select is(pg_temp.com_concluidos('filme', 11, 'cinefilo-1'), '2026-11-10 12:00', 'Cinéfilo I com 11 filmes: ainda na data do 10º');
select is(pg_temp.com_concluidos('serie', 4, 'seriador-1'), null, 'Seriador I com 4 séries: ainda não');
select is(pg_temp.com_concluidos('serie', 5, 'seriador-1'), '2026-11-05 12:00', 'Seriador I com 5 séries: na data da 5ª');
select is(pg_temp.com_concluidos('serie', 6, 'seriador-1'), '2026-11-05 12:00', 'Seriador I com 6 séries: ainda na data da 5ª');
select is(pg_temp.com_concluidos('livro', 4, 'leitor-1'), null, 'Leitor I com 4 livros: ainda não');
select is(pg_temp.com_concluidos('livro', 5, 'leitor-1'), '2026-11-05 12:00', 'Leitor I com 5 livros: na data do 5º');
select is(pg_temp.com_concluidos('livro', 6, 'leitor-1'), '2026-11-05 12:00', 'Leitor I com 6 livros: ainda na data do 5º');
select is(pg_temp.com_concluidos('jogo', 4, 'zerador-1'), null, 'Zerador I com 4 jogos: ainda não');
select is(pg_temp.com_concluidos('jogo', 5, 'zerador-1'), '2026-11-05 12:00', 'Zerador I com 5 jogos: na data do 5º');
select is(pg_temp.com_concluidos('jogo', 6, 'zerador-1'), '2026-11-05 12:00', 'Zerador I com 6 jogos: ainda na data do 5º');
select pg_temp.com_concluidos('filme', 9, 'cinefilo-1');
select pg_temp.item_da_ana('serie', 20, 'concluido', '2026-11-20 12:00Z');
select pg_temp.item_da_ana('filme', 21, 'em_andamento', '2026-11-21 12:00Z');
select is(pg_temp.quando('cinefilo-1'), null, 'Cinéfilo I: a série e o filme em andamento não contam');

-- Multiverso: um item concluído de cada mídia, na data em que a última mídia ganhou o primeiro.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('filme', 1, 'concluido', '2026-11-01 12:00Z');
select pg_temp.item_da_ana('serie', 2, 'concluido', '2026-11-02 12:00Z');
select pg_temp.item_da_ana('livro', 3, 'concluido', '2026-11-03 12:00Z');
select is(pg_temp.quando('multiverso'), null, 'Multiverso: falta o jogo');
select pg_temp.item_da_ana('jogo', 4, 'em_andamento', '2026-11-04 12:00Z');
select is(pg_temp.quando('multiverso'), null, 'Multiverso: o jogo em andamento não conta');
select pg_temp.item_da_ana('jogo', 5, 'concluido', '2026-11-10 12:00Z');
select pg_temp.item_da_ana('filme', 6, 'concluido', '2026-11-20 12:00Z');
select is(pg_temp.quando('multiverso'), '2026-11-10 12:00', 'Multiverso: na data do primeiro jogo, e o 2º filme não muda nada');

-- Crítico: os itens com nota agora, na data da 10ª nota, e não na da conclusão.
select is(pg_temp.com_avaliados(9), null, 'Crítico com 9 notas: ainda não');
select is(pg_temp.com_avaliados(10), '2026-12-10 12:00', 'Crítico com 10 notas: na data da 10ª nota');
select is(pg_temp.com_avaliados(11), '2026-12-10 12:00', 'Crítico com 11 notas: ainda na data da 10ª');
select pg_temp.com_avaliados(9);
select pg_temp.concluidos_da_ana('serie', 3);
select is(pg_temp.quando('critico'), null, 'Crítico: os concluídos sem nota não contam');

-- Desapego: o primeiro abandono entre os de agora.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('filme', 1, 'concluido', '2026-11-01 12:00Z');
select pg_temp.item_da_ana('jogo', 2, 'pausado', '2026-11-02 12:00Z');
select is(pg_temp.quando('desapego'), null, 'Desapego: sem abandonados, ainda não');
select pg_temp.item_da_ana('livro', 3, 'abandonado', '2026-11-09 12:00Z');
select is(pg_temp.quando('desapego'), '2026-11-09 12:00', 'Desapego: na data do abandono');
select pg_temp.item_da_ana('jogo', 4, 'abandonado', '2026-11-04 12:00Z');
select is(pg_temp.quando('desapego'), '2026-11-04 12:00', 'Desapego: o abandono mais antigo');

-- Missão Cumprida: as side quests chegam com a QL-07; até lá, nunca.
select is(pg_temp.quando('missao-cumprida'), null, 'Missão Cumprida: trancada até as side quests existirem');

-- Maratonista: 3 itens concluídos em quaisquer 7 dias corridos, no fuso de quem usa.
select is(pg_temp.maratona(array[1, 4, 7]), '2026-12-07 12:00', 'Maratonista: dias 1, 4 e 7 valem, no dia 7');
select is(pg_temp.maratona(array[1, 4, 8]), null, 'Maratonista: dias 1, 4 e 8 não valem');
select is(pg_temp.maratona(array[1, 4, 4]), '2026-12-04 12:00', 'Maratonista: dois no mesmo dia, no dia 4');
select is(pg_temp.maratona(array[1, 2]), null, 'Maratonista: só dois itens');
select is(pg_temp.maratona(array[20, 1, 21, 2, 22, 3]), '2026-12-03 12:00', 'Maratonista: cumprido duas vezes, vale a primeira');
select is(pg_temp.maratona(array[1, 10, 12, 14]), '2026-12-14 12:00', 'Maratonista: só na segunda janela');
select pg_temp.maratona(array[1, 2]);
select pg_temp.item_da_ana('livro', 3, 'em_andamento', '2026-12-03 12:00Z');
select is(pg_temp.quando('maratonista'), null, 'Maratonista: o item em andamento não conta');
-- 23h de 7/12 em São Paulo já é 8/12 em UTC: de 1º a 7/12 são 7 dias corridos em São Paulo.
select pg_temp.maratona(array[1, 4]);
select pg_temp.item_da_ana('jogo', 3, 'concluido', '2026-12-08 02:00Z');
select is(pg_temp.quando('maratonista', 'America/Sao_Paulo'), '2026-12-08 02:00', 'Maratonista: às 23h de 7/12 em São Paulo, vale');
select is(pg_temp.quando('maratonista', 'UTC'), null, 'Maratonista: o mesmo instante em UTC já é 8/12, e não vale');

-- Pelo app: concluir o primeiro item desbloqueia o Primeiro Passo, com a data de hoje e +500 XP.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('filme', 1, 'em_andamento', '2026-12-01 12:00Z');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
select is(public.xp_total(), 1000::bigint, 'o XP total soma os 500 do filme e os 500 da conquista');
reset role;
select results_eq(
  $$select conquista, desbloqueada_em, retroativa from public.conquistas
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'$$,
  $$values ('primeiro-passo'::text, now(), false)$$,
  'concluir o primeiro item desbloqueia o Primeiro Passo, com a data de hoje'
);
select is(pg_temp.xp_de_conquistas_da_ana(), 'primeiro-passo:500', 'e dá 500 XP pela conquista');

-- A conquista desbloqueada fica: desmarcar não tranca nem estorna, e concluir de novo não dá de novo.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-1';
reset role;
select is(pg_temp.conquistas_da_ana(), 'primeiro-passo', 'desmarcar a conclusão não tranca o Primeiro Passo');
select is(pg_temp.xp_de_conquistas_da_ana(), 'primeiro-passo:500', 'nem estorna os 500 XP dele');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-1';
reset role;
select is(pg_temp.xp_de_conquistas_da_ana(), 'primeiro-passo:500', 'concluir de novo não desbloqueia o Primeiro Passo outra vez');

-- Uma ação, duas conquistas: o 10º filme, hoje, com 2 filmes nos últimos 6 dias.
select pg_temp.recomecar_a_ana();
select pg_temp.ja_desbloqueada('primeiro-passo');
select pg_temp.item_da_ana('filme', dia, 'concluido', timestamptz '2026-10-01 12:00Z' + (dia * 4) * interval '1 day')
  from generate_series(1, 7) dia;
select pg_temp.item_da_ana('filme', 8, 'concluido', now() - interval '5 days');
select pg_temp.item_da_ana('filme', 9, 'concluido', now() - interval '2 days');
select pg_temp.item_da_ana('filme', 10, 'em_andamento', now() - interval '1 day');
select pg_temp.item_da_ana('filme', 11, 'em_andamento', now() - interval '1 day');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-10';
reset role;
select is(pg_temp.xp_de_conquistas_da_ana(), 'cinefilo-1:500 maratonista:500', 'o 10º filme desbloqueia o Cinéfilo I e o Maratonista, com 500 XP cada');
select is(
  (select count(*) from public.conquistas
    where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and conquista in ('cinefilo-1', 'maratonista') and desbloqueada_em = now()),
  2::bigint,
  'as duas com a data de hoje'
);

-- Uma conquista não se desbloqueia duas vezes: o 11º filme não dá o Cinéfilo I de novo.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-11';
reset role;
select is(pg_temp.xp_de_conquistas_da_ana(), 'cinefilo-1:500 maratonista:500', 'o 11º filme não dá o Cinéfilo I de novo, nem os 500 XP');

-- O Crítico pelo app, e a data da nota: anotada na primeira nota, mantida ao trocar, apagada ao desmarcar.
select pg_temp.recomecar_a_ana();
-- Os avaliados foram concluídos um por dia: o Primeiro Passo e o Maratonista já tinham vindo.
select pg_temp.ja_desbloqueada('primeiro-passo');
select pg_temp.ja_desbloqueada('maratonista');
select pg_temp.avaliados_da_ana(8);
select pg_temp.item_da_ana('serie', 10, 'concluido', '2026-11-20 12:00Z');
select pg_temp.item_da_ana('livro', 11, 'concluido', '2026-11-21 12:00Z', '2026-12-01 09:00Z');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set nota = 7 where id_na_fonte = 'tmdb-serie-10';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'tmdb-serie-10'),
  now(),
  'a primeira nota anota a data de hoje'
);
select is(pg_temp.xp_de_conquistas_da_ana(), 'critico:500', 'a 10ª nota desbloqueia o Crítico, com 500 XP');
select is(
  (select desbloqueada_em from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and conquista = 'critico'),
  now(),
  'com a data de hoje'
);
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set nota = 10 where id_na_fonte = 'ol-OL11W';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'ol-OL11W'),
  '2026-12-01 09:00Z'::timestamptz,
  'trocar a nota mantém a data da primeira'
);
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'ol-OL11W';
reset role;
select is(
  (select avaliado_em from public.itens_do_backlog where id_na_fonte = 'ol-OL11W'),
  null,
  'desmarcar a conclusão apaga a nota e a data dela'
);
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok(
  $$update public.itens_do_backlog set avaliado_em = '2026-01-01' where id_na_fonte = 'tmdb-serie-10'$$,
  '42501',
  null,
  'a Ana não muda a data da nota'
);
reset role;

-- O Desapego pelo app, e tirar do backlog não tranca.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('livro', 1, 'em_andamento', '2026-12-01 12:00Z');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'abandonado' where id_na_fonte = 'ol-OL1W';
reset role;
select is(pg_temp.xp_de_conquistas_da_ana(), 'desapego:500', 'abandonar um item desbloqueia o Desapego');
select pg_temp.entrar_como('ana@teste.quest');
delete from public.itens_do_backlog where id_na_fonte = 'ol-OL1W';
reset role;
select is(pg_temp.conquistas_da_ana(), 'desapego', 'tirar o item do backlog não tranca o Desapego');

-- Marcar favorito não desbloqueia nada nem muda o que já foi desbloqueado.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('filme', 1, 'concluido', '2026-11-01 12:00Z');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set favorito = true where id_na_fonte = 'tmdb-filme-1';
reset role;
select is(pg_temp.conquistas_da_ana(), '', 'marcar favorito não passa pelas conquistas');

-- O fuso guardado na conta (decidido em 10/12/2026).
select pg_temp.recomecar_a_ana();
insert into public.contas (usuario_id, fuso) values ('b0b0b0b0-0000-4000-8000-00000000000b', 'Europe/Lisbon');
select is(public.fuso_da_conta('a0a0a0a0-0000-4000-8000-00000000000a'), 'America/Sao_Paulo', 'sem fuso gravado, vale America/Sao_Paulo');
select pg_temp.entrar_como('ana@teste.quest');
insert into public.contas (fuso) values ('America/Manaus');
select is((select fuso from public.contas), 'America/Manaus', 'a Ana grava o fuso dela e vê só a própria conta');
update public.contas set fuso = 'UTC';
select throws_ok(
  $$update public.contas set fuso = 'Lua/Base_Alfa'$$,
  '23514',
  null,
  'um fuso que não existe é recusado'
);
select throws_ok(
  $$insert into public.contas (usuario_id, fuso) values ('b0b0b0b0-0000-4000-8000-00000000000b', 'UTC')$$,
  '42501',
  null,
  'a Ana não grava o fuso do Bruno'
);
select throws_ok(
  $$select public.fuso_da_conta('b0b0b0b0-0000-4000-8000-00000000000b')$$,
  '42501',
  null,
  'a Ana não pergunta o fuso do Bruno'
);
reset role;
select is(public.fuso_da_conta('a0a0a0a0-0000-4000-8000-00000000000a'), 'UTC', 'o fuso trocado vale');
select is(public.fuso_da_conta('b0b0b0b0-0000-4000-8000-00000000000b'), 'Europe/Lisbon', 'e o do Bruno continua o dele');

-- O banco conta os dias do Maratonista no fuso da conta.
select pg_temp.concluidos_nos_dias(array[1, 4]);
select pg_temp.item_da_ana('jogo', 3, 'concluido', '2026-12-08 02:00Z');
select public.acertar_as_conquistas();
select is(pg_temp.conquistas_da_ana(), 'primeiro-passo', 'com o fuso UTC, 1º, 4 e 8/12 não dão o Maratonista');
select pg_temp.entrar_como('ana@teste.quest');
update public.contas set fuso = 'America/Sao_Paulo';
reset role;
select is(pg_temp.conquistas_da_ana(), 'maratonista primeiro-passo', 'trocar o fuso para São Paulo, onde o 8/12 às 02h é 7/12, dá o Maratonista');

-- As conquistas retroativas: o que a pessoa já cumpria, com a data de quando cumpriu.
select pg_temp.recomecar_a_ana();
select pg_temp.item_da_ana('filme', ordem::integer, 'concluido', (dia + time '15:00') at time zone 'UTC')
  from unnest(array[
    date '2026-11-02', '2026-11-02', '2026-11-09', '2026-11-09', '2026-11-16',
    '2026-11-16', '2026-11-23', '2026-11-23', '2026-11-30', '2026-12-03'
  ]) with ordinality as dias (dia, ordem);
insert into public.conquistas (usuario_id, conquista, desbloqueada_em)
  values ('b0b0b0b0-0000-4000-8000-00000000000b', 'desapego', '2026-11-11 12:00Z');
select public.acertar_as_conquistas();
select results_eq(
  $$select conquista, desbloqueada_em, retroativa from public.conquistas
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' order by desbloqueada_em$$,
  $$values ('primeiro-passo'::text, '2026-11-02 15:00Z'::timestamptz, true),
           ('cinefilo-1', '2026-12-03 15:00Z', true)$$,
  'a Ana ganha o Primeiro Passo e o Cinéfilo I, nas datas de quando cumpriu'
);
select results_eq(
  $$select id_na_fonte, xp, criado_em from public.eventos_de_xp
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'conquista' order by criado_em$$,
  $$values ('primeiro-passo'::text, 500, '2026-11-02 15:00Z'::timestamptz),
           ('cinefilo-1', 500, '2026-12-03 15:00Z')$$,
  'com 500 XP por conquista, nas mesmas datas'
);
select public.acertar_as_conquistas();
select is(pg_temp.xp_de_conquistas_da_ana(), 'cinefilo-1:500 primeiro-passo:500', 'acertar de novo não dá as conquistas em dobro');
select results_eq(
  $$select conquista, retroativa from public.conquistas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$,
  $$values ('desapego'::text, false)$$,
  'o acerto não mexe em quem já está em dia'
);

-- A data das notas de antes: a do último evento de XP da nota, ou a da conclusão, sem evento.
select pg_temp.recomecar_a_ana();
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde, nota) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'filme', 'Filme', 'concluido', '2026-11-10 12:00Z', 8),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-2', 'filme', 'Filme', 'concluido', '2026-11-15 12:00Z', 6),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-3', 'filme', 'Filme', 'concluido', '2026-11-16 12:00Z', null);
alter table public.itens_do_backlog enable trigger user;
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', 200, '2026-11-01 12:00Z'),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', -200, '2026-11-05 12:00Z'),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-1', 'nota', 200, '2026-11-12 12:00Z');
select public.datar_as_notas_de_antes();
select results_eq(
  $$select id_na_fonte, avaliado_em from public.itens_do_backlog
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' order by id_na_fonte$$,
  $$values ('tmdb-filme-1'::text, '2026-11-12 12:00Z'::timestamptz),
           ('tmdb-filme-2', '2026-11-15 12:00Z'),
           ('tmdb-filme-3', null)$$,
  'cada nota de antes ganha a data do último XP da nota, ou a da conclusão'
);

-- Cada um vê só as próprias conquistas, e só o banco as grava.
select pg_temp.recomecar_a_ana();
select pg_temp.ja_desbloqueada('primeiro-passo');
select pg_temp.entrar_como('ana@teste.quest');
select results_eq(
  $$select conquista from public.conquistas$$,
  $$values ('primeiro-passo'::text)$$,
  'a Ana vê só as conquistas dela'
);
select throws_ok(
  $$insert into public.conquistas (usuario_id, conquista, desbloqueada_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', 'critico', now())$$,
  '42501',
  null,
  'a Ana não desbloqueia uma conquista direto'
);
select throws_ok(
  $$update public.conquistas set desbloqueada_em = '2020-01-01'$$,
  '42501',
  null,
  'a Ana não muda a data de uma conquista'
);
select throws_ok(
  $$delete from public.conquistas$$,
  '42501',
  null,
  'a Ana não apaga uma conquista'
);
select throws_ok(
  $$insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', 'critico', 'conquista', 500)$$,
  '42501',
  null,
  'a Ana não grava o XP de uma conquista'
);
select throws_ok(
  $$select public.acertar_as_conquistas()$$,
  '42501',
  null,
  'a Ana não roda o acerto das conquistas'
);
select throws_ok(
  $$select public.desbloquear_conquistas('a0a0a0a0-0000-4000-8000-00000000000a', false)$$,
  '42501',
  null,
  'a Ana não chama o desbloqueio direto'
);
select throws_ok(
  $$select * from public.conquistas_cumpridas('b0b0b0b0-0000-4000-8000-00000000000b', 'UTC')$$,
  '42501',
  null,
  'a Ana não confere as conquistas do Bruno'
);
select throws_ok(
  $$select public.datar_as_notas_de_antes()$$,
  '42501',
  null,
  'a Ana não roda o acerto das datas das notas'
);
reset role;

select pg_temp.entrar_como('bruno@teste.quest');
select results_eq(
  $$select conquista from public.conquistas$$,
  $$values ('desapego'::text)$$,
  'o Bruno vê só a dele'
);
reset role;

-- Quem não entrou não lê conquistas nem contas.
set local role anon;
select throws_ok($$select * from public.conquistas$$, '42501', null, 'sem login, ninguém lê conquistas');
select throws_ok($$select * from public.contas$$, '42501', null, 'sem login, ninguém lê contas');
reset role;

-- Apagar a conta leva junto as conquistas e o fuso.
delete from auth.users where id = 'b0b0b0b0-0000-4000-8000-00000000000b';
select is_empty(
  $$select 1 from public.conquistas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'
    union all select 1 from public.contas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$,
  'apagar a conta do Bruno apaga as conquistas e o fuso dele'
);

select * from finish();
rollback;
