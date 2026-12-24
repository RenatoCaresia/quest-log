-- Os avisos dos itens do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 10): a ação diz o que deu, e cada
-- item guarda se já foi avisado e se já foi visto, com duas contas.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'ana@teste.quest'),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'bruno@teste.quest');
create function pg_temp.ana() returns uuid language sql immutable as $$ select 'a0a0a0a0-0000-4000-8000-00000000000a'::uuid $$;
create function pg_temp.bruno() returns uuid language sql immutable as $$ select 'b0b0b0b0-0000-4000-8000-00000000000b'::uuid $$;
create function pg_temp.entrar_como(dono uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', dono, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- ---------- O que a ação deu ----------

-- Ana está a 500 XP do nível 3 e tem um filme para concluir; Bruno já tem o avatar Fita.
insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp) values
  (pg_temp.ana(), 'tmdb-filme-900001', 'conclusao', 2500), (pg_temp.bruno(), 'tmdb-filme-900001', 'conclusao', 3000);
insert into public.itens_do_backlog (usuario_id, id_na_fonte, midia, titulo) values
  (pg_temp.ana(), 'tmdb-filme-900002', 'filme', 'Filme de teste'), (pg_temp.ana(), 'tmdb-filme-900003', 'filme', 'Outro filme');

select pg_temp.entrar_como(pg_temp.ana());
create temp table respostas as select public.mudar_item('tmdb-filme-900002', '{"status":"concluido"}') as primeira;
select is((select primeira -> 'itens' from respostas), '["avatar:fita"]'::jsonb, 'a ação que chega ao nível 3 diz que deu o avatar Fita');
select is(public.mudar_item('tmdb-filme-900003', '{"status":"concluido"}') -> 'itens', '[]'::jsonb, 'a ação seguinte não repete o item');
select is(public.mudar_item('tmdb-filme-900002', '{"status":"em_andamento"}') -> 'itens', '[]'::jsonb, 'desmarcar não dá nada');
select is(public.mudar_item('tmdb-filme-900002', '{"status":"concluido"}') -> 'itens', '[]'::jsonb, 'cumprir a condição de novo não repete');
reset role;

-- ---------- Avisado e visto ----------

create function pg_temp.marcas(dono uuid) returns text language sql as $$
  select string_agg(item || case when avisado_em is null then '' else ' avisado' end || case when visto_em is null then '' else ' visto' end, ', ' order by item)
    from public.itens_ganhos where usuario_id = dono
$$;
select is(pg_temp.marcas(pg_temp.ana()), 'avatar:fita', 'um item chega sem aviso e sem ser visto');

select pg_temp.entrar_como(pg_temp.ana());
select public.marcar_itens(array['avatar:fita', 'fundo:locadora', 'nada'], false);
reset role;
select is(pg_temp.marcas(pg_temp.ana()), 'avatar:fita avisado', 'avisar marca só o que a pessoa tem');
select is(pg_temp.marcas(pg_temp.bruno()), 'avatar:fita', 'o mesmo item de outra conta não muda');

update public.itens_ganhos set avisado_em = '2026-01-01' where usuario_id = pg_temp.ana();
select pg_temp.entrar_como(pg_temp.ana());
select public.marcar_itens(array['avatar:fita'], true);
reset role;
select is(pg_temp.marcas(pg_temp.ana()), 'avatar:fita avisado visto', 'ver marca como visto');
select is((select avisado_em from public.itens_ganhos where usuario_id = pg_temp.ana()), '2026-01-01'::timestamptz, 'marcar de novo não muda o dia do primeiro aviso');
update public.itens_ganhos set visto_em = '2026-01-02' where usuario_id = pg_temp.ana();
select pg_temp.entrar_como(pg_temp.ana());
select public.marcar_itens(array['avatar:fita'], false);
select public.marcar_itens(array['avatar:fita'], true);
reset role;
select is((select visto_em from public.itens_ganhos where usuario_id = pg_temp.ana()), '2026-01-02'::timestamptz, 'avisar ou ver de novo não muda o dia em que foi visto');

select pg_temp.entrar_como(pg_temp.bruno());
select public.marcar_itens(array['avatar:fita'], true);
reset role;
select is(pg_temp.marcas(pg_temp.bruno()), 'avatar:fita avisado visto', 'ver em "Editar perfil" antes do aviso também conta como avisado');

-- ---------- De quem é ----------

-- Um item que veio pela ação de um amigo entra igual, ligado ao XP que o trouxe; os de antes dos avisos não têm um.
select is((select count(*)::int from public.itens_ganhos ganho join public.eventos_de_xp evento on evento.id = ganho.pelo_evento and evento.usuario_id = ganho.usuario_id
            where ganho.usuario_id in (pg_temp.ana(), pg_temp.bruno())), 2, 'cada item guarda o ganho de XP que o trouxe');
delete from public.itens_ganhos where usuario_id = pg_temp.bruno();
select public.dar_os_itens(pg_temp.bruno());
select is((select pelo_evento from public.itens_ganhos where usuario_id = pg_temp.bruno()), null, 'o que veio sem uma ação não tem');

select pg_temp.entrar_como(pg_temp.ana());
select throws_ok($$ update public.itens_ganhos set visto_em = null $$, '42501', null, 'ninguém mexe nas marcas direto na tabela');
select throws_ok($$ select public.dar_os_itens(auth.uid(), 1) $$, '42501', null, 'ninguém dá itens a si');
reset role;
set local role anon;
select throws_ok($$ select public.marcar_itens(array['avatar:fita'], true) $$, '42501', null, 'sem entrar, não há o que marcar');
reset role;

select * from finish();
rollback;
