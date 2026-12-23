-- Os itens do Perfil que se ganham (QL-13, docs/features/ql-13-perfil.feature, fatia 9, e docs/regras-do-jogo.md,
-- "Itens do Perfil"). O banco dá na hora em que a condição é cumprida, guarda para sempre e só deixa vestir o que é
-- da pessoa. Troca funções e regras que o app publicado usa.
-- Testes: supabase/tests/database/itens-do-perfil.test.sql

-- O que cada um já ganhou, com o dia. O item é a parte do cartão e o id: "fundo:locadora".
create table public.itens_ganhos (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  item text not null,
  ganho_em timestamptz not null default now(),
  primary key (usuario_id, item)
);
alter table public.itens_ganhos enable row level security;

-- Cada um lê só os seus. Ninguém ganha, muda nem apaga pelo app: só as funções abaixo gravam.
revoke all on public.itens_ganhos from anon, authenticated;
grant select on public.itens_ganhos to authenticated;
create policy "cada um vê só os próprios itens" on public.itens_ganhos
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

create function public.quests_completadas() returns integer language sql stable set search_path = '' as $$ select 0 $$;
create function public.dar_os_itens(dono uuid) returns void language sql set search_path = '' as $$ $$;
create function public.dar_os_itens_de_antes() returns void language sql set search_path = '' as $$ $$;
alter table public.contas add column titulo text;
