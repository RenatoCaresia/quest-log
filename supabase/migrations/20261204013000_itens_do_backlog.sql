-- O backlog de cada pessoa (QL-03, docs/features/ql-03-adicionar.feature).
-- Cada item guarda a cópia do que a pessoa viu na capa da busca (título, ano, autoria e
-- capa), em vez de apontar para um catálogo compartilhado: assim ninguém consegue trocar o
-- título ou a capa que outra pessoa vê. Decidido com o Renato em 03/12/2026.
-- Testes: supabase/tests/database/itens-do-backlog.test.sql

create table public.itens_do_backlog (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,

  -- O id que a busca dá a cada resultado (src/lib/busca/fontes/), e a mídia combinando com ele.
  id_na_fonte text not null,
  midia text not null,
  constraint itens_do_backlog_midia_da_fonte check (
    (midia = 'filme' and id_na_fonte ~ '^tmdb-filme-[0-9]+$')
    or (midia = 'serie' and id_na_fonte ~ '^tmdb-serie-[0-9]+$')
    or (midia = 'jogo' and id_na_fonte ~ '^igdb-[0-9]+$')
    or (midia = 'livro' and id_na_fonte ~ '^ol-OL[0-9]+W$')
  ),

  -- A cópia da capa. O tamanho dos textos impede guardar um texto gigante no lugar de um título.
  titulo text not null constraint itens_do_backlog_titulo_tamanho check (char_length(titulo) between 1 and 300),
  titulo_original text constraint itens_do_backlog_titulo_original_tamanho check (char_length(titulo_original) <= 300),
  ano smallint,
  autoria text constraint itens_do_backlog_autoria_tamanho check (char_length(autoria) <= 300),
  -- A capa vira uma imagem na tela: só entram os endereços de capa das três fontes, com https.
  capa text constraint itens_do_backlog_capa_das_fontes check (
    capa ~ '^https://(image\.tmdb\.org|images\.igdb\.com|covers\.openlibrary\.org)/'
  ),

  -- Os cinco status de docs/regras-do-jogo.md. "Em andamento" aparece como Lendo, Assistindo ou Jogando.
  status text not null default 'quero' constraint itens_do_backlog_status_das_regras check (
    status in ('quero', 'em_andamento', 'pausado', 'concluido', 'abandonado')
  ),
  adicionado_em timestamptz not null default now(),

  -- Cada título entra uma vez só no backlog de cada pessoa, mesmo com um toque duplo.
  constraint itens_do_backlog_um_por_titulo unique (usuario_id, id_na_fonte)
);

-- A lista do Backlog: os itens de uma pessoa, do mais recente para o mais antigo.
create index itens_do_backlog_lista on public.itens_do_backlog (usuario_id, adicionado_em desc);

-- O gatilho da migration anterior já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.itens_do_backlog enable row level security;

-- Permissões escritas aqui, sem depender do padrão do projeto (auto_expose_new_tables
-- desligado). O papel "anon", de quem não entrou, não recebe nada.
grant select on public.itens_do_backlog to authenticated;
-- Ao adicionar, só os dados da capa: o dono vem do token, o status começa em "Quero" e a
-- data é a de agora. Quem tentar mandar outra coluna recebe "permission denied".
grant insert (id_na_fonte, midia, titulo, titulo_original, ano, autoria, capa)
  on public.itens_do_backlog to authenticated;
-- Tirar do backlog: o "Desfazer" do aviso. Mudar o status (update) é da QL-04.
grant delete on public.itens_do_backlog to authenticated;

-- Cada pessoa só vê, adiciona e tira do próprio backlog.
-- "(select auth.uid())", e não "auth.uid()": o Postgres calcula uma vez por consulta, e não
-- uma vez por linha (recomendação do Supabase para o RLS não pesar).
create policy "cada um vê só o próprio backlog" on public.itens_do_backlog
  for select to authenticated using ((select auth.uid()) = usuario_id);

create policy "cada um adiciona só no próprio backlog" on public.itens_do_backlog
  for insert to authenticated with check ((select auth.uid()) = usuario_id);

-- Sem esta condição, um "delete" sem "where" apagaria o backlog de todo mundo: sem "where",
-- o Postgres confere só a política de apagar, e não a de ver.
create policy "cada um tira só do próprio backlog" on public.itens_do_backlog
  for delete to authenticated using ((select auth.uid()) = usuario_id);
