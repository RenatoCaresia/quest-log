-- Side quests (QL-07, docs/features/ql-07-quests-e-metas.feature): a pessoa cria e desiste pelas
-- funções abaixo, e o banco dá e estorna a recompensa junto com a mudança no backlog que completou
-- ou desfez a quest. Como o XP, a quest segue o estado atual dos itens: ela conta os itens
-- concluídos agora cuja primeira conclusão caiu entre a criação e o fim do prazo.
-- As regras são as de src/domain/quests/side-quests.ts e são testadas com os mesmos casos.
-- Testes: supabase/tests/database/side_quests.test.sql

create table public.side_quests (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  -- null é "qualquer mídia".
  midia text constraint side_quests_midia check (midia in ('filme', 'serie', 'livro', 'jogo')),
  quantidade smallint not null constraint side_quests_quantidade check (quantidade between 1 and 10),
  dias smallint not null constraint side_quests_dias check (dias between 1 and 90),
  criada_em timestamptz not null default now(),
  -- A meia-noite depois do último dia, no fuso de quem criou: hoje conta como o 1º dia
  -- (decidido em 10/12/2026). A quest vai até as 23:59 do último dia.
  termina_em timestamptz not null,
  desistida_em timestamptz
);

create index side_quests_do_usuario on public.side_quests (usuario_id);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.side_quests enable row level security;

-- Ninguém cria, muda nem apaga quest pela tabela: criar e desistir passam pelas funções abaixo,
-- que conferem os limites.
revoke all on public.side_quests from anon, authenticated;
grant select on public.side_quests to authenticated;

create policy "cada um vê só as próprias quests" on public.side_quests
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- A recompensa de uma quest é um evento de XP como os outros. Nele, id_na_fonte guarda o id da
-- quest, e não o de um item.
alter table public.eventos_de_xp
  drop constraint eventos_de_xp_motivo,
  add constraint eventos_de_xp_motivo check (motivo in ('conclusao', 'nota', 'conquista', 'quest'));

-- Onde está cada quest de uma pessoa, num instante: o estado, quantos itens contam (parado na
-- quantidade), quando foi completada e a recompensa (null é "a calcular", na de qualquer mídia).
-- A primeira conclusão de cada item é o primeiro XP de conclusão dele: desmarcar e concluir de
-- novo, ou tirar e adicionar de novo, não mudam essa data.
create function public.andamento_das_side_quests(dono uuid, agora timestamptz)
returns table (id uuid, estado text, contados integer, completada_em timestamptz, recompensa integer)
language sql stable set search_path = '' as $$
  with conclusoes as (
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
  ),
  contados as (
    select quest.id, conclusao.midia, conclusao.em,
           row_number() over (partition by quest.id order by conclusao.em) as ordem
      from public.side_quests quest
      join conclusoes conclusao
        on (quest.midia is null or conclusao.midia = quest.midia)
       and conclusao.em >= quest.criada_em
       and conclusao.em < quest.termina_em
     where quest.usuario_id = dono
  )
  select quest.id,
         case
           when quest.desistida_em is not null then 'desistida'
           when ultimo.em is not null then 'completada'
           when agora >= quest.termina_em then 'falhou'
           else 'ativa'
         end,
         least(total.quantos, quest.quantidade)::integer,
         case when quest.desistida_em is null then ultimo.em end,
         case
           -- Metade do XP base dos itens pedidos.
           when quest.midia is not null then public.xp_do_item(quest.midia, 'concluido', null, 'conclusao') * quest.quantidade / 2
           -- Qualquer mídia: metade da soma do XP dos itens que completaram a quest.
           when ultimo.em is not null and quest.desistida_em is null then (
             select sum(public.xp_do_item(contado.midia, 'concluido', null, 'conclusao'))::integer / 2
               from contados contado
              where contado.id = quest.id and contado.ordem <= quest.quantidade
           )
         end
    from public.side_quests quest
   cross join lateral (select count(*) as quantos from contados contado where contado.id = quest.id) as total
    left join lateral (
      select contado.em from contados contado where contado.id = quest.id and contado.ordem = quest.quantidade
    ) as ultimo on true
   where quest.usuario_id = dono
$$;

