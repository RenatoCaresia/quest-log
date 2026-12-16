-- O motor das conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): o catálogo numa
-- área privada, cada sessão com o dia de quem viu e cada descoberta gravada, com o XP, junto com a
-- conclusão que a completou. O catálogo entra vazio: o verdadeiro é privado, nunca vem numa
-- migration e é importado à parte. Sem nenhuma conquista ativa, nada muda para quem usa.
-- Testes: supabase/tests/database/descobertas.test.sql

-- ---------- O catálogo ----------

-- Um schema à parte: a API do Supabase só expõe o public, e nenhum papel do app recebe acesso aqui.
create schema segredos;
revoke all on schema segredos from public, anon, authenticated;

create table segredos.conquistas (
  -- O id não diz nada: o código e a ordem contariam quantas conquistas existem.
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  -- Desempata as que chegam juntas com o mesmo XP. Nunca muda sozinha.
  ordem smallint not null unique,
  lote text not null,
  nome text not null constraint conquistas_nome_tamanho check (char_length(nome) between 1 and 120),
  frase text not null constraint conquistas_frase_tamanho check (char_length(frase) between 1 and 300),
  raridade text not null,
  xp integer not null,
  -- docs/regras-do-jogo.md, "Conquistas secretas".
  constraint conquistas_xp_da_raridade check (
    (raridade, xp) in (('incomum', 500), ('incomum', 1000), ('rara', 1500), ('epica', 2500), ('lendaria', 5000))
  ),
  -- O que a conquista pede:
  --   combinacao: todas as partes concluídas, em qualquer ordem e sem prazo.
  --   data: uma sessão no dia e no mês, de uma mídia ou de uma das obras da parte 1.
  regra text not null constraint conquistas_regra check (regra in ('combinacao', 'data')),
  -- Quantas partes têm obras em segredos.obras.
  partes smallint not null,
  midia text constraint conquistas_midia check (midia in ('filme', 'serie', 'livro', 'jogo')),
  dia smallint,
  mes smallint,
  constraint conquistas_regra_completa check (
    case regra
      when 'combinacao' then partes >= 1 and midia is null and dia is null and mes is null
      -- O ano 2000 é bissexto: 29 de fevereiro vale. Um dia que não existe dá erro.
      when 'data' then dia is not null and mes is not null and make_date(2000, mes, dia) is not null
        and ((midia is null and partes = 1) or (midia is not null and partes = 0))
      else false
    end
  ),
  -- Ler, ligar às obras, validar e ativar são passos separados: toda conquista entra desligada.
  ativa boolean not null default false
);

-- As obras que valem por uma parte. Edições equivalentes e alternativas ficam na mesma parte: basta
-- uma delas, e duas contam uma vez.
create table segredos.obras (
  conquista_id uuid not null references segredos.conquistas (id) on delete cascade,
  parte smallint not null constraint obras_parte check (parte >= 1),
  id_na_fonte text not null constraint obras_id_da_fonte check (
    id_na_fonte ~ '^(tmdb-filme-[0-9]+|tmdb-serie-[0-9]+|igdb-[0-9]+|ol-OL[0-9]+W)$'
  ),
  -- A mesma obra não vale por duas partes da mesma conquista.
  primary key (conquista_id, id_na_fonte)
);

-- As conquistas que uma conclusão pode completar.
create index obras_da_fonte on segredos.obras (id_na_fonte);

-- Sem nenhuma política: mesmo que alguém abra o schema por engano, ninguém lê uma linha.
alter table segredos.conquistas enable row level security;
alter table segredos.obras enable row level security;
revoke all on all tables in schema segredos from public, anon, authenticated;

-- Só liga a conquista que tem as obras de todas as partes, e de nenhuma a mais: uma combinação com
-- uma parte esquecida daria o prêmio cedo demais, e uma descoberta não volta atrás.
create function segredos.conferir_antes_de_ativar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.ativa and new.partes <> (select count(distinct parte) from segredos.obras where conquista_id = new.id) then
    raise exception 'A conquista não tem as obras de todas as partes.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger conferir_antes_de_ativar
  before insert or update on segredos.conquistas
  for each row execute function segredos.conferir_antes_de_ativar();

-- ---------- As sessões ----------

-- Cada vez que a pessoa viu, leu ou jogou: a primeira conclusão da obra e, com o "Assisti de novo",
-- as outras. O dia é o do fuso dela naquele momento e não muda se ela viajar depois. Sem chave
-- estrangeira para o item: tirar do backlog e adicionar de novo não cria outra primeira vez.
create table public.sessoes (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  id_na_fonte text not null,
  de_novo boolean not null default false,
  em timestamptz not null,
  dia date not null,
  fuso text not null
);

create unique index sessoes_uma_primeira_por_obra on public.sessoes (usuario_id, id_na_fonte) where not de_novo;

