-- O aviso das retroativas (QL-06, docs/features/ql-06-conquistas.feature): o Início mostra, uma
-- vez só, as conquistas que o acerto deu a quem já cumpria as regras. Cada retroativa guarda se
-- o aviso já apareceu; só a função ver_as_retroativas muda essa marca, e só a da própria pessoa.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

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

-- As conquistas que ainda esperam o aviso, de quem for.
create function pg_temp.esperando_o_aviso(dono uuid) returns setof text language plpgsql as $$
begin
  return query select conquista from public.conquistas where usuario_id = dono and retroativa and not retroativa_vista order by conquista;
end;
$$;

-- A Ana ganhou duas retroativas no acerto e o Crítico depois, numa ação; o Bruno, uma retroativa.
insert into public.conquistas (usuario_id, conquista, desbloqueada_em, retroativa) values
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'primeiro-passo', '2026-11-02 12:00Z', true),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'cinefilo-1', '2026-12-03 12:00Z', true),
  ('a0a0a0a0-0000-4000-8000-00000000000a', 'critico', '2026-12-10 12:00Z', false),
  ('b0b0b0b0-0000-4000-8000-00000000000b', 'primeiro-passo', '2026-11-20 12:00Z', true);

-- A marca.
select has_column('public', 'conquistas', 'retroativa_vista', 'cada conquista guarda se o aviso das retroativas já apareceu');
select col_not_null('public', 'conquistas', 'retroativa_vista', 'a marca nunca fica vazia');
select col_default_is('public', 'conquistas', 'retroativa_vista', 'false', 'uma retroativa nasce esperando o aviso');

-- A Ana vê as duas retroativas que esperam o aviso.
select pg_temp.entrar_como('ana@teste.quest');
select results_eq(
  $$select conquista from public.conquistas where retroativa and not retroativa_vista order by conquista$$,
  $$values ('cinefilo-1'::text), ('primeiro-passo'::text)$$,
  'a Ana vê as duas retroativas que esperam o aviso'
);

-- O aviso apareceu: a Ana marca as dela como vistas.
select lives_ok($$select public.ver_as_retroativas()$$, 'a Ana marca as retroativas como vistas');
select is_empty($$select pg_temp.esperando_o_aviso(auth.uid())$$, 'na visita seguinte, nenhuma retroativa da Ana espera o aviso');
select lives_ok($$select public.ver_as_retroativas()$$, 'marcar de novo não dá erro');

-- Fora da função, ninguém muda a marca nem as conquistas.
select throws_ok(
  $$update public.conquistas set retroativa_vista = false$$,
  '42501',
  null,
  'a Ana não volta a marca pela tabela'
);
reset role;

select results_eq(
  $$select conquista, retroativa_vista from public.conquistas
     where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a' order by conquista$$,
  $$values ('cinefilo-1'::text, true), ('critico'::text, false), ('primeiro-passo'::text, true)$$,
  'a função marca só as retroativas: o Crítico, de uma ação, fica como estava'
);
select results_eq(
  $$select pg_temp.esperando_o_aviso('b0b0b0b0-0000-4000-8000-00000000000b')$$,
  $$values ('primeiro-passo'::text)$$,
  'a retroativa do Bruno continua esperando o aviso dele'
);
select results_eq(
  $$select count(*)::integer from public.conquistas where usuario_id = 'a0a0a0a0-0000-4000-8000-00000000000a'$$,
  $$values (3)$$,
  'ver o aviso não tira nenhuma conquista'
);

-- Quem não entrou não roda a função.
set local role anon;
select throws_ok($$select public.ver_as_retroativas()$$, '42501', null, 'sem login, ninguém marca retroativas');
reset role;

-- A função muda a tabela com os poderes do dono, então precisa saber de quem é o pedido.
select is_definer('public', 'ver_as_retroativas', array[]::text[], 'a função roda com os poderes do dono, e não os de quem chama');

select * from finish();
rollback;