-- O acerto da recompensa: grava, para cada quest, a diferença entre o que ela vale agora (a
-- recompensa, se está completada) e o XP que ela já deu. Completar dá, desfazer estorna, e
-- completar de novo devolve, então no total a recompensa conta uma vez. Com o XP em dia, não
-- grava nada. Roda como o dono das tabelas (security definer), porque o app não grava XP.
create function public.acertar_as_side_quests(dono uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
  select dono, andamento.id::text, 'quest', acerto.xp
    from public.andamento_das_side_quests(dono, now()) andamento
   cross join lateral (
     select case when andamento.estado = 'completada' then andamento.recompensa else 0 end
          - coalesce((select sum(evento.xp) from public.eventos_de_xp evento
                       where evento.usuario_id = dono
                         and evento.motivo = 'quest'
                         and evento.id_na_fonte = andamento.id::text), 0) as xp
   ) as acerto
   where acerto.xp <> 0
$$;

-- Depois de mudar o status de um item ou tirá-lo do backlog: acerta a recompensa das quests e
-- desbloqueia a Missão Cumprida, se for a primeira completada. Precisa do XP da conclusão já
-- gravado: os gatilhos do mesmo momento rodam em ordem alfabética, e "side_quests" vem depois
-- de "gravar_xp" e de "desbloquear_conquistas".
create function public.acertar_as_side_quests_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := case when tg_op = 'DELETE' then old.usuario_id else new.usuario_id end;
begin
  -- A conta está sendo apagada e leva as quests e os eventos junto: não há o que acertar.
  if not exists (select 1 from auth.users where id = dono) then
    return null;
  end if;
  perform public.acertar_as_side_quests(dono);
  if not exists (select 1 from public.conquistas where usuario_id = dono and conquista = 'missao-cumprida') then
    perform public.desbloquear_conquistas(dono, false);
  end if;
  return null;
end;
$$;

create trigger side_quests
  after update of status or delete on public.itens_do_backlog
  for each row execute function public.acertar_as_side_quests_da_mudanca();

-- Cria uma quest de quem entrou, com o fim do prazo no fuso da conta. Confere primeiro o limite
-- de 3 ativas (decidido em 10/12/2026: ele vale para criar), depois a quantidade, o prazo e a
-- mídia. O erro diz qual foi, para a tela explicar.
create function public.criar_side_quest(midia text, quantidade integer, dias integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  fuso text;
  nova uuid;
begin
  if dono is null then
    raise exception 'sem-login' using errcode = '42501';
  end if;
  -- Dois pedidos ao mesmo tempo da mesma pessoa esperam um pelo outro, para o limite valer.
  perform pg_advisory_xact_lock(hashtextextended('side_quests:' || dono::text, 0));
  if (select count(*) from public.andamento_das_side_quests(dono, now()) andamento where andamento.estado = 'ativa') >= 3 then
    raise exception 'limite' using errcode = '22023';
  end if;
  if criar_side_quest.quantidade is null or criar_side_quest.quantidade not between 1 and 10 then
    raise exception 'quantidade' using errcode = '22023';
  end if;
  if criar_side_quest.dias is null or criar_side_quest.dias not between 1 and 90 then
    raise exception 'prazo' using errcode = '22023';
  end if;
  if criar_side_quest.midia is not null and criar_side_quest.midia not in ('filme', 'serie', 'livro', 'jogo') then
    raise exception 'midia' using errcode = '22023';
  end if;
  fuso := public.fuso_da_conta(dono);
  insert into public.side_quests (usuario_id, midia, quantidade, dias, termina_em)
    values (dono, criar_side_quest.midia, criar_side_quest.quantidade, criar_side_quest.dias,
            ((now() at time zone fuso)::date + criar_side_quest.dias)::timestamp at time zone fuso)
  returning id into nova;
  return nova;
end;
$$;

-- Desiste de uma quest ativa de quem entrou: ela sai da lista, sem XP, e libera a vaga
-- (decidido em 10/12/2026). A completada, a que falhou e a de outra pessoa não mudam.
create function public.desistir_da_side_quest(quest uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
begin
  update public.side_quests
     set desistida_em = now()
   where id = quest
     and usuario_id = dono
     and exists (
       select 1 from public.andamento_das_side_quests(dono, now()) andamento
        where andamento.id = quest and andamento.estado = 'ativa'
     );
  if not found then
    raise exception 'nao-ativa' using errcode = '22023';
  end if;
end;
$$;

-- A Missão Cumprida: a primeira side quest completada, na data em que completou. O resto é a
-- mesma conta da migration das conquistas.
create or replace function public.conquistas_cumpridas(dono uuid, fuso text)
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
  -- Missão Cumprida: a primeira side quest completada. Completar uma meta não conta.
  select 'missao-cumprida', min(andamento.completada_em)
    from public.andamento_das_side_quests(dono, now()) andamento
   where andamento.estado = 'completada'
  having count(*) > 0
  union all
  -- Desapego: o primeiro abandono.
  select 'desapego', min(status_desde) from itens where status = 'abandonado'
  having count(*) > 0
$$;

-- O andamento e o acerto são só do banco; criar e desistir ficam abertos a quem entrou.
revoke all on function public.andamento_das_side_quests(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.acertar_as_side_quests(uuid) from public, anon, authenticated;
revoke all on function public.acertar_as_side_quests_da_mudanca() from public, anon, authenticated;
revoke all on function public.criar_side_quest(text, integer, integer) from public, anon;
grant execute on function public.criar_side_quest(text, integer, integer) to authenticated;
revoke all on function public.desistir_da_side_quest(uuid) from public, anon;
grant execute on function public.desistir_da_side_quest(uuid) to authenticated;
