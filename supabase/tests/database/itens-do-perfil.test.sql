-- Os itens do Perfil que se ganham (QL-13, docs/features/ql-13-perfil.feature, fatia 9, e docs/regras-do-jogo.md,
-- "Itens do Perfil"), com três contas: o banco dá, guarda para sempre e só deixa vestir o que é da pessoa.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest'),
  ('c0c0c0c0-0000-4000-8000-00000000000c', 'caio@teste.quest');
create function pg_temp.ana() returns uuid language sql immutable as $$ select 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid $$;
create function pg_temp.bruno() returns uuid language sql immutable as $$ select 'b0b0b0b0-0000-4000-8000-00000000000b'::uuid $$;
create function pg_temp.caio() returns uuid language sql immutable as $$ select 'c0c0c0c0-0000-4000-8000-00000000000c'::uuid $$;

create function pg_temp.entrar_como(dono uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', dono, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Os itens de uma pessoa, em ordem alfabética.
create function pg_temp.itens(dono uuid) returns text language sql as $$
  select coalesce(string_agg(item, ' ' order by item), '') from public.itens_ganhos where usuario_id = dono
$$;
-- Apaga o que uma conta tem, sem passar pelas regras: é a preparação.
create function pg_temp.recomecar(dono uuid) returns void language plpgsql as $$
begin
  delete from public.contas where usuario_id = dono;
  delete from public.itens_ganhos where usuario_id = dono;
  delete from public.metas_anuais where usuario_id = dono;
  delete from public.eventos_de_xp where usuario_id = dono;
end;
$$;
create function pg_temp.dar_xp(dono uuid, motivo text, origem text, valor int) returns void language sql as $$
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp) values (dono, origem, motivo, valor)
$$;

-- ---------- Os níveis ----------

create function pg_temp.itens_com(valor int) returns text language plpgsql as $$
begin
  perform pg_temp.recomecar(pg_temp.ana());
  perform pg_temp.dar_xp(pg_temp.ana(), 'conclusao', 'tmdb-filme-1', valor);
  return pg_temp.itens(pg_temp.ana());
end;
$$;
select is(pg_temp.itens_com(xp), itens, format('%s XP dão: %s', xp, coalesce(nullif(itens, ''), 'nada')))
  from (values
    (2999, ''),
    (3000, 'avatar:fita'),
    (3001, 'avatar:fita'),
    (9999, 'avatar:fita'),
    (10000, 'avatar:fita moldura:carretel'),
    (27999, 'avatar:fita moldura:carretel'),
    (28000, 'avatar:fita fundo:locadora moldura:carretel'),
    (28001, 'avatar:fita fundo:locadora moldura:carretel'),
    (44999, 'avatar:fita fundo:locadora moldura:carretel'),
    (45000, 'avatar:fita fundo:locadora moldura:carretel moldura:neon'),
    (65999, 'avatar:fita fundo:locadora moldura:carretel moldura:neon'),
    (66000, 'avatar:fantasma avatar:fita fundo:locadora moldura:carretel moldura:neon'),
    (104999, 'avatar:fantasma avatar:fita fundo:locadora moldura:carretel moldura:neon'),
    (105000, 'avatar:fantasma avatar:fita fundo:farol fundo:locadora moldura:carretel moldura:neon'),
    (189999, 'avatar:fantasma avatar:fita fundo:farol fundo:locadora moldura:carretel moldura:neon'),
    (190000, 'avatar:fantasma avatar:fita avatar:foguete fundo:farol fundo:fora-do-ar fundo:locadora moldura:carretel moldura:neon'),
    (434999, 'avatar:fantasma avatar:fita avatar:foguete fundo:farol fundo:fora-do-ar fundo:locadora moldura:carretel moldura:neon'),
    (435000, 'avatar:fantasma avatar:fita avatar:foguete fundo:farol fundo:fora-do-ar fundo:locadora moldura:carretel moldura:neon moldura:ouro')
  ) casos(xp, itens);

-- ---------- As metas anuais ----------

-- Uma meta completada é a que tem a recompensa no extrato. O XP fica baixo, para não chegar a nenhum nível.
create function pg_temp.itens_com_a_meta(da_midia text, pede int, valor int default 1) returns text language plpgsql as $$
declare meta uuid;
begin
  perform pg_temp.recomecar(pg_temp.ana());
  insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
    values (pg_temp.ana(), da_midia, 2025, pede, '2025-01-01 03:00Z', '2026-01-01 03:00Z') returning id into meta;
  perform pg_temp.dar_xp(pg_temp.ana(), 'meta', meta::text, valor);
  return pg_temp.itens(pg_temp.ana());
