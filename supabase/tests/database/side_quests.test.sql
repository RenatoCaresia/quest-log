-- Side quests (QL-07, docs/features/ql-07-quests-e-metas.feature): a pessoa cria e desiste pelas
-- funções do banco, e o banco dá e estorna a recompensa junto com a mudança no backlog que
-- completou ou desfez a quest. As regras são as de src/domain/quests/side-quests.ts, com os
-- mesmos casos de side-quests.test.ts.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(60);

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
  delete from public.side_quests where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
  delete from public.contas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
end;
$$;

-- Uma quest da Ana com a criação e o fim do prazo pedidos, sem passar pela função de criar.
create function pg_temp.quest_da_ana(
  midia text, quantidade integer, criada timestamptz, termina timestamptz, desistida timestamptz default null
) returns uuid language plpgsql as $$
declare
  nova uuid;
begin
  insert into public.side_quests (usuario_id, midia, quantidade, dias, criada_em, termina_em, desistida_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', midia, quantidade, 30, criada, termina, desistida)
  returning id into nova;
  return nova;
end;
$$;

-- Um item da Ana concluído pela primeira vez em `primeira`, sem passar pelas regras: o item e o
-- XP da conclusão, como os gatilhos teriam gravado. Com `de_novo`, ele foi desmarcado e concluído
-- outra vez nessa data; com status diferente de concluido, ele foi desmarcado depois.
create function pg_temp.concluido_da_ana(
  midia text, numero integer, primeira timestamptz, status text default 'concluido', de_novo timestamptz default null
) returns void language plpgsql as $$
declare
  xp integer := public.xp_do_item(midia, 'concluido', null, 'conclusao');
begin
  alter table public.itens_do_backlog disable trigger user;
  insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status, status_desde)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), midia, 'Item de teste', status,
            coalesce(de_novo, primeira));
  alter table public.itens_do_backlog enable trigger user;
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', xp, primeira);
  if status <> 'concluido' or de_novo is not null then
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
      values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', -xp, primeira + interval '1 minute');
  end if;
  if de_novo is not null then
    insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
      values ('a0a0a0a0-0000-4000-8000-00000000000a', pg_temp.id_de(midia, numero), 'conclusao', xp, de_novo);
  end if;
end;
$$;

-- O andamento de uma quest como texto: "estado contados recompensa [completada em]", em UTC.
create function pg_temp.andamento(quest uuid, agora timestamptz default now()) returns text language plpgsql as $$
begin
  return (select andamento.estado || ' ' || andamento.contados || ' ' || coalesce(andamento.recompensa::text, '-')
         || coalesce(' ' || to_char(andamento.completada_em at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), '')
    from public.andamento_das_side_quests('a0a0a0a0-0000-4000-8000-00000000000a', agora) andamento
   where andamento.id = quest);
end;
$$;

-- O XP que a quest já deu à Ana: a soma dos eventos dela.
create function pg_temp.xp_da_quest(quest uuid) returns integer language sql as $$
  select coalesce(sum(xp), 0)::integer from public.eventos_de_xp
   where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'quest' and id_na_fonte = quest::text
$$;

-- O dia de hoje em São Paulo e a meia-noite depois de `dias` dias, contando hoje.
create function pg_temp.fim_do_prazo(dias integer, fuso text default 'America/Sao_Paulo') returns timestamptz language sql as $$
  select (((now() at time zone fuso)::date + dias)::timestamp at time zone fuso)
$$;

-- A tabela e as permissões.
select has_table('public', 'side_quests', 'as side quests têm uma tabela');
select is_definer('public', 'criar_side_quest', array['text', 'integer', 'integer'], 'criar roda com os poderes do dono');
select is_definer('public', 'desistir_da_side_quest', array['uuid'], 'desistir roda com os poderes do dono');

-- Criar: "Concluir 3 jogos em 30 dias", que vai até a meia-noite depois do 30º dia, contando hoje.
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$select public.criar_side_quest('jogo', 3, 30)$$, 'a Ana cria uma quest de 3 jogos em 30 dias');
reset role;
select results_eq(
  $$select midia, quantidade::integer, dias::integer, termina_em = pg_temp.fim_do_prazo(30)
      from public.side_quests where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'$$,
  $$values ('jogo'::text, 3, 30, true)$$,
  'a quest guarda a mídia, a quantidade e o prazo, que vai até as 23:59 do 30º dia, contando hoje'
);

