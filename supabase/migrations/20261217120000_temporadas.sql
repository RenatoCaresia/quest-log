-- As temporadas nas conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): terminar
-- uma temporada conta sem a série inteira, pelo progresso que o app já guarda (QL-10).
-- Testes: supabase/tests/database/temporadas.test.sql

-- A temporada que a conquista pede de uma série. Sem ela, pede a série inteira.
alter table segredos.obras
  add column temporada smallint,
  add constraint obras_temporada check (
    temporada is null or (temporada between 1 and 200 and id_na_fonte like 'tmdb-serie-%')
  );

-- O dia em que cada temporada terminou pela primeira vez, pelo progresso, para as conquistas de data.
-- O dia é o do fuso da pessoa naquele momento. Como nas sessões, sem chave estrangeira para o item:
-- tirar do backlog e adicionar de novo não cria outra primeira vez.
create table public.temporadas_terminadas (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  id_na_fonte text not null,
  temporada smallint not null,
  em timestamptz not null,
  dia date not null,
  fuso text not null,
  primary key (usuario_id, id_na_fonte, temporada)
);

-- O app não lê nem grava: só o motor.
alter table public.temporadas_terminadas enable row level security;
revoke all on public.temporadas_terminadas from anon, authenticated;

-- Quantas temporadas o progresso já terminou: as anteriores à atual e a atual, no último episódio
-- dela. Sem progresso, nenhuma.
create function segredos.temporadas_vistas(temporada smallint, episodio smallint, episodios_por_temporada smallint[]) returns integer
language sql immutable set search_path = '' as $$
  select coalesce(temporada - 1 + (episodio >= episodios_por_temporada[temporada])::integer, 0)
$$;

-- Das conquistas pedidas, as que a pessoa cumpre agora, com as obras que as explicam. Só conta o que
-- está concluído agora ou, numa temporada, o que o progresso de agora já terminou. Não olha se a
-- conquista está ativa: quem chama decide quais conferir.
-- A consulta parte das obras de cada conquista, que são poucas, e não do histórico da pessoa: dentro
-- de uma função, o Postgres planeja sem saber de quem é a conta, e cruzava todos os itens com todas
-- as sessões.
create or replace function segredos.cumpridas(dono uuid, quais uuid[])
returns table (conquista_id uuid, obras jsonb)
language sql stable set search_path = '' as $$
  with pedidas as (
    select * from segredos.conquistas where id = any (quais)
  ),
  -- Em cada parte, a primeira obra que a pessoa viu: duas edições contam uma vez.
  partes as (
    select distinct on (pedida.id, obra.parte) pedida.id, obra.parte,
           jsonb_strip_nulls(jsonb_build_object('id', item.id_na_fonte, 'midia', item.midia, 'titulo', item.titulo, 'temporada', obra.temporada)) as vista
      from pedidas pedida
      join segredos.obras obra on obra.conquista_id = pedida.id
      join public.itens_do_backlog item on item.usuario_id = dono and item.id_na_fonte = obra.id_na_fonte
      left join public.sessoes sessao
        on sessao.usuario_id = dono and sessao.id_na_fonte = obra.id_na_fonte and not sessao.de_novo
     where pedida.regra = 'combinacao'
       and ((item.status = 'concluido' and sessao.id is not null)
            or obra.temporada <= segredos.temporadas_vistas(item.temporada, item.episodio, item.episodios_por_temporada))
     order by pedida.id, obra.parte, sessao.em, sessao.id
  )
  select pedida.id, jsonb_agg(parte.vista order by parte.parte)
    from pedidas pedida
    join partes parte on parte.id = pedida.id
   group by pedida.id, pedida.partes
  having count(*) = pedida.partes
  union all
  -- Uma data: a primeira sessão no dia ou a temporada pedida que terminou nele. A sessão é da série
  -- inteira, e por isso também vale pela temporada.
  select pedida.id, jsonb_build_array(primeira.vista)
    from pedidas pedida
   cross join lateral (
     select jsonb_strip_nulls(jsonb_build_object('id', item.id_na_fonte, 'midia', item.midia, 'titulo', item.titulo, 'temporada', obra.temporada)) as vista,
            sessao.em, sessao.id
       from public.sessoes sessao
      -- O "offset 0" faz o Postgres procurar cada item pela chave única, sessão por sessão.
      cross join lateral (
        select * from public.itens_do_backlog
         where usuario_id = dono and id_na_fonte = sessao.id_na_fonte and status = 'concluido'
        offset 0
      ) as item
       left join segredos.obras obra on obra.conquista_id = pedida.id and obra.id_na_fonte = item.id_na_fonte
      where sessao.usuario_id = dono
        and extract(month from sessao.dia) = pedida.mes
        and extract(day from sessao.dia) = pedida.dia
        and (item.midia = pedida.midia or obra.id_na_fonte is not null)
      union all
     select jsonb_build_object('id', item.id_na_fonte, 'midia', item.midia, 'titulo', item.titulo, 'temporada', obra.temporada),
            terminada.em, null
       from segredos.obras obra
       join public.temporadas_terminadas terminada
         on terminada.usuario_id = dono and terminada.id_na_fonte = obra.id_na_fonte and terminada.temporada = obra.temporada
       join public.itens_do_backlog item on item.usuario_id = dono and item.id_na_fonte = obra.id_na_fonte
      where obra.conquista_id = pedida.id
        and extract(month from terminada.dia) = pedida.mes
        and extract(day from terminada.dia) = pedida.dia
        and (item.status = 'concluido'
             or obra.temporada <= segredos.temporadas_vistas(item.temporada, item.episodio, item.episodios_por_temporada))
      order by em, id
      limit 1
   ) as primeira
   where pedida.regra = 'data'