-- As sessões de uma conta, na ordem em que aconteceram.
create index sessoes_da_conta on public.sessoes (usuario_id, em, id);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê. O app
-- ainda não lê as sessões: a tela chega com o "Assisti de novo".
alter table public.sessoes enable row level security;
revoke all on public.sessoes from anon, authenticated;

-- ---------- As descobertas ----------

-- Cada conquista que cada pessoa descobriu, uma vez só. O nome, a frase, o XP e as obras são uma
-- cópia do momento: a descoberta fica como foi, mesmo se a pessoa tirar as obras ou o catálogo mudar.
create table public.descobertas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  conquista_id uuid not null references segredos.conquistas (id),
  nome text not null,
  frase text not null,
  raridade text not null,
  xp integer not null,
  -- As obras que a explicam, na ordem das partes: [{"id", "midia", "titulo"}].
  obras jsonb not null,
  descoberta_em timestamptz not null,
  constraint descobertas_uma_por_conquista unique (usuario_id, conquista_id)
);

alter table public.descobertas enable row level security;

-- Cada um lê só as próprias, sem o id da conquista no catálogo. Ninguém grava, muda nem apaga pelo
-- app: só o motor grava.
revoke all on public.descobertas from anon, authenticated;
grant select (id, nome, frase, raridade, xp, obras, descoberta_em) on public.descobertas to authenticated;

create policy "cada um vê só as próprias descobertas" on public.descobertas
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- O XP de uma descoberta é um evento como os outros. Nele, id_na_fonte guarda o id da descoberta, e
-- não o de um item. O motivo é diferente do das dez conquistas antigas, que continuam no extrato.
alter table public.eventos_de_xp
  drop constraint eventos_de_xp_motivo,
  add constraint eventos_de_xp_motivo check (motivo in ('conclusao', 'nota', 'conquista', 'quest', 'meta', 'descoberta'));

create unique index eventos_de_xp_um_por_descoberta on public.eventos_de_xp (id_na_fonte) where motivo = 'descoberta';

-- ---------- O motor ----------

-- Das conquistas pedidas, as que a pessoa cumpre agora, com as obras que as explicam. Só conta o que
-- está concluído agora. Não olha se a conquista está ativa: quem chama decide quais conferir.
-- A consulta parte das obras de cada conquista, que são poucas, e não do histórico da pessoa: dentro
-- de uma função, o Postgres planeja sem saber de quem é a conta, e cruzava todos os itens com todas
-- as sessões.
create function segredos.cumpridas(dono uuid, quais uuid[])
returns table (conquista_id uuid, obras jsonb)
language sql stable set search_path = '' as $$
  with pedidas as (
    select * from segredos.conquistas where id = any (quais)
  ),
  -- Em cada parte, a primeira obra que a pessoa viu: duas edições contam uma vez.
  partes as (
    select distinct on (pedida.id, obra.parte) pedida.id, obra.parte,
           jsonb_build_object('id', item.id_na_fonte, 'midia', item.midia, 'titulo', item.titulo) as vista
      from pedidas pedida
      join segredos.obras obra on obra.conquista_id = pedida.id
      join public.itens_do_backlog item
        on item.usuario_id = dono and item.id_na_fonte = obra.id_na_fonte and item.status = 'concluido'
      join public.sessoes sessao
        on sessao.usuario_id = dono and sessao.id_na_fonte = obra.id_na_fonte and not sessao.de_novo
     where pedida.regra = 'combinacao'
     order by pedida.id, obra.parte, sessao.em, sessao.id
  )
  select pedida.id, jsonb_agg(parte.vista order by parte.parte)
    from pedidas pedida
    join partes parte on parte.id = pedida.id
   group by pedida.id, pedida.partes
  having count(*) = pedida.partes
  union all
  -- Uma data: a primeira sessão no dia.
  select pedida.id, jsonb_build_array(primeira.vista)
    from pedidas pedida
   cross join lateral (
     select jsonb_build_object('id', item.id_na_fonte, 'midia', item.midia, 'titulo', item.titulo) as vista
       from public.sessoes sessao
      -- O "offset 0" faz o Postgres procurar cada item pela chave única, sessão por sessão.
      cross join lateral (
        select * from public.itens_do_backlog
         where usuario_id = dono and id_na_fonte = sessao.id_na_fonte and status = 'concluido'
        offset 0
      ) as item
      where sessao.usuario_id = dono
        and extract(month from sessao.dia) = pedida.mes
        and extract(day from sessao.dia) = pedida.dia
        and (item.midia = pedida.midia
             or exists (select 1 from segredos.obras obra
                         where obra.conquista_id = pedida.id and obra.id_na_fonte = item.id_na_fonte))
      order by sessao.em, sessao.id
      limit 1
   ) as primeira
   where pedida.regra = 'data'
$$;