-- O prazo de 1 dia vai até hoje, às 23:59, no fuso da conta.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_side_quest('filme', 2, 1);
reset role;
select is(
  (select termina_em from public.side_quests where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  pg_temp.fim_do_prazo(1),
  'uma quest de 1 dia vai até a meia-noite de hoje para amanhã, em São Paulo'
);

select pg_temp.recomecar_a_ana();
insert into public.contas (usuario_id, fuso) values ('a0a0a0a0-0000-4000-8000-00000000000a', 'Asia/Tokyo');
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_side_quest('filme', 2, 1);
reset role;
select is(
  (select termina_em from public.side_quests where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  pg_temp.fim_do_prazo(1, 'Asia/Tokyo'),
  'com o fuso de Tóquio guardado na conta, o dia que vale é o de Tóquio'
);

-- A quantidade vai de 1 a 10, o prazo de 1 a 90 dias, e a mídia é uma das quatro ou qualquer uma.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$select public.criar_side_quest('filme', 0, 30)$$, '22023', 'quantidade', 'quantidade 0 não cria');
select lives_ok($$select public.criar_side_quest('filme', 1, 30)$$, 'quantidade 1 cria');
select lives_ok($$select public.criar_side_quest('filme', 10, 30)$$, 'quantidade 10 cria');
select throws_ok($$select public.criar_side_quest('filme', 11, 30)$$, '22023', 'quantidade', 'quantidade 11 não cria');
reset role;
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select throws_ok($$select public.criar_side_quest('filme', 2, 0)$$, '22023', 'prazo', 'prazo de 0 dias não cria');
select lives_ok($$select public.criar_side_quest('filme', 2, 90)$$, 'prazo de 90 dias cria');
select throws_ok($$select public.criar_side_quest('filme', 2, 91)$$, '22023', 'prazo', 'prazo de 91 dias não cria');
select throws_ok($$select public.criar_side_quest('musica', 2, 30)$$, '22023', 'midia', 'uma mídia que não existe não cria');
select lives_ok($$select public.criar_side_quest(null, 3, 30)$$, 'qualquer mídia cria');
reset role;

-- No máximo 3 ativas: com 2, cria a 3ª; com 3, não.
select pg_temp.recomecar_a_ana();
select pg_temp.entrar_como('ana@teste.quest');
select public.criar_side_quest('filme', 2, 30);
select public.criar_side_quest('jogo', 2, 30);
select lives_ok($$select public.criar_side_quest('livro', 2, 30)$$, 'com 2 ativas, a Ana cria a 3ª');
select throws_ok($$select public.criar_side_quest('serie', 2, 30)$$, '22023', 'limite', 'com 3 ativas, a Ana não cria a 4ª');
reset role;

-- As que falharam, as completadas e as desistidas não ocupam vaga.
select pg_temp.recomecar_a_ana();
select pg_temp.quest_da_ana('filme', 2, now() - interval '40 days', now() - interval '10 days');
select pg_temp.quest_da_ana('jogo', 1, now() - interval '5 days', now() + interval '25 days');
select pg_temp.concluido_da_ana('jogo', 1, now() - interval '1 day');
select pg_temp.quest_da_ana('livro', 2, now() - interval '5 days', now() + interval '25 days', now() - interval '1 day');
select pg_temp.quest_da_ana('filme', 2, now() - interval '5 days', now() + interval '25 days');
select pg_temp.quest_da_ana('serie', 2, now() - interval '5 days', now() + interval '25 days');
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  $$select public.criar_side_quest(null, 2, 30)$$,
  'com 2 ativas, 1 completada, 1 que falhou e 1 desistida, a Ana cria a 3ª ativa'
);
reset role;

-- O que conta: os itens da mídia concluídos agora, concluídos pela primeira vez dentro do prazo.
select pg_temp.recomecar_a_ana();
create temporary table quests (nome text primary key, id uuid);
-- Os testes leem os ids também como a Ana e o Bruno.
grant select on quests to authenticated;
insert into quests values
  ('tres jogos', pg_temp.quest_da_ana('jogo', 3, timestamptz '2026-12-10 15:00Z', timestamptz '2027-01-09 03:00Z'));
select pg_temp.concluido_da_ana('jogo', 1, timestamptz '2026-12-12 20:00Z');
select is(pg_temp.andamento((select id from quests where nome = 'tres jogos'), timestamptz '2026-12-13 12:00Z'), 'ativa 1 3000',
  'um jogo concluído depois de criar a quest avança o placar');

