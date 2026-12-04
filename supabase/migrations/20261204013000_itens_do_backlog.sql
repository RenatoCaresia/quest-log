-- O backlog de cada pessoa (QL-03, docs/features/ql-03-adicionar.feature).
-- Cada item guarda a cópia do que a pessoa viu na capa da busca (título, ano, autoria e
-- capa), em vez de apontar para um catálogo compartilhado: assim ninguém consegue trocar o
-- título ou a capa que outra pessoa vê. Decidido com o Renato em 03/12/2026.

create table public.itens_do_backlog (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- O id do resultado da busca: "tmdb-filme-438631", "igdb-1234", "ol-OL893415W".
  id_na_fonte text not null,
  midia text not null,
  titulo text not null,
  titulo_original text,
  ano smallint,
  autoria text,
  capa text,
  status text not null,
  adicionado_em timestamptz not null default now()
);