-- Grava as descobertas novas e o XP de cada uma, na mesma instrução: ou entram as duas, ou nenhuma.
-- A que a pessoa já tem não entra de novo, então só uma descoberta nova dá XP. A que vale mais entra
-- primeiro no extrato e, no mesmo XP, vale a ordem do catálogo.
create function segredos.descobrir(dono uuid, quais uuid[], agora timestamptz) returns void
language sql set search_path = '' as $$
  with novas as (
    insert into public.descobertas (usuario_id, conquista_id, nome, frase, raridade, xp, obras, descoberta_em)
    select dono, conquista.id, conquista.nome, conquista.frase, conquista.raridade, conquista.xp, cumprida.obras, agora
      from segredos.cumpridas(dono, quais) cumprida
      join segredos.conquistas conquista on conquista.id = cumprida.conquista_id and conquista.ativa
    on conflict (usuario_id, conquista_id) do nothing
    returning id, conquista_id, xp
  )
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
  select dono, nova.id::text, 'descoberta', nova.xp, agora
    from novas nova
    join segredos.conquistas conquista on conquista.id = nova.conquista_id
   order by nova.xp desc, conquista.ordem
$$;

-- Uma obra acabou de ser concluída: registra a sessão, se é a primeira vez, e confere só as
-- conquistas que esta conclusão pode completar. Uma data só se confere com uma sessão nova: concluir
-- de novo o que já tinha sido visto não é outra sessão.
create function segredos.registrar_conclusao(dono uuid, item text, midia_do_item text, agora timestamptz) returns void
language plpgsql set search_path = '' as $$
declare
  fuso_de_agora text := public.fuso_da_conta(dono);
  dia_da_sessao date;
  possiveis uuid[];
begin
  insert into public.sessoes (usuario_id, id_na_fonte, em, dia, fuso)
    values (dono, item, agora, (agora at time zone fuso_de_agora)::date, fuso_de_agora)
    on conflict (usuario_id, id_na_fonte) where not de_novo do nothing
    returning dia into dia_da_sessao;

  select array_agg(conquista.id) into possiveis
    from segredos.conquistas conquista
   cross join lateral (
     select exists (select 1 from segredos.obras obra
                     where obra.conquista_id = conquista.id and obra.id_na_fonte = item) as pede_o_item
   ) as pedido
   where conquista.ativa
     and case conquista.regra
           when 'combinacao' then pedido.pede_o_item
           when 'data' then extract(month from dia_da_sessao) = conquista.mes
             and extract(day from dia_da_sessao) = conquista.dia
             and (conquista.midia = midia_do_item or pedido.pede_o_item)
         end
     and not exists (select 1 from public.descobertas descoberta
                      where descoberta.usuario_id = dono and descoberta.conquista_id = conquista.id);
  if possiveis is null then
    return;
  end if;

  -- Duas conclusões da mesma pessoa ao mesmo tempo, em duas abas, esperam uma pela outra: sem isso,
  -- cada uma veria só a metade dela, e a combinação nunca se completaria.
  perform pg_advisory_xact_lock(hashtextextended('descobertas:' || dono::text, 0));
  perform segredos.descobrir(dono, possiveis, agora);
end;
$$;

-- Depois de concluir um item. Roda como o dono das tabelas (security definer), porque o app não
-- grava sessão, descoberta nem XP. Precisa vir por último, depois do XP da conclusão, das quests e
-- das metas: os gatilhos do mesmo momento rodam em ordem alfabética.
create function segredos.depois_de_concluir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'concluido' and (tg_op = 'INSERT' or old.status <> 'concluido') then
    perform segredos.registrar_conclusao(new.usuario_id, new.id_na_fonte, new.midia, now());
  end if;
  return null;
end;
$$;

create trigger terminar_e_descobrir
  after insert or update of status on public.itens_do_backlog
  for each row execute function segredos.depois_de_concluir();

-- ---------- O que já tinha sido concluído ----------

-- As conclusões de antes viram sessões, na data do primeiro XP de conclusão de cada obra. O fuso
-- daquele dia não foi guardado, então vale o de São Paulo, como nas conquistas retroativas
-- (docs/regras-do-jogo.md). Não descobre nada nem dá XP, e rodar de novo não repete.
create function segredos.registrar_as_conclusoes_de_antes() returns void
language sql set search_path = '' as $$
  insert into public.sessoes (usuario_id, id_na_fonte, em, dia, fuso)
  select usuario_id, id_na_fonte, min(criado_em),
         (min(criado_em) at time zone 'America/Sao_Paulo')::date, 'America/Sao_Paulo'
    from public.eventos_de_xp
   where motivo = 'conclusao' and xp > 0
   group by usuario_id, id_na_fonte
  on conflict (usuario_id, id_na_fonte) where not de_novo do nothing
$$;

-- Tudo na área privada é só do banco.
revoke all on all functions in schema segredos from public, anon, authenticated;

select segredos.registrar_as_conclusoes_de_antes();