select pg_temp.concluido_da_ana('jogo', 2, timestamptz '2026-12-10 14:59:59.999Z');
select pg_temp.concluido_da_ana('jogo', 3, timestamptz '2026-12-01 12:00Z', 'concluido', timestamptz '2026-12-12 12:00Z');
select pg_temp.concluido_da_ana('jogo', 4, timestamptz '2027-01-09 03:00Z');
select pg_temp.concluido_da_ana('filme', 1, timestamptz '2026-12-12 20:00Z');
select pg_temp.concluido_da_ana('jogo', 5, timestamptz '2026-12-13 20:00Z', 'em_andamento');
select is(pg_temp.andamento((select id from quests where nome = 'tres jogos'), timestamptz '2027-01-20 12:00Z'), 'falhou 1 3000',
  'não contam: antes da criação, a primeira conclusão antes, a meia-noite do fim, outra mídia e um desmarcado; e o prazo passou');

select pg_temp.concluido_da_ana('jogo', 6, timestamptz '2026-12-10 15:00Z');
select pg_temp.concluido_da_ana('jogo', 7, timestamptz '2027-01-09 02:59:59.999Z');
select is(pg_temp.andamento((select id from quests where nome = 'tres jogos'), timestamptz '2027-01-20 12:00Z'), 'completada 3 3000 2027-01-09 02:59',
  'contam o instante da criação e o último milissegundo do prazo: completada, mesmo vista depois do prazo');

-- O fim do prazo, sem completar: um milissegundo antes, ainda ativa.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('vazia', pg_temp.quest_da_ana('jogo', 3, timestamptz '2026-12-10 15:00Z', timestamptz '2027-01-09 03:00Z'));
select is(pg_temp.andamento((select id from quests where nome = 'vazia'), timestamptz '2027-01-09 02:59:59.999Z'), 'ativa 0 3000',
  'um milissegundo antes do fim, a quest ainda está ativa');
select is(pg_temp.andamento((select id from quests where nome = 'vazia'), timestamptz '2027-01-09 03:00Z'), 'falhou 0 3000',
  'na meia-noite do fim, a quest falhou');

-- Completar: no item da quantidade pedida, e o placar para na meta.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('completa', pg_temp.quest_da_ana('jogo', 3, timestamptz '2026-12-10 15:00Z', timestamptz '2027-01-09 03:00Z'));
select pg_temp.concluido_da_ana('jogo', 1, timestamptz '2026-12-20 12:00Z');
select pg_temp.concluido_da_ana('jogo', 2, timestamptz '2026-12-11 12:00Z');
select pg_temp.concluido_da_ana('jogo', 3, timestamptz '2026-12-15 12:00Z');
select pg_temp.concluido_da_ana('jogo', 4, timestamptz '2026-12-22 12:00Z');
select is(pg_temp.andamento((select id from quests where nome = 'completa'), timestamptz '2026-12-23 12:00Z'), 'completada 3 3000 2026-12-20 12:00',
  'completada na data do 3º jogo; o 4º não muda nada');

-- Qualquer mídia: a recompensa é a metade da soma do XP dos itens que completaram.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('qualquer', pg_temp.quest_da_ana(null, 3, timestamptz '2026-12-10 15:00Z', timestamptz '2027-01-09 03:00Z'));
select pg_temp.concluido_da_ana('filme', 1, timestamptz '2026-12-11 12:00Z');
select is(pg_temp.andamento((select id from quests where nome = 'qualquer'), timestamptz '2026-12-12 12:00Z'), 'ativa 1 -',
  'qualquer mídia ativa: a recompensa é a calcular');
select pg_temp.concluido_da_ana('serie', 1, timestamptz '2026-12-12 12:00Z');
select pg_temp.concluido_da_ana('livro', 1, timestamptz '2026-12-13 12:00Z');
select pg_temp.concluido_da_ana('jogo', 1, timestamptz '2026-12-14 12:00Z');
select is(pg_temp.andamento((select id from quests where nome = 'qualquer'), timestamptz '2026-12-20 12:00Z'), 'completada 3 1750 2026-12-13 12:00',
  'qualquer mídia: (500 + 1.500 + 1.500) ÷ 2, sem o jogo, que veio depois');

-- Desistida: não completa mais.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('desistida', pg_temp.quest_da_ana('jogo', 1, timestamptz '2026-12-10 15:00Z', timestamptz '2027-01-09 03:00Z', timestamptz '2026-12-11 12:00Z'));
select pg_temp.concluido_da_ana('jogo', 1, timestamptz '2026-12-12 12:00Z');
select is(pg_temp.andamento((select id from quests where nome = 'desistida'), timestamptz '2026-12-13 12:00Z'), 'desistida 1 1000',
  'a quest desistida não completa, mesmo com o jogo');