end;
$$;
select is(pg_temp.itens_com_a_meta(midia, pede), itens, format('uma meta de %s (%s) dá: %s', pede, midia, coalesce(nullif(itens, ''), 'nada')))
  from (values
    ('filme', 11, ''), ('filme', 12, 'fundo:sala-escura titulo:primeira-fila'), ('filme', 13, 'fundo:sala-escura titulo:primeira-fila'),
    ('serie', 3, ''), ('serie', 4, 'fundo:barras-de-cor titulo:so-mais-um-episodio'), ('serie', 5, 'fundo:barras-de-cor titulo:so-mais-um-episodio'),
    ('livro', 3, ''), ('livro', 4, 'fundo:luz-de-leitura titulo:rato-de-sebo'), ('livro', 5, 'fundo:luz-de-leitura titulo:rato-de-sebo'),
    ('jogo', 2, ''), ('jogo', 3, 'fundo:fliperama titulo:ultima-ficha'), ('jogo', 4, 'fundo:fliperama titulo:ultima-ficha')
  ) casos(midia, pede, itens);

-- Uma meta que ainda não foi completada não vale, mesmo com o XP de outra coisa entrando.
select pg_temp.recomecar(pg_temp.ana());
insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
  values (pg_temp.ana(), 'filme', 2025, 12, '2025-01-01 03:00Z', '2026-01-01 03:00Z');
select pg_temp.dar_xp(pg_temp.ana(), 'conclusao', 'tmdb-filme-1', 500);
select is(pg_temp.itens(pg_temp.ana()), '', 'uma meta em andamento não dá nada');

-- ---------- As quests ----------

create function pg_temp.completar(quantas int, do_tipo text) returns void language sql as $$
  select pg_temp.dar_xp(pg_temp.ana(), do_tipo, gen_random_uuid()::text, 1) from generate_series(1, quantas)
$$;
select pg_temp.recomecar(pg_temp.ana());
select pg_temp.completar(1, 'quest');
select is(pg_temp.itens(pg_temp.ana()), 'moldura:pelicula', 'a primeira quest dá a moldura Película');
select pg_temp.completar(8, 'quest');
select is(pg_temp.itens(pg_temp.ana()), 'moldura:pelicula', 'com 9 quests, o Projetor continua trancado');
select pg_temp.completar(1, 'grupo');
select is(pg_temp.itens(pg_temp.ana()), 'avatar:projetor moldura:pelicula', 'a 10ª dá o Projetor, e a em conjunto conta');

select pg_temp.recomecar(pg_temp.ana());
select pg_temp.completar(1, 'grupo');
select is(pg_temp.itens(pg_temp.ana()), 'moldura:pelicula', 'a primeira quest pode ser em conjunto');
select pg_temp.completar(8, 'quest');
select pg_temp.dar_xp(pg_temp.ana(), 'quest', 'repetida', valor) from (values (1), (-1)) v(valor);
select pg_temp.recomecar(pg_temp.bruno());
select pg_temp.dar_xp(pg_temp.bruno(), 'quest', 'quest-' || n, 1) from generate_series(1, 9) n;
select pg_temp.dar_xp(pg_temp.bruno(), 'quest', 'quest-1', -1);
select pg_temp.dar_xp(pg_temp.bruno(), 'quest', 'quest-1', 1);
select is(pg_temp.itens(pg_temp.bruno()), 'moldura:pelicula', 'desfazer e completar a mesma quest não conta duas vezes');

-- ---------- Para sempre ----------

select pg_temp.itens_com(28000);
update public.itens_ganhos set ganho_em = '2026-05-10 15:00Z' where usuario_id = pg_temp.ana();
select pg_temp.dar_xp(pg_temp.ana(), 'conclusao', 'tmdb-filme-1', -28000);
select is(pg_temp.itens(pg_temp.ana()), 'avatar:fita fundo:locadora moldura:carretel', 'voltar de nível não tira nada');
select pg_temp.dar_xp(pg_temp.ana(), 'conclusao', 'tmdb-filme-1', 28000);
select is((select array_agg(distinct ganho_em) from public.itens_ganhos where usuario_id = pg_temp.ana()), array['2026-05-10 15:00Z'::timestamptz], 'e cumprir de novo não muda o dia nem repete');

-- ---------- Pelo caminho de verdade ----------

-- Caio conclui um filme com uma quest de um filme: o item vem na mesma ação, e o XP é só o da conclusão e o da quest.
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo, status) values (pg_temp.caio(), 'tmdb-filme-990000001', 'filme', 'Farol de Sal', 'quero');
select pg_temp.entrar_como(pg_temp.caio());
select public.criar_side_quest('filme', 1, 30);
select public.mudar_item('tmdb-filme-990000001', '{"status":"concluido"}');
reset role;
select is(pg_temp.itens(pg_temp.caio()), 'moldura:pelicula', 'completar uma quest de verdade dá a moldura');
select is((select sum(xp)::int from public.eventos_de_xp where usuario_id = pg_temp.caio()), 750, 'e o item não dá XP');

-- ---------- Quem já tinha direito ----------

select pg_temp.itens_com(36000);
select pg_temp.completar(1, 'quest');
delete from public.itens_ganhos;
select public.dar_os_itens_de_antes();
select is(pg_temp.itens(pg_temp.ana()), 'avatar:fita fundo:locadora moldura:carretel moldura:pelicula', 'quem está no nível 9 e já completou uma quest ganha os quatro');
select public.dar_os_itens_de_antes();
select is((select count(*)::int from public.itens_ganhos where usuario_id = pg_temp.ana()), 4, 'rodar de novo não repete');

