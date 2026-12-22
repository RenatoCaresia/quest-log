-- As conquistas fixadas no Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 7), com duas contas, para
-- provar que ninguém vê nem muda as da outra. Tudo aqui é inventado: o catálogo verdadeiro é privado.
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

-- Quatro descobertas da Ana e uma do Bruno.
insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, ativa)
  select 'teste-fixar-' || n, 9100 + n, 'inventado', 'Fixar ' || n, 'Uma frase.', 'incomum', 500, 'combinacao', 1, false from generate_series(1, 5) n;
insert into public.descobertas (id, usuario_id, conquista_id, nome, frase, raridade, xp, obras, descoberta_em)
  select ('00000000-0000-4000-8000-00000000000' || feita.n)::uuid,
         case when feita.n = 5 then 'b0b0b0b0-0000-4000-8000-00000000000b'::uuid else 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid end,
         conquista.id, feita.nome, conquista.frase, conquista.raridade, conquista.xp, '[]', '2026-12-01 15:00Z'
    from (values (1, 'Dois Faróis'), (2, 'Três Portas'), (3, 'Luz Acesa'), (4, 'Maré Cheia'), (5, 'Farol do Bruno')) feita(n, nome)
    join segredos.conquistas conquista on conquista.codigo = 'teste-fixar-' || feita.n;

create function pg_temp.descobertas(variadic n int[]) returns uuid[] language sql immutable as $$
  select array_agg(('00000000-0000-4000-8000-00000000000' || cada)::uuid order by posicao) from unnest(n) with ordinality as lista(cada, posicao)
$$;
-- As fixadas de quem entrou, na ordem, pelo nome.
create function pg_temp.minhas() returns text[] language sql as $$
  select coalesce(array_agg(descoberta.nome order by fixada.lugar), '{}')
    from public.conquistas_fixadas fixada join public.descobertas descoberta on descoberta.id = fixada.descoberta_id
$$;

select has_table('public', 'conquistas_fixadas', 'as fixadas ficam numa tabela própria');
select has_function('public', 'guardar_fixadas', array['uuid[]'], 'uma função troca a lista inteira de uma vez');
select function_privs_are('public', 'guardar_fixadas', array['uuid[]'], 'authenticated', array['EXECUTE'], 'quem entrou guarda as suas');
select function_privs_are('public', 'guardar_fixadas', array['uuid[]'], 'anon', array[]::text[], 'quem não entrou não guarda');
select table_privs_are('public', 'conquistas_fixadas', 'anon', array[]::text[], 'quem não entrou não lê');
select table_privs_are('public', 'conquistas_fixadas', 'authenticated', array['SELECT'], 'pela tabela, só se lê: gravar é pela função');

-- ---------- A Ana fixa, troca e tira ----------

create temporary table xp_antes on commit drop as select count(*) as eventos from public.eventos_de_xp;
select pg_temp.entrar_como('ana@teste.quest');
select lives_ok($$select public.guardar_fixadas(pg_temp.descobertas(2, 1))$$, 'fixa Três Portas e depois Dois Faróis');
select is(pg_temp.minhas(), array['Três Portas', 'Dois Faróis'], 'e elas ficam na ordem em que foram marcadas');
select lives_ok($$select public.guardar_fixadas(pg_temp.descobertas(1, 3, 2))$$, 'troca a lista por três');
select is(pg_temp.minhas(), array['Dois Faróis', 'Luz Acesa', 'Três Portas'], 'que cabem, na ordem nova');

-- ---------- O que o banco recusa ----------

select throws_ok($$select public.guardar_fixadas(pg_temp.descobertas(1, 2, 3, 4))$$, '23514', null, 'quatro não cabem');
select throws_ok($$select public.guardar_fixadas(pg_temp.descobertas(1, 1))$$, '23505', null, 'nem a mesma em dois lugares');
select throws_ok($$select public.guardar_fixadas(pg_temp.descobertas(1, 5))$$, '42501', 'Só dá para fixar o que você descobriu.', 'nem a que o Bruno descobriu');
select throws_ok($$select public.guardar_fixadas(array['00000000-0000-4000-8000-0000000000ff'::uuid])$$, '42501', 'Só dá para fixar o que você descobriu.', 'e a que não existe tem a mesma resposta');
select throws_ok($$select public.guardar_fixadas(array[null::uuid])$$, '42501', 'Só dá para fixar o que você descobriu.', 'como um lugar vazio');
select is(pg_temp.minhas(), array['Dois Faróis', 'Luz Acesa', 'Três Portas'], 'e, depois de cada recusa, as três continuam como estavam');

select throws_ok($$insert into public.conquistas_fixadas (descoberta_id, lugar) values ('00000000-0000-4000-8000-000000000004', 1)$$, '42501', null, 'não se escreve na tabela');
select throws_ok($$update public.conquistas_fixadas set lugar = 3 where lugar = 1$$, '42501', null, 'nem se troca o lugar');
select throws_ok($$delete from public.conquistas_fixadas$$, '42501', null, 'nem se apaga');

-- ---------- As fixadas são só da Ana ----------

reset role;
select pg_temp.entrar_como('bruno@teste.quest');
select is((select count(*)::int from public.conquistas_fixadas), 0, 'o Bruno não vê as da Ana');
select lives_ok($$select public.guardar_fixadas(pg_temp.descobertas(5))$$, 'e fixa a dele');
select is(pg_temp.minhas(), array['Farol do Bruno'], 'que fica só com ele');

-- ---------- Os meus dados ----------

reset role;
select pg_temp.entrar_como('ana@teste.quest');
select is(public.meus_dados() -> 'conquistas_fixadas',
  '[{"lugar": 1, "nome": "Dois Faróis"}, {"lugar": 2, "nome": "Luz Acesa"}, {"lugar": 3, "nome": "Três Portas"}]'::jsonb,
  'baixar os dados traz as fixadas, na ordem');
select lives_ok($$select public.guardar_fixadas('{}')$$, 'a Ana desmarca todas');
select is(pg_temp.minhas(), '{}'::text[], 'e a prateleira fica vazia');
select lives_ok($$select public.guardar_fixadas(null)$$, 'sem lista nenhuma, também');

reset role;
select is((select count(*) from public.eventos_de_xp), (select eventos from xp_antes), 'fixar não dá XP');
delete from auth.users where email = 'bruno@teste.quest';
select is((select count(*)::int from public.conquistas_fixadas where usuario_id = 'b0b0b0b0-0000-4000-8000-00000000000b'), 0, 'excluir a conta leva as fixadas junto');

select set_config('request.jwt.claims', '', true);
select set_config('role', 'anon', true);
select throws_ok($$select public.guardar_fixadas(pg_temp.descobertas(1))$$, '42501', null, 'sem entrar, ninguém guarda');
reset role;

select * from finish();
rollback;