-- A recompensa, pelos gatilhos: a Ana tem "Concluir 2 filmes em 7 dias" e Matrix já contou.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('dois filmes', pg_temp.quest_da_ana('filme', 2, now() - interval '1 day', now() + interval '6 days'));
select pg_temp.concluido_da_ana('filme', 603, now() - interval '1 hour');
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-438631', 'filme', 'Duna', 'em_andamento');
alter table public.itens_do_backlog enable trigger user;

select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-438631';
reset role;
select is(pg_temp.xp_da_quest((select id from quests where nome = 'dois filmes')), 500,
  'concluir Duna completa a quest, e a Ana ganha os 500 XP dela');
select is(
  (select count(*)::integer from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'quest'),
  1,
  'a recompensa é um evento de XP só'
);
select ok(
  exists (select 1 from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and conquista = 'missao-cumprida'),
  'a primeira quest completada desbloqueia a Missão Cumprida'
);
select is(
  (select coalesce(sum(xp), 0)::integer from public.eventos_de_xp
    where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'conquista' and id_na_fonte = 'missao-cumprida'),
  500,
  'a Missão Cumprida dá os seus 500 XP'
);

-- Desfazer: desmarcar Matrix estorna a recompensa, e a quest volta a ficar ativa.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_quest((select id from quests where nome = 'dois filmes')), 0, 'desmarcar Matrix estorna os 500 XP da quest');
select is(pg_temp.andamento((select id from quests where nome = 'dois filmes')), 'ativa 1 500', 'a quest volta a ficar ativa, com 1 / 2');
select ok(
  exists (select 1 from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and conquista = 'missao-cumprida'),
  'a Missão Cumprida fica, mesmo com a quest desfeita'
);

-- Concluir Matrix de novo, ainda no prazo, completa a quest outra vez: no total, os 500 XP uma vez.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_quest((select id from quests where nome = 'dois filmes')), 500, 'concluir Matrix de novo devolve os 500 XP, uma vez');
select is(
  (select coalesce(sum(xp), 0)::integer from public.eventos_de_xp
    where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'conquista' and id_na_fonte = 'missao-cumprida'),
  500,
  'a Missão Cumprida não dá XP de novo'
);

-- Tirar Duna do backlog faz o mesmo que desmarcar.
select pg_temp.entrar_como('ana@teste.quest');
delete from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631';
reset role;
select is(pg_temp.xp_da_quest((select id from quests where nome = 'dois filmes')), 0, 'tirar Duna do backlog estorna os 500 XP da quest');

-- Mudar o que não é status não mexe na quest.
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set favorito = true where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(
  (select count(*)::integer from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' and motivo = 'quest'),
  4,
  'marcar favorito não grava nada da quest: só ganhar, estornar, ganhar e estornar'
);

-- Uma quest completada depois do prazo, desfeita: falhou, sem a recompensa.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('vencida', pg_temp.quest_da_ana('filme', 1, now() - interval '20 days', now() - interval '10 days'));
select pg_temp.concluido_da_ana('filme', 603, now() - interval '15 days');
select public.acertar_as_side_quests('a0a0a0a0-0000-4000-8000-00000000000a');
select is(pg_temp.xp_da_quest((select id from quests where nome = 'vencida')), 250, 'a quest de 1 filme completada no prazo dá a recompensa: 500 ÷ 2');
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'em_andamento' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(pg_temp.xp_da_quest((select id from quests where nome = 'vencida')), 0, 'desmarcada depois do prazo, a quest perde a recompensa');
select is(pg_temp.andamento((select id from quests where nome = 'vencida')), 'falhou 0 250', 'e aparece como falhou');
select public.acertar_as_side_quests('a0a0a0a0-0000-4000-8000-00000000000a');
select is(pg_temp.xp_da_quest((select id from quests where nome = 'vencida')), 0, 'acertar de novo não muda nada');

-- Uma conclusão conta para todas as quests em que ela cabe.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('um filme', pg_temp.quest_da_ana('filme', 1, now() - interval '1 day', now() + interval '6 days')),
  ('um item', pg_temp.quest_da_ana(null, 1, now() - interval '1 day', now() + interval '6 days'));
alter table public.itens_do_backlog disable trigger user;
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status)
  values ('a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-603', 'filme', 'Matrix', 'em_andamento');
