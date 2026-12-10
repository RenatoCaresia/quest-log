-- Conquistas (QL-06, docs/features/ql-06-conquistas.feature): o banco desbloqueia cada
-- conquista junto com a mudança no backlog que a cumpriu, uma vez só, com a data e +500 XP.
-- As regras são as de src/domain/conquistas/conquistas.ts e são testadas com os mesmos casos.
-- Testes: supabase/tests/database/conquistas.test.sql

-- O fuso de quem usa, guardado na conta (decidido em 10/12/2026): o banco conta os dias do
-- Maratonista nele, e os prazos da QL-07 vão usar o mesmo. Sem fuso gravado, vale São Paulo.
create function public.fuso_existe(fuso text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = fuso)
$$;

create table public.contas (
  usuario_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  fuso text not null constraint contas_fuso_existe check (public.fuso_existe(fuso))
);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.contas enable row level security;

-- Primeiro tira tudo, depois dá só o que o app usa: ler a própria conta e gravar o fuso.
revoke all on public.contas from anon, authenticated;
grant select, insert (fuso), update (fuso) on public.contas to authenticated;

create policy "cada um vê só a própria conta" on public.contas
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

create policy "cada um cria só a própria conta" on public.contas
  for insert to authenticated
  with check ((select auth.uid()) = usuario_id);

create policy "cada um muda só a própria conta" on public.contas
  for update to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

-- O fuso de uma conta, ou o de São Paulo, se ela ainda não gravou o dela.
create function public.fuso_da_conta(dono uuid) returns text
language sql stable set search_path = '' as $$
  select coalesce((select fuso from public.contas where usuario_id = dono), 'America/Sao_Paulo')
$$;

-- Quando o item ganhou a nota de agora: o Crítico conta a 10ª nota nessa data. Só o banco grava.
alter table public.itens_do_backlog add column avaliado_em timestamptz;

-- Antes de gravar: a primeira nota anota a data, trocar a nota mantém, e sem nota não há data.
-- Roda depois do "antes_de_mudar", que apaga a nota ao desmarcar a conclusão: os gatilhos do
-- mesmo momento rodam em ordem alfabética.
create function public.datar_a_nota() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.nota is null then
    new.avaliado_em := null;
  elsif tg_op = 'INSERT' then
    new.avaliado_em := coalesce(new.avaliado_em, now());
  elsif old.nota is null then
    new.avaliado_em := now();
  end if;
  return new;
end;
$$;

create trigger datar_a_nota
  before insert or update on public.itens_do_backlog
  for each row execute function public.datar_a_nota();

-- As notas de antes da QL-06 ganham a data do último XP da nota (a primeira nota da conclusão
-- de agora), ou a da conclusão, se não há evento.
create function public.datar_as_notas_de_antes() returns void
language sql set search_path = '' as $$
  update public.itens_do_backlog item
     set avaliado_em = coalesce(
       (select max(evento.criado_em) from public.eventos_de_xp evento
         where evento.usuario_id = item.usuario_id
           and evento.id_na_fonte = item.id_na_fonte
           and evento.motivo = 'nota'
           and evento.xp > 0),
       item.status_desde
     )
   where item.nota is not null and item.avaliado_em is null
$$;

-- Cada conquista desbloqueada, uma vez só por pessoa, com a data. A desbloqueada fica, mesmo que
-- a regra deixe de ser cumprida (decidido em 10/12/2026): nada aqui apaga uma conquista.
create table public.conquistas (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  conquista text not null constraint conquistas_das_regras check (conquista in (
    'primeiro-passo', 'maratonista', 'cinefilo-1', 'seriador-1', 'leitor-1', 'zerador-1',
    'multiverso', 'critico', 'missao-cumprida', 'desapego'
  )),
  desbloqueada_em timestamptz not null,
  -- Ganha ao entrar a QL-06, pelo que a pessoa já tinha: o Início avisa uma vez.
  retroativa boolean not null default false,
  primary key (usuario_id, conquista)
);

alter table public.conquistas enable row level security;

-- Ninguém desbloqueia, muda nem apaga conquista pelo app: só o gatilho abaixo grava.
revoke all on public.conquistas from anon, authenticated;
grant select on public.conquistas to authenticated;

create policy "cada um vê só as próprias conquistas" on public.conquistas
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- O XP de uma conquista é um evento como os outros. Nele, id_na_fonte guarda o nome da
-- conquista (ex.: cinefilo-1), e não o de um item.
alter table public.eventos_de_xp
  drop constraint eventos_de_xp_motivo,
  add constraint eventos_de_xp_motivo check (motivo in ('conclusao', 'nota', 'conquista'));