$$;

-- O progresso de uma série terminou ou desfez temporadas; "antes" e "depois" são quantas estavam
-- terminadas. Ao terminar, guarda o dia das que nunca tinham terminado e confere: sem nenhuma nova,
-- as de data ficam de fora. Voltar no mesmo dia esquece o registro, que era um toque sem querer.
-- A mídia vai vazia: uma temporada não vale por "ver qualquer série".
create function segredos.mudar_as_temporadas(dono uuid, item text, antes integer, depois integer, agora timestamptz) returns void
language plpgsql set search_path = '' as $$
declare
  fuso_de_agora text;
  hoje date;
  novas integer;
begin
  -- Quase toda mudança: marcar um episódio no meio da temporada ou mudar o status de um filme.
  if depois = antes then
    return;
  end if;
  fuso_de_agora := public.fuso_da_conta(dono);
  hoje := (agora at time zone fuso_de_agora)::date;
  if depois < antes then
    delete from public.temporadas_terminadas
     where usuario_id = dono and id_na_fonte = item and temporada > depois and dia = hoje;
  else
    insert into public.temporadas_terminadas (usuario_id, id_na_fonte, temporada, em, dia, fuso)
      select dono, item, terminada, agora, hoje, fuso_de_agora from generate_series(antes + 1, depois) as terminada
      on conflict (usuario_id, id_na_fonte, temporada) do nothing;
    get diagnostics novas = row_count;
    perform segredos.conferir_a_obra(dono, item, null, case when novas > 0 then hoje end, agora);
  end if;
end;
$$;

-- Depois de concluir um item ou de mudar o progresso de uma série. Roda como o dono
-- das tabelas (security definer), porque o app não grava sessão, descoberta nem XP. Precisa vir por
-- último, depois do XP da conclusão, das quests e das metas: os gatilhos do mesmo momento rodam em
-- ordem alfabética.
create or replace function segredos.depois_de_concluir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'concluido' and (tg_op = 'INSERT' or old.status <> 'concluido') then
    perform segredos.registrar_conclusao(new.usuario_id, new.id_na_fonte, new.midia, now());
  elsif tg_op = 'UPDATE' then
    perform segredos.mudar_as_temporadas(
      new.usuario_id, new.id_na_fonte,
      segredos.temporadas_vistas(old.temporada, old.episodio, old.episodios_por_temporada),
      segredos.temporadas_vistas(new.temporada, new.episodio, new.episodios_por_temporada), now());
  end if;
  return null;
end;
$$;

drop trigger terminar_e_descobrir on public.itens_do_backlog;
create trigger terminar_e_descobrir
  after insert or update of status, temporada, episodio, episodios_por_temporada on public.itens_do_backlog
  for each row execute function segredos.depois_de_concluir();

revoke all on all functions in schema segredos from public, anon, authenticated;

-- ---------- O que já tinha sido terminado ----------

-- As temporadas que o progresso de hoje já terminou, no dia em que ele passou por elas da primeira
-- vez. Sem isso, voltar e terminar de novo no dia certo contaria como a primeira. O fuso daquele dia
-- não foi guardado, então vale o de São Paulo, como nas conclusões de antes. Não descobre nada nem dá
-- XP, e rodar de novo não repete.
create function segredos.registrar_as_temporadas_de_antes() returns void
language sql set search_path = '' as $$
  insert into public.temporadas_terminadas (usuario_id, id_na_fonte, temporada, em, dia, fuso)
  select item.usuario_id, item.id_na_fonte, terminada, chegada.em,
         (chegada.em at time zone 'America/Sao_Paulo')::date, 'America/Sao_Paulo'
    from public.itens_do_backlog item
   cross join lateral generate_series(
     1, segredos.temporadas_vistas(item.temporada, item.episodio, item.episodios_por_temporada)) as terminada
   cross join lateral (
     select min(passo.criado_em) as em
       from (select criado_em, sum(quantidade) over (order by id) as vistos
               from public.eventos_de_progresso
              where usuario_id = item.usuario_id and id_na_fonte = item.id_na_fonte) as passo
      where passo.vistos >= (select sum(quantos) from unnest(item.episodios_por_temporada[1:terminada]) as quantos)
   ) as chegada
   where item.midia = 'serie' and chegada.em is not null
  on conflict (usuario_id, id_na_fonte, temporada) do nothing
$$;
revoke all on all functions in schema segredos from public, anon, authenticated;

select segredos.registrar_as_temporadas_de_antes();