alter table public.itens_do_backlog enable trigger user;
select pg_temp.entrar_como('ana@teste.quest');
update public.itens_do_backlog set status = 'concluido' where id_na_fonte = 'tmdb-filme-603';
reset role;
select is(
  pg_temp.xp_da_quest((select id from quests where nome = 'um filme')) + pg_temp.xp_da_quest((select id from quests where nome = 'um item')),
  500,
  'Matrix completa as duas quests: 250 XP de cada'
);

-- Desistir: só da própria quest, e só da ativa.
select pg_temp.recomecar_a_ana();
insert into quests values
  ('ativa', pg_temp.quest_da_ana('jogo', 3, now() - interval '1 day', now() + interval '20 days')),
  ('ja completada', pg_temp.quest_da_ana('filme', 1, now() - interval '5 days', now() + interval '20 days')),
  ('ja falhou', pg_temp.quest_da_ana('filme', 2, now() - interval '30 days', now() - interval '1 day'));
select pg_temp.concluido_da_ana('filme', 1, now() - interval '2 days');
insert into public.side_quests (id, usuario_id, midia, quantidade, dias, criada_em, termina_em)
  values ('c0c0c0c0-0000-4000-8000-00000000000c', 'b0b0b0b0-0000-4000-8000-00000000000b', 'jogo', 2, 30, now(), now() + interval '30 days');

select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  format('select public.desistir_da_side_quest(%L)', (select id from quests where nome = 'ativa')),
  'a Ana desiste da quest ativa'
);
select throws_ok(
  format('select public.desistir_da_side_quest(%L)', (select id from quests where nome = 'ja completada')),
  '22023', 'nao-ativa', 'a Ana não desiste da completada'
);
select throws_ok(
  format('select public.desistir_da_side_quest(%L)', (select id from quests where nome = 'ja falhou')),
  '22023', 'nao-ativa', 'a Ana não desiste da que falhou'
);
select throws_ok(
  $$select public.desistir_da_side_quest('c0c0c0c0-0000-4000-8000-00000000000c')$$,
  '22023', 'nao-ativa', 'a Ana não desiste da quest do Bruno'
);
reset role;
select is(pg_temp.andamento((select id from quests where nome = 'ativa')), 'desistida 0 3000', 'a quest da Ana fica desistida');
select ok(
  (select desistida_em is null from public.side_quests where id = 'c0c0c0c0-0000-4000-8000-00000000000c'),
  'a quest do Bruno continua como estava'
);

-- Cada um vê só as próprias quests, e ninguém grava na tabela fora das funções.
select pg_temp.entrar_como('bruno@teste.quest');
select results_eq(
  $$select id from public.side_quests$$,
  $$values ('c0c0c0c0-0000-4000-8000-00000000000c'::uuid)$$,
  'o Bruno vê só a quest dele'
);
select throws_ok(
  $$insert into public.side_quests (usuario_id, midia, quantidade, dias, termina_em)
      values ('b0b0b0b0-0000-4000-8000-00000000000b', 'jogo', 1, 1, now())$$,
  '42501', null, 'o Bruno não cria quest pela tabela'
);
select throws_ok(
  $$update public.side_quests set termina_em = now() + interval '90 days'$$,
  '42501', null, 'o Bruno não muda o prazo pela tabela'
);
select throws_ok($$delete from public.side_quests$$, '42501', null, 'o Bruno não apaga quest pela tabela');
select throws_ok(
  $$select public.acertar_as_side_quests('b0b0b0b0-0000-4000-8000-00000000000b')$$,
  '42501', null, 'o Bruno não roda o acerto da recompensa'
);
select throws_ok(
  $$select * from public.andamento_das_side_quests('a0a0a0a0-0000-4000-8000-00000000000a', now())$$,
  '42501', null, 'o Bruno não lê o andamento das quests da Ana'
);
reset role;

-- Quem não entrou não lê nem cria quests.
set local role anon;
select throws_ok($$select * from public.side_quests$$, '42501', null, 'sem login, ninguém lê quests');
select throws_ok($$select public.criar_side_quest('jogo', 1, 1)$$, '42501', null, 'sem login, ninguém cria quests');
select throws_ok(
  $$select public.desistir_da_side_quest('c0c0c0c0-0000-4000-8000-00000000000c')$$,
  '42501', null, 'sem login, ninguém desiste de quests'
);
reset role;

-- Apagar a conta leva junto as quests.
delete from auth.users where id = 'b0b0b0b0-0000-4000-8000-00000000000b';
select is_empty(
  $$select 1 from public.side_quests where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'$$,
  'apagar a conta do Bruno apaga as quests dele'
);

select * from finish();
rollback;