-- Quando cada conquista foi cumprida, pelas datas de agora: a da conclusão atual de cada item e a
-- da nota atual. Fica de fora a que ainda não foi cumprida. A mesma conta dá a data de quem
-- conclui hoje e a das retroativas, e as contagens seguem o estado atual, como o XP.
create function public.conquistas_cumpridas(dono uuid, fuso text)
returns table (conquista text, em timestamptz)
language sql stable set search_path = '' as $$
  with itens as (
    select midia, status, status_desde, avaliado_em
      from public.itens_do_backlog
     where usuario_id = dono
  ),
  conclusoes as (
    select midia,
           status_desde as em,
           row_number() over (order by status_desde) as ordem,
           row_number() over (partition by midia order by status_desde) as ordem_na_midia,
           lag(status_desde, 2) over (order by status_desde) as duas_antes
      from itens
     where status = 'concluido'
  ),
  notas as (
    select avaliado_em as em, row_number() over (order by avaliado_em) as ordem
      from itens
     where avaliado_em is not null
  )
  -- Primeiro Passo: a conclusão mais antiga.
  select 'primeiro-passo', em from conclusoes where ordem = 1
  union all
  -- Maratonista: a primeira conclusão que cabe, com as duas anteriores, em 7 dias corridos no fuso.
  select 'maratonista', min(em) from conclusoes
   where (em at time zone fuso)::date - (duas_antes at time zone fuso)::date <= 6
  having count(*) > 0
  union all
  -- Cinéfilo I (10 filmes), Seriador I, Leitor I e Zerador I (5 de cada): o item que completou.
  select case midia when 'filme' then 'cinefilo-1' when 'serie' then 'seriador-1' when 'livro' then 'leitor-1' else 'zerador-1' end,
         em
    from conclusoes
   where ordem_na_midia = case midia when 'filme' then 10 else 5 end
  union all
  -- Multiverso: quando a última mídia ganhou o seu primeiro item concluído.
  select 'multiverso', max(primeira)
    from (select min(em) as primeira from conclusoes group by midia) as primeiras
  having count(*) = 4
  union all
  -- Crítico: a 10ª nota.
  select 'critico', em from notas where ordem = 10
  union all
  -- Desapego: o primeiro abandono.
  select 'desapego', min(status_desde) from itens where status = 'abandonado'
  having count(*) > 0
  -- A Missão Cumprida chega com as side quests, na QL-07.
$$;

-- Desbloqueia as conquistas cumpridas que faltam, cada uma com a data de quando foi cumprida e
-- um evento de 500 XP nessa data. A que já foi desbloqueada não é desbloqueada de novo.
-- Roda como o dono das tabelas (security definer), porque o app não grava conquista nem XP.
create function public.desbloquear_conquistas(dono uuid, retroativas boolean) returns void
language sql security definer set search_path = '' as $$
  with novas as (
    insert into public.conquistas (usuario_id, conquista, desbloqueada_em, retroativa)
    select dono, cumprida.conquista, cumprida.em, retroativas
      from public.conquistas_cumpridas(dono, public.fuso_da_conta(dono)) as cumprida
    on conflict (usuario_id, conquista) do nothing
    returning conquista, desbloqueada_em
  )
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
  select dono, novas.conquista, 'conquista', 500, novas.desbloqueada_em from novas
$$;

-- Depois de mudar o status ou a nota de um item, ou o fuso da conta: desbloqueia o que foi
-- cumprido. Marcar favorito e anotar o progresso não passam por aqui. Tirar do backlog também
-- não: tirar não cumpre regra nenhuma, e a conquista desbloqueada fica.
create function public.desbloquear_conquistas_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.desbloquear_conquistas(new.usuario_id, false);
  return null;
end;
$$;

create trigger desbloquear_conquistas
  after insert or update of status, nota on public.itens_do_backlog
  for each row execute function public.desbloquear_conquistas_da_mudanca();

create trigger desbloquear_conquistas
  after insert or update of fuso on public.contas
  for each row execute function public.desbloquear_conquistas_da_mudanca();

-- O acerto das conquistas: desbloqueia, para cada pessoa com itens, o que ela já cumpria, com a
-- data de quando cumpriu (decidido em 10/12/2026). Rodar de novo não dá nada em dobro.
create function public.acertar_as_conquistas() returns void
language plpgsql set search_path = '' as $$
begin
  perform public.desbloquear_conquistas(dono.usuario_id, true)
     from (select distinct usuario_id from public.itens_do_backlog) as dono;
end;
$$;

-- As funções não ficam abertas a quem não entrou, e as do desbloqueio e dos acertos são só do
-- banco. O fuso_existe fica aberto a quem entrou, porque a regra da tabela de contas usa.
revoke all on function public.fuso_existe(text) from public, anon;
grant execute on function public.fuso_existe(text) to authenticated;
revoke all on function public.fuso_da_conta(uuid) from public, anon, authenticated;
revoke all on function public.datar_a_nota() from public, anon, authenticated;
revoke all on function public.datar_as_notas_de_antes() from public, anon, authenticated;
revoke all on function public.conquistas_cumpridas(uuid, text) from public, anon, authenticated;
revoke all on function public.desbloquear_conquistas(uuid, boolean) from public, anon, authenticated;
revoke all on function public.desbloquear_conquistas_da_mudanca() from public, anon, authenticated;
revoke all on function public.acertar_as_conquistas() from public, anon, authenticated;

-- Primeiro as datas das notas de antes, que o Crítico usa; depois as conquistas retroativas.
select public.datar_as_notas_de_antes();
select public.acertar_as_conquistas();
