-- O backlog de cada pessoa (QL-03, docs/features/ql-03-adicionar.feature).
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- A Ana e o Bruno, duas contas do Quest Log.
insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

-- Entra como uma das contas, como o Supabase faz a cada pedido do app: o papel
-- "authenticated" e o "sub" do token, que o auth.uid() lê.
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

select has_table('public', 'itens_do_backlog', 'o backlog de cada pessoa tem uma tabela');

-- Adicionar: entra como "Quero".
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, ano)
    values ('tmdb-filme-438631', 'filme', 'Duna', 2021)$$,
  'a Ana adiciona o filme "Duna" ao backlog dela'
);
select is(
  (select status from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631'),
  'quero',
  'o filme entra no backlog da Ana como "Quero"'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, status)
    values ('tmdb-serie-90228', 'serie', 'Duna: A Profecia', 'concluido')$$,
  '42501',
  null,
  'ao adicionar, não dá para escolher o status: ele sempre começa em "Quero"'
);

-- Cada título entra uma vez só, mesmo com um toque duplo ou duas abas.
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, ano)
    values ('tmdb-filme-438631', 'filme', 'Duna', 2021)$$,
  '23505',
  null,
  'o filme "Duna" não entra duas vezes no backlog da Ana'
);
select lives_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, autoria, ano)
    values ('ol-OL893415W', 'livro', 'Duna', 'Frank Herbert', 1965)$$,
  'o livro "Duna" entra também: o mesmo título em outra mídia é outro item'
);

-- Arrange: o mesmo usuário pode começar um livro de qualquer uma das fontes.
-- Act / Assert: o id do volume e a capa são verificados também quando não vêm da tela.
select lives_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, capa)
    values ('gb-livro_1-a', 'livro', 'Uma memória chamada império',
      'https://books.google.com/books/content?id=livro_1-a&printsec=frontcover&img=1&zoom=1')$$,
  'adicionar_VolumeDoGoogleComCapa_EntraNoBacklog'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('gb-livro_1-a', 'livro', 'Outra vez')$$,
  '23505', null, 'adicionar_VolumeRepetido_Recusa'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('gb-', 'livro', 'Sem id')$$,
  '23514', null, 'adicionar_IdDeVolumeVazio_Recusa'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('gb-um/dois', 'livro', 'Caminho')$$,
  '23514', null, 'adicionar_IdComBarra_Recusa'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('gb-outro', 'filme', 'Filme')$$,
  '23514', null, 'adicionar_VolumeComoFilme_Recusa'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, capa)
    values ('gb-outro', 'livro', 'Desvio', 'https://books.google.com/url?q=https://exemplo.test/')$$,
  '23514', null, 'adicionar_LinkQueNaoEDaCapa_Recusa'
);

-- Só entram dados no formato da busca.
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('igdb-1942', 'filme', 'Dune')$$,
  '23514',
  null,
  'a mídia tem que combinar com a fonte: um id do IGDB é sempre de jogo'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-podcast-1', 'podcast', 'Duna')$$,
  '23514',
  null,
  'só entram as quatro mídias: filme, série, jogo e livro'
);
select lives_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, capa)
    values ('igdb-2000', 'jogo', 'Dune 2000', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2abc.jpg')$$,
  'a capa do IGDB entra'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, capa)
    values ('igdb-2001', 'jogo', 'Dune 2001', 'https://rastreador.exemplo/pixel.gif')$$,
  '23514',
  null,
  'uma capa de fora das fontes não entra (ela vira uma imagem na tela)'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, capa)
    values ('tmdb-filme-1', 'filme', 'Duna', 'http://image.tmdb.org/t/p/w342/duna.jpg')$$,
  '23514',
  null,
  'a capa só entra com https'
);

-- O tamanho dos textos, no limite: título de 1 a 300 letras; autoria e título original, até 300.
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-2', 'filme', '')$$,
  '23514',
  null,
  'um título vazio não entra'
);
select lives_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-3', 'filme', repeat('a', 300))$$,
  'um título de 300 letras entra'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('tmdb-filme-4', 'filme', repeat('a', 301))$$,
  '23514',
  null,
  'um título de 301 letras não entra'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, autoria) values ('tmdb-filme-5', 'filme', 'Duna', repeat('a', 301))$$,
  '23514',
  null,
  'uma autoria de 301 letras não entra'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo, titulo_original) values ('tmdb-filme-6', 'filme', 'Duna', repeat('a', 301))$$,
  '23514',
  null,
  'um título original de 301 letras não entra'
);

-- Desfazer, logo depois de adicionar.
select lives_ok(
  $$delete from public.itens_do_backlog where id_na_fonte = 'ol-OL893415W'$$,
  'a Ana tira o livro do backlog dela (o "Desfazer" do aviso)'
);
-- Um delete barrado pelo RLS não dá erro, só não apaga: por isso, confere que saiu.
select is_empty(
  $$select 1 from public.itens_do_backlog where id_na_fonte = 'ol-OL893415W'$$,
  'o livro não está mais no backlog da Ana'
);
reset role;

-- O backlog é só de quem adicionou.
select pg_temp.entrar_como('bruno@teste.quest');
select is_empty(
  $$select 1 from public.itens_do_backlog$$,
  'o Bruno não vê nada do backlog da Ana'
);
select throws_ok(
  $$insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo)
    values ('a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL893415W', 'livro', 'Duna')$$,
  '42501',
  null,
  'o Bruno não grava nada no backlog da Ana'
);
-- Sem "where": aí o Postgres só confere a política de apagar, e não a de ver.
delete from public.itens_do_backlog;
reset role;
select isnt(
  (select count(*) from public.itens_do_backlog where id_na_fonte = 'tmdb-filme-438631' and usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'),
  0::bigint,
  'o Bruno não tira nada do backlog da Ana'
);

-- O status é sempre um dos cinco de docs/regras-do-jogo.md (mudar o status é da QL-04).
select throws_ok(
  $$update public.itens_do_backlog set status = 'zerado'$$,
  '23514',
  null,
  'só existem os status Quero, Em andamento, Pausado, Concluído e Abandonado'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.itens_do_backlog'::regclass),
  true,
  'o backlog tem o RLS ligado'
);

-- Quem não entrou (o papel "anon", da chave pública do app) não lê nem grava nada.
set local role anon;
select throws_ok(
  $$select 1 from public.itens_do_backlog$$,
  '42501',
  null,
  'sem entrar, ninguém lê backlog nenhum'
);
select throws_ok(
  $$insert into public.itens_do_backlog (id_na_fonte, midia, titulo) values ('igdb-1', 'jogo', 'Dune')$$,
  '42501',
  null,
  'sem entrar, ninguém grava no backlog'
);
reset role;

select * from finish();
rollback;
