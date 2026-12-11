-- Metas anuais (QL-07, docs/features/ql-07-quests-e-metas.feature): a pessoa cria e apaga pelas
-- funções abaixo, e o banco dá e estorna a recompensa junto com a mudança no backlog que completou
-- ou desfez a meta. Como a side quest, a meta segue o estado atual dos itens: ela conta os itens
-- da mídia concluídos agora cuja primeira conclusão caiu no ano dela (decidido em 11/12/2026),
-- inclusive os de antes de ela ser criada.
-- As regras são as de src/domain/quests/metas.ts e são testadas com os mesmos casos.
-- Testes: supabase/tests/database/metas_anuais.test.sql

create table public.metas_anuais (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  midia text not null constraint metas_anuais_midia check (midia in ('filme', 'serie', 'livro', 'jogo')),
  ano smallint not null,
  quantidade smallint not null constraint metas_anuais_quantidade check (quantidade between 1 and 100),
  -- A meia-noite de 1º de janeiro do ano e a do ano seguinte, no fuso de quem criou: a meta vai
  -- até as 23:59 de 31 de dezembro.
  comeca_em timestamptz not null,
  termina_em timestamptz not null,
  criada_em timestamptz not null default now(),
  -- Uma meta por mídia em cada ano (decidido em 10/12/2026).
  constraint metas_anuais_uma_por_midia_e_ano unique (usuario_id, midia, ano)
);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.metas_anuais enable row level security;

-- Ninguém cria, muda nem apaga meta pela tabela: criar e apagar passam pelas funções abaixo, que
-- conferem as regras.
revoke all on public.metas_anuais from anon, authenticated;
grant select on public.metas_anuais to authenticated;

create policy "cada um vê só as próprias metas" on public.metas_anuais
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- A recompensa de uma meta é um evento de XP como os outros. Nele, id_na_fonte guarda o id da
-- meta, e não o de um item.
alter table public.eventos_de_xp
  drop constraint eventos_de_xp_motivo,
  add constraint eventos_de_xp_motivo check (motivo in ('conclusao', 'nota', 'conquista', 'quest', 'meta'));

-- A primeira conclusão de cada item concluído agora: o primeiro XP de conclusão dele. Desmarcar e
-- concluir de novo, ou tirar e adicionar de novo, não mudam essa data.
create function public.primeiras_conclusoes(dono uuid)
returns table (midia text, em timestamptz)
language sql stable set search_path = '' as $$
  select item.midia, primeira.em
    from public.itens_do_backlog item
   cross join lateral (
     select min(evento.criado_em) as em
       from public.eventos_de_xp evento
      where evento.usuario_id = dono
        and evento.id_na_fonte = item.id_na_fonte
        and evento.motivo = 'conclusao'
        and evento.xp > 0
   ) as primeira
   where item.usuario_id = dono and item.status = 'concluido' and primeira.em is not null
$$;

-- Os anos em que dá para criar uma meta, no fuso de quem usa: o de hoje e, em dezembro, também
-- o seguinte (decidido em 10/12/2026).
create function public.anos_da_nova_meta(fuso text, agora timestamptz)
returns setof integer
language sql stable set search_path = '' as $$
  select extract(year from agora at time zone fuso)::integer
  union all
  select extract(year from agora at time zone fuso)::integer + 1
   where extract(month from agora at time zone fuso) = 12
$$;

-- Onde está cada meta de uma pessoa, num instante: o estado, quantos itens contam (sem parar na
-- quantidade: "31 / 30"), quando foi completada e a recompensa, que é metade do XP base dos itens
-- pedidos.
create function public.andamento_das_metas(dono uuid, agora timestamptz)
returns table (id uuid, estado text, contados integer, completada_em timestamptz, recompensa integer)
language sql stable set search_path = '' as $$
  with contados as (
    select meta.id, conclusao.em,
           row_number() over (partition by meta.id order by conclusao.em) as ordem
      from public.metas_anuais meta
      join public.primeiras_conclusoes(dono) conclusao
        on conclusao.midia = meta.midia
       and conclusao.em >= meta.comeca_em
       and conclusao.em < meta.termina_em
     where meta.usuario_id = dono
  )
  select meta.id,
         case
           when ultimo.em is not null then 'completada'
           when agora >= meta.termina_em then 'falhou'
           else 'ativa'
         end,
         total.quantos::integer,
         ultimo.em,
         public.xp_do_item(meta.midia, 'concluido', null, 'conclusao') * meta.quantidade / 2
    from public.metas_anuais meta
   cross join lateral (select count(*) as quantos from contados contado where contado.id = meta.id) as total
    left join lateral (
      select contado.em from contados contado where contado.id = meta.id and contado.ordem = meta.quantidade
    ) as ultimo on true
   where meta.usuario_id = dono
$$;

