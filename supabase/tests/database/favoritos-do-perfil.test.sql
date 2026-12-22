-- Os seis favoritos do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 2), com duas contas, para
-- provar que ninguém vê nem muda os da outra. Tudo aqui é inventado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');

create function pg_temp.entrar_como(email_da_conta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = email_da_conta), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- O backlog da Ana, como no cenário "O que dá para escolher", e mais três concluídos para encher os seis.
insert into public.itens_do_backlog (id, usuario_id, id_na_fonte, midia, titulo, status) values
  ('00000000-0000-4000-8000-000000000001', 'a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL990000001W', 'livro', 'Duna de Teste', 'concluido'),
  ('00000000-0000-4000-8000-000000000002', 'a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-990000002', 'filme', 'Matrix de Teste', 'concluido'),
  ('00000000-0000-4000-8000-000000000003', 'a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-serie-990000003', 'serie', 'Ruptura de Teste', 'em_andamento'),
  ('00000000-0000-4000-8000-000000000004', 'a0a0a0a0-0000-4000-8000-00000000000a', 'ol-OL990000004W', 'livro', 'Hobbit de Teste', 'quero'),
  ('00000000-0000-4000-8000-000000000005', 'a0a0a0a0-0000-4000-8000-00000000000a', 'igdb-990000005', 'jogo', 'Órbita Zero', 'concluido'),
  ('00000000-0000-4000-8000-000000000006', 'a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-990000006', 'filme', 'Farol', 'concluido'),
  ('00000000-0000-4000-8000-000000000007', 'a0a0a0a0-0000-4000-8000-00000000000a', 'tmdb-filme-990000007', 'filme', 'Vidro', 'concluido'),
  ('00000000-0000-4000-8000-000000000008', 'b0b0b0b0-0000-4000-8000-00000000000b', 'tmdb-filme-990000008', 'filme', 'Lume do Bruno', 'concluido');
update public.itens_do_backlog set favorito = true where id in ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003');

create function pg_temp.obra(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-00000000000' || n)::uuid
$$;
create function pg_temp.obras(variadic n int[]) returns uuid[] language sql immutable as $$
  select array_agg(pg_temp.obra(cada) order by posicao) from unnest(n) with ordinality as lista(cada, posicao)
$$;
-- Os favoritos de quem entrou, na ordem, pelo título.
create function pg_temp.meus() returns text[] language sql as $$
  select coalesce(array_agg(item.titulo order by favorito.lugar), '{}')
    from public.favoritos_do_perfil favorito join public.itens_do_backlog item on item.id = favorito.item_id
$$;

select has_table('public', 'favoritos_do_perfil', 'os seis ficam numa tabela própria');
select has_function('public', 'guardar_favoritos', array['uuid[]'], 'uma função troca a lista inteira de uma vez');
select function_privs_are('public', 'guardar_favoritos', array['uuid[]'], 'authenticated', array['EXECUTE'], 'quem entrou guarda os seus');
select function_privs_are('public', 'guardar_favoritos', array['uuid[]'], 'anon', array[]::text[], 'quem não entrou não guarda');
select table_privs_are('public', 'favoritos_do_perfil', 'anon', array[]::text[], 'quem não entrou não lê');
select table_privs_are('public', 'favoritos_do_perfil', 'authenticated', array['SELECT'], 'pela tabela, só se lê: gravar é pela função');

-- ---------- A Ana escolhe, arruma e tira ----------

select pg_temp.entrar_como('ana@teste.quest');
select is(pg_temp.meus(), '{}'::text[], 'a Ana começa sem nenhum');

select lives_ok($$select public.guardar_favoritos(pg_temp.obras(2, 1, 3))$$, 'escolhe Matrix, Duna e Ruptura');
select is(pg_temp.meus(), array['Matrix de Teste', 'Duna de Teste', 'Ruptura de Teste'], 'e eles ficam na ordem que ela deu');

select lives_ok($$select public.guardar_favoritos(pg_temp.obras(3, 2, 1))$$, 'leva Ruptura para o primeiro lugar');
select is(pg_temp.meus(), array['Ruptura de Teste', 'Matrix de Teste', 'Duna de Teste'], 'e a ordem muda');

select lives_ok($$select public.guardar_favoritos(pg_temp.obras(3, 1))$$, 'tira Matrix');
select is(pg_temp.meus(), array['Ruptura de Teste', 'Duna de Teste'], 'e os outros ficam sem buraco');
select results_eq($$select lugar from public.favoritos_do_perfil order by lugar$$, $$values (1::smallint), (2::smallint)$$, 'nos lugares 1 e 2');

select lives_ok($$select public.guardar_favoritos('{}')$$, 'pode ficar sem nenhum');
select is(pg_temp.meus(), '{}'::text[], 'e a prateleira fica vazia');

-- ---------- O que pode entrar ----------

select lives_ok($$select public.guardar_favoritos(pg_temp.obras(1, 2, 3, 5, 6, 7))$$, 'seis obras cabem: concluídas e com o coração');
select is(cardinality(pg_temp.meus()), 6, 'e ficam as seis');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1, 2, 3, 5, 6, 7, 4))$$, '23514', null, 'sete não cabem');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1, 2, 3, 5, 6, 6))$$, '23505', null, 'nem a mesma obra em dois lugares');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1, 2, 3, 5, 6, 8))$$, '42501', null, 'nem uma obra do backlog de outra pessoa');
select throws_ok($$select public.guardar_favoritos(array['00000000-0000-4000-8000-0000000000ff'::uuid])$$, '42501', null, 'nem uma obra que não existe');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1, 4))$$, '23514', null, 'nem uma obra em Quero sem o coração');
select is(pg_temp.meus(), array['Duna de Teste', 'Matrix de Teste', 'Ruptura de Teste', 'Órbita Zero', 'Farol', 'Vidro'],
  'e, depois de cada recusa, os seis continuam como estavam');