-- ---------- Vestir ----------

select pg_temp.entrar_como(pg_temp.ana());
select lives_ok($$ insert into public.contas (fundo, avatar, moldura) values ('locadora', 'fita', 'pelicula') $$, 'a Ana veste o que ganhou');
select throws_ok(format('update public.contas set %s = %L', coluna, valor), '23514', 'item_trancado', format('não veste %s %s, que não ganhou', coluna, valor))
  from (values ('fundo', 'farol'), ('avatar', 'foguete'), ('moldura', 'ouro'), ('titulo', 'rato-de-sebo')) v(coluna, valor);
select throws_ok(format('update public.contas set %s = %L', coluna, valor), '23514', null, format('nem %s %s, que não existe', coluna, valor))
  from (values ('fundo', 'castelo'), ('avatar', 'dragao'), ('moldura', 'prata'), ('titulo', 'Rainha')) v(coluna, valor);
select lives_ok($$ update public.contas set fundo = 'telhados', avatar = 'livro', moldura = 'quatro-cores', titulo = null $$, 'os livres continuam livres');
select lives_ok($$ update public.contas set fundo = 'locadora' $$, 'e ela volta ao que ganhou');

-- Bruno não ganhou nada disso, e o que é da Ana não serve para ele.
select pg_temp.entrar_como(pg_temp.bruno());
select throws_ok($$ insert into public.contas (fundo) values ('locadora') $$, '23514', 'item_trancado', 'o item de uma pessoa não serve para outra');

reset role;
select pg_temp.dar_xp(pg_temp.ana(), 'conclusao', 'tmdb-filme-1', -36000);
select is((select fundo from public.contas where usuario_id = pg_temp.ana()), 'locadora', 'voltar de nível não tira o que está em uso');
select pg_temp.entrar_como(pg_temp.ana());
select lives_ok($$ update public.contas set biografia = 'Outra frase.' $$, 'e ela continua podendo mudar o resto do cartão');

-- ---------- Sem usar a tela ----------

select throws_ok($$ insert into public.itens_ganhos (usuario_id, item) values (auth.uid(), 'moldura:ouro') $$, '42501', null, 'ninguém se dá um item');
select throws_ok($$ update public.itens_ganhos set ganho_em = now() $$, '42501', null, 'nem muda o dia');
select throws_ok($$ delete from public.itens_ganhos $$, '42501', null, 'nem apaga');
select throws_ok($$ select public.dar_os_itens(auth.uid()) $$, '42501', null, 'nem chama quem dá');
select throws_ok($$ select public.dar_os_itens_de_antes() $$, '42501', null, 'nem o acerto');
select results_eq($$ select distinct usuario_id from public.itens_ganhos $$, $$ select pg_temp.ana() $$, 'cada um lê só os seus');
select is(public.quests_completadas(), 1, 'a Ana tem uma quest completada');
select pg_temp.entrar_como(pg_temp.bruno());
select is(public.quests_completadas(), 9, 'e o Bruno, nove');
reset role;
set local role anon;
select throws_ok($$ select * from public.itens_ganhos $$, '42501', null, 'quem não entrou não lê nada');
select throws_ok($$ select public.quests_completadas() $$, '42501', null, 'nem conta as quests');
reset role;

-- ---------- O título, os amigos e a cópia ----------

insert into public.itens_ganhos (usuario_id, item) values (pg_temp.ana(), 'titulo:rato-de-sebo');
select pg_temp.entrar_como(pg_temp.ana());
select lives_ok($$ update public.contas set titulo = 'rato-de-sebo' $$, 'a Ana usa o título que ganhou');
select is(public.meus_dados() #>> '{conta,titulo}', 'rato-de-sebo', 'a cópia dos dados leva o título em uso');
select is(jsonb_array_length(public.meus_dados() -> 'itens_do_perfil'), 5, 'e os itens ganhos');
select ok((public.meus_dados() #> '{itens_do_perfil,0}') ? 'ganho_em' and not (public.meus_dados() #> '{itens_do_perfil,0}') ? 'usuario_id', 'com o dia, sem o id da conta');
reset role;
insert into social.pessoas (dono) values (pg_temp.ana()), (pg_temp.bruno()) on conflict do nothing;
insert into public.contas (usuario_id) values (pg_temp.bruno()) on conflict do nothing;
insert into social.lacos (de, para, aceite) values (pg_temp.ana(), pg_temp.bruno(), now());
select is(social.cartao(pg_temp.bruno(), pg_temp.ana(), true) ->> 'titulo', 'rato-de-sebo', 'o amigo vê o título');
select is(social.cartao(pg_temp.bruno(), pg_temp.ana(), true) ->> 'fundo', 'locadora', 'e o fundo');
select is(social.cartao(pg_temp.caio(), pg_temp.ana(), true) ->> 'titulo', null, 'quem não é amigo não vê o título');

select * from finish();
rollback;