-- O acerto da recompensa: grava, para cada meta, a diferença entre o que ela vale agora (a
-- recompensa, se está completada) e o XP que ela já deu. Completar dá, desfazer estorna, e
-- completar de novo devolve, então no total a recompensa conta uma vez. Com o XP em dia, não
-- grava nada. Roda como o dono das tabelas (security definer), porque o app não grava XP.
create function public.acertar_as_metas(dono uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
  select dono, andamento.id::text, 'meta', acerto.xp
    from public.andamento_das_metas(dono, now()) andamento
   cross join lateral (
     select case when andamento.estado = 'completada' then andamento.recompensa else 0 end
          - coalesce((select sum(evento.xp) from public.eventos_de_xp evento
                       where evento.usuario_id = dono
                         and evento.motivo = 'meta'
                         and evento.id_na_fonte = andamento.id::text), 0) as xp
   ) as acerto
   where acerto.xp <> 0
$$;

-- Depois de mudar o status de um item ou tirá-lo do backlog: acerta a recompensa das metas.
-- Precisa do XP da conclusão já gravado: os gatilhos do mesmo momento rodam em ordem alfabética,
-- e "metas_anuais" vem depois de "gravar_xp".
create function public.acertar_as_metas_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := case when tg_op = 'DELETE' then old.usuario_id else new.usuario_id end;
begin
  -- A conta está sendo apagada e leva as metas e os eventos junto: não há o que acertar.
  if not exists (select 1 from auth.users where id = dono) then
    return null;
  end if;
  perform public.acertar_as_metas(dono);
  return null;
end;
$$;

create trigger metas_anuais
  after update of status or delete on public.itens_do_backlog
  for each row execute function public.acertar_as_metas_da_mudanca();

-- Cria uma meta de quem entrou, com o ano no fuso da conta. Confere a mídia, o ano, se a meta da
-- mídia no ano já existe, a quantidade e, por último, se ela pede mais do que já foi concluído no
-- ano: assim, criar uma meta nunca dá XP na hora (decidido em 10/12/2026). O erro diz qual foi,
-- para a tela explicar. As metas ficam fora do limite de 3 quests.
create function public.criar_meta_anual(midia text, quantidade integer, ano integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  fuso text;
  comeca timestamptz;
  termina timestamptz;
  nova uuid;
begin
  if dono is null then
    raise exception 'sem-login' using errcode = '42501';
  end if;
  -- Dois pedidos ao mesmo tempo da mesma pessoa esperam um pelo outro.
  perform pg_advisory_xact_lock(hashtextextended('metas_anuais:' || dono::text, 0));
  if criar_meta_anual.midia is null or criar_meta_anual.midia not in ('filme', 'serie', 'livro', 'jogo') then
    raise exception 'midia' using errcode = '22023';
  end if;
  fuso := public.fuso_da_conta(dono);
  if criar_meta_anual.ano is null
     or criar_meta_anual.ano not in (select public.anos_da_nova_meta(fuso, now())) then
    raise exception 'ano' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.metas_anuais meta
     where meta.usuario_id = dono and meta.midia = criar_meta_anual.midia and meta.ano = criar_meta_anual.ano
  ) then
    raise exception 'ja-existe' using errcode = '22023';
  end if;
  if criar_meta_anual.quantidade is null or criar_meta_anual.quantidade not between 1 and 100 then
    raise exception 'quantidade' using errcode = '22023';
  end if;
  comeca := make_date(criar_meta_anual.ano, 1, 1)::timestamp at time zone fuso;
  termina := make_date(criar_meta_anual.ano + 1, 1, 1)::timestamp at time zone fuso;
  if criar_meta_anual.quantidade <= (
    select count(*) from public.primeiras_conclusoes(dono) conclusao
     where conclusao.midia = criar_meta_anual.midia and conclusao.em >= comeca and conclusao.em < termina
  ) then
    raise exception 'pedir-mais' using errcode = '22023';
  end if;
  insert into public.metas_anuais (usuario_id, midia, ano, quantidade, comeca_em, termina_em)
    values (dono, criar_meta_anual.midia, criar_meta_anual.ano, criar_meta_anual.quantidade, comeca, termina)
  returning id into nova;
  return nova;
end;
$$;

-- Apaga uma meta ativa de quem entrou, sem XP: o lugar da mídia no ano fica livre para outra
-- (decidido em 10/12/2026). A completada, a que falhou e a de outra pessoa não saem.
create function public.apagar_meta_anual(meta uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
begin
  delete from public.metas_anuais
   where id = meta
     and usuario_id = dono
     and exists (
       select 1 from public.andamento_das_metas(dono, now()) andamento
        where andamento.id = meta and andamento.estado = 'ativa'
     );
  if not found then
    raise exception 'nao-ativa' using errcode = '22023';
  end if;
end;
$$;

-- O andamento e o acerto são só do banco; criar e apagar ficam abertos a quem entrou.
revoke all on function public.primeiras_conclusoes(uuid) from public, anon, authenticated;
revoke all on function public.anos_da_nova_meta(text, timestamptz) from public, anon, authenticated;
revoke all on function public.andamento_das_metas(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.acertar_as_metas(uuid) from public, anon, authenticated;
revoke all on function public.acertar_as_metas_da_mudanca() from public, anon, authenticated;
revoke all on function public.criar_meta_anual(text, integer, integer) from public, anon;
grant execute on function public.criar_meta_anual(text, integer, integer) to authenticated;
revoke all on function public.apagar_meta_anual(uuid) from public, anon;
grant execute on function public.apagar_meta_anual(uuid) to authenticated;