-- Direto na tabela, sem a função, nada muda.
select throws_ok($$insert into public.favoritos_do_perfil (item_id, lugar) values (pg_temp.obra(4), 1)$$, '42501', null, 'não se escreve na tabela');
select throws_ok($$update public.favoritos_do_perfil set lugar = 6 where lugar = 1$$, '42501', null, 'nem se troca o lugar');
select throws_ok($$delete from public.favoritos_do_perfil$$, '42501', null, 'nem se apaga');

-- ---------- Os seis e o coração são escolhas separadas ----------

reset role;
update public.itens_do_backlog set favorito = false where id = pg_temp.obra(2);
update public.itens_do_backlog set status = 'em_andamento' where id in (pg_temp.obra(1), pg_temp.obra(2));
select pg_temp.entrar_como('ana@teste.quest');
select is(cardinality(pg_temp.meus()), 6, 'tirar o coração e a conclusão de Matrix, e a conclusão de Duna, não tiram as duas dos seis');
select lives_ok($$select public.guardar_favoritos(pg_temp.obras(2, 1, 3, 5, 6, 7))$$, 'e ela ainda arruma a ordem com as duas');
select lives_ok($$select public.guardar_favoritos(pg_temp.obras(1, 3, 5, 6, 7))$$, 'tira Matrix, que não tem mais o coração nem está concluída');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1, 3, 5, 6, 7, 2))$$, '23514', null, 'e aí Matrix não volta, porque não pode mais ser favorita');

reset role;
delete from public.itens_do_backlog where id = pg_temp.obra(3);
-- O XP da Ana antes de ela arrumar os favoritos de novo.
create temporary table xp_antes on commit drop as
  select coalesce(sum(xp), 0) as xp from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a';
select pg_temp.entrar_como('ana@teste.quest');
select is(pg_temp.meus(), array['Duna de Teste', 'Órbita Zero', 'Farol', 'Vidro'], 'tirar Ruptura do backlog tira dos seis, e os outros ocupam o lugar');
select lives_ok($$select public.guardar_favoritos(pg_temp.obras(1, 5, 6, 7))$$, 'e a lista continua gravando');

select results_eq($$select favorito from public.itens_do_backlog where id = pg_temp.obra(1)$$, $$values (false)$$, 'escolher Duna não ligou o coração');
reset role;
select is((select coalesce(sum(xp), 0) from public.eventos_de_xp where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'), (select xp from xp_antes), 'arrumar o perfil não dá XP');

-- ---------- O Bruno não vê nem muda os da Ana ----------

select pg_temp.entrar_como('bruno@teste.quest');
select is(pg_temp.meus(), '{}'::text[], 'o Bruno não vê os favoritos da Ana');
select is((select count(*)::int from public.favoritos_do_perfil), 0, 'nem pela tabela');
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1))$$, '42501', null, 'nem escolhe uma obra da Ana para ele');
select lives_ok($$select public.guardar_favoritos(pg_temp.obras(8))$$, 'e escolhe a dele');
select is(pg_temp.meus(), array['Lume do Bruno'], 'que fica só com ele');

reset role;
select pg_temp.entrar_como('ana@teste.quest');
select is(pg_temp.meus(), array['Duna de Teste', 'Órbita Zero', 'Farol', 'Vidro'], 'e os da Ana continuam os mesmos');

-- ---------- Os meus dados ----------

select results_eq(
  $$ select favorito ->> 'lugar', favorito ->> 'titulo', favorito ->> 'midia', favorito ->> 'id_na_fonte'
       from jsonb_array_elements(public.meus_dados() -> 'favoritos') favorito $$,
  $$ values ('1', 'Duna de Teste', 'livro', 'ol-OL990000001W'), ('2', 'Órbita Zero', 'jogo', 'igdb-990000005'),
            ('3', 'Farol', 'filme', 'tmdb-filme-990000006'), ('4', 'Vidro', 'filme', 'tmdb-filme-990000007') $$,
  'baixar os dados traz os favoritos, na ordem');

select set_config('request.jwt.claims', '', true);
select set_config('role', 'anon', true);
select throws_ok($$select public.guardar_favoritos(pg_temp.obras(1))$$, '42501', null, 'sem entrar, ninguém guarda');
reset role;

select * from finish();
rollback;
