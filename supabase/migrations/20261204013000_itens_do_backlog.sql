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

alter table public.itens_do_backlog alter column status set default 'quero';

-- Permissões escritas aqui, sem depender do padrão do projeto (auto_expose_new_tables desligado).
grant select on public.itens_do_backlog to authenticated;
-- Ao adicionar, só os dados da capa: o dono vem do token, o status começa em "Quero" e a
-- data é a de agora. Quem tentar mandar outra coluna recebe "permission denied".
grant insert (id_na_fonte, midia, titulo, titulo_original, ano, autoria, capa)
  on public.itens_do_backlog to authenticated;
-- Tirar do backlog: o "Desfazer" do aviso. Mudar o status (update) é da QL-04.
grant delete on public.itens_do_backlog to authenticated;

-- "(select auth.uid())", e não "auth.uid()": o Postgres calcula uma vez por consulta, e não
-- uma vez por linha (recomendação do Supabase para o RLS não pesar).
create policy "cada um vê só o próprio backlog" on public.itens_do_backlog
  for select to authenticated using ((select auth.uid()) = usuario_id);

create policy "cada um adiciona só no próprio backlog" on public.itens_do_backlog
  for insert to authenticated with check ((select auth.uid()) = usuario_id);

-- Cada título entra uma vez só no backlog de cada pessoa. O índice também serve para listar
-- o backlog dela e para a busca saber o que já está lá.
alter table public.itens_do_backlog
  add constraint itens_do_backlog_um_por_titulo unique (usuario_id, id_na_fonte);

create policy "cada um tira só do próprio backlog" on public.itens_do_backlog
  for delete to authenticated using ((select auth.uid()) = usuario_id);

-- A mídia combina com o id que a busca dá a cada fonte (src/lib/busca/fontes/).
alter table public.itens_do_backlog
  add constraint itens_do_backlog_midia_da_fonte check (
    (midia = 'filme' and id_na_fonte ~ '^tmdb-filme-[0-9]+$')
    or (midia = 'serie' and id_na_fonte ~ '^tmdb-serie-[0-9]+$')
    or (midia = 'jogo' and id_na_fonte ~ '^igdb-[0-9]+$')
    or (midia = 'livro' and id_na_fonte ~ '^ol-OL[0-9]+W$')
  );

-- A capa vira uma imagem na tela: só entram os endereços de capa das três fontes, com https.
alter table public.itens_do_backlog
  add constraint itens_do_backlog_capa_das_fontes check (
    capa ~ '^https://(image\.tmdb\.org|images\.igdb\.com|covers\.openlibrary\.org)/'
  );

-- O tamanho dos textos, para ninguém guardar um texto gigante no lugar de um título.
alter table public.itens_do_backlog
  add constraint itens_do_backlog_titulo_tamanho check (char_length(titulo) between 1 and 300),
  add constraint itens_do_backlog_titulo_original_tamanho check (char_length(titulo_original) <= 300),
  add constraint itens_do_backlog_autoria_tamanho check (char_length(autoria) <= 300);

-- Os cinco status de docs/regras-do-jogo.md. "Em andamento" aparece como Lendo, Assistindo ou Jogando.
alter table public.itens_do_backlog
  add constraint itens_do_backlog_status_das_regras check (
    status in ('quero', 'em_andamento', 'pausado', 'concluido', 'abandonado')
  );
