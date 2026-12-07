-- O progresso dentro do item (QL-10, docs/features/ql-10-progresso.feature): a página do
-- livro e a temporada e o episódio da série. O banco garante as regras de
-- docs/regras-do-jogo.md e grava, junto com cada mudança, quanto o progresso avançou ou
-- voltou, para somar as páginas lidas e os episódios vistos de cada ano.
-- As regras são as de src/domain/progresso/ e são testadas com a mesma tabela de avanço.
-- Testes: supabase/tests/database/progresso.test.sql

alter table public.itens_do_backlog
  -- O livro: a página em que a pessoa está e o total de páginas da edição dela, que vem da
  -- Open Library e a pessoa pode corrigir. O total vai até 10.000 e, sem ele, a página também.
  add column pagina smallint,
  add column total_de_paginas smallint
    constraint itens_do_backlog_total_de_paginas check (total_de_paginas between 1 and 10000),
  add constraint itens_do_backlog_pagina_de_1_ao_total
    check (pagina between 1 and coalesce(total_de_paginas, 10000)),
  -- A série: onde a pessoa está e quantos episódios cada temporada tem, da primeira à última,
  -- como o TMDB informa, sem os especiais (a temporada 0). {10,8} é uma série com a
  -- temporada 1 de 10 episódios e a temporada 2 de 8.
  add column temporada smallint,
  add column episodio smallint,
  add column episodios_por_temporada smallint[]
    -- Os números vêm do TMDB pelo app, e o banco confere se fazem sentido: uma lista simples,
    -- começando na temporada 1, de 1 a 200 temporadas, cada uma de 1 a 10.000 episódios.
    constraint itens_do_backlog_episodios_por_temporada check (
      array_ndims(episodios_por_temporada) = 1
      and array_lower(episodios_por_temporada, 1) = 1
      and cardinality(episodios_por_temporada) between 1 and 200
      and array_position(episodios_por_temporada, null) is null
      and 1 <= all (episodios_por_temporada)
      and 10000 >= all (episodios_por_temporada)
    ),
  add constraint itens_do_backlog_temporada_e_episodio_juntos check ((temporada is null) = (episodio is null)),
  -- O episódio existe na série: a temporada vai de 1 à última, e o episódio, de 1 ao último dela.
  add constraint itens_do_backlog_episodio_da_serie check (
    temporada between 1 and coalesce(cardinality(episodios_por_temporada), 0)
    and episodio between 1 and episodios_por_temporada[temporada]
  ),
  -- Só livros (página) e séries (temporada e episódio) têm progresso (decidido em 02/12/2026).
  add constraint itens_do_backlog_progresso_da_midia check (
    (midia = 'livro' or (pagina is null and total_de_paginas is null))
    and (midia = 'serie' or (temporada is null and episodio is null and episodios_por_temporada is null))
  );

-- Antes de gravar uma mudança: o progresso só muda com o item em andamento (decidido em
-- 07/12/2026). Em Pausado e em Abandonado, ele aparece sem poder mudar, e concluir e desmarcar
-- não mexem nele. O erro usa o código de "check violation" (23514), como as outras regras.
create function public.antes_de_mudar_o_progresso() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status <> 'em_andamento'
     and (new.pagina, new.total_de_paginas, new.temporada, new.episodio, new.episodios_por_temporada)
         is distinct from (old.pagina, old.total_de_paginas, old.temporada, old.episodio, old.episodios_por_temporada) then
    raise exception 'O progresso só muda com o item em andamento (docs/regras-do-jogo.md).'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger antes_de_mudar_o_progresso
  before update on public.itens_do_backlog
  for each row execute function public.antes_de_mudar_o_progresso();

-- Cada avanço ou volta do progresso, com a data: as páginas lidas e os episódios vistos de um
-- ano somam o que avançou naquele ano (docs/backlog/QL-10.md, "Totais por ano").
create table public.eventos_de_progresso (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  -- O item que avançou. Sem chave estrangeira: o desconto de um item que saiu do backlog
  -- continua aqui, junto com o que ele tinha avançado.
  id_na_fonte text not null,
  unidade text not null constraint eventos_de_progresso_unidade check (unidade in ('pagina', 'episodio')),
  -- Positiva ao avançar, negativa ao voltar ou ao tirar o item do backlog.
  quantidade integer not null constraint eventos_de_progresso_nao_zero check (quantidade <> 0),
  criado_em timestamptz not null default now()
);

create index eventos_de_progresso_do_usuario on public.eventos_de_progresso (usuario_id, criado_em);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.eventos_de_progresso enable row level security;

-- Permissões escritas aqui, sem depender do padrão do projeto: primeiro tira tudo (um banco
-- local criado antes de auto_expose_new_tables = false dá tudo a todos), depois dá só a leitura.
-- Ninguém grava, muda nem apaga evento pelo app: só o gatilho abaixo grava.
revoke all on public.eventos_de_progresso from anon, authenticated;
grant select on public.eventos_de_progresso to authenticated;

create policy "cada um vê só o próprio progresso" on public.eventos_de_progresso
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- Quanto do item a pessoa já fez: a página do livro, ou os episódios vistos da série (os das
-- temporadas anteriores mais o episódio da atual). Sem progresso, 0. É o "feito" de
-- src/domain/progresso/progresso.ts.
create function public.progresso_do_item(
  midia text, pagina smallint, temporada smallint, episodio smallint, episodios_por_temporada smallint[]
) returns integer
language sql immutable set search_path = '' as $$
  select case
    when midia = 'livro' then coalesce(pagina, 0)
    when midia = 'serie' and temporada is not null then
      (episodio + coalesce((select sum(quantos) from unnest(episodios_por_temporada[1:temporada - 1]) as quantos), 0))::integer
    else 0
  end
$$;

-- Depois de adicionar, mudar ou tirar um item: grava a diferença entre o progresso de agora e
-- o de antes. O primeiro registro conta inteiro, voltar grava um evento negativo, e tirar o
-- item desconta tudo o que ele tinha avançado (decidido em 07/12/2026).
-- Roda como o dono da tabela (security definer), porque o app não tem permissão de gravar eventos.
create function public.gravar_progresso_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  item text;
  midia_do_item text;
  antes integer := 0;
  depois integer := 0;
begin
  if tg_op = 'DELETE' then
    dono := old.usuario_id;
    item := old.id_na_fonte;
    midia_do_item := old.midia;
    -- A conta está sendo apagada e leva os eventos junto: não há o que descontar.
    if not exists (select 1 from auth.users where id = dono) then
      return null;
    end if;
  else
    dono := new.usuario_id;
    item := new.id_na_fonte;
    midia_do_item := new.midia;
  end if;

  if tg_op <> 'INSERT' then
    antes := public.progresso_do_item(old.midia, old.pagina, old.temporada, old.episodio, old.episodios_por_temporada);
  end if;
  if tg_op <> 'DELETE' then
    depois := public.progresso_do_item(new.midia, new.pagina, new.temporada, new.episodio, new.episodios_por_temporada);
  end if;

  if depois <> antes then
    insert into public.eventos_de_progresso (usuario_id, id_na_fonte, unidade, quantidade)
      values (dono, item, case midia_do_item when 'livro' then 'pagina' else 'episodio' end, depois - antes);
  end if;
  return null;
end;
$$;

create trigger gravar_progresso
  after insert or update or delete on public.itens_do_backlog
  for each row execute function public.gravar_progresso_da_mudanca();

-- As páginas lidas e os episódios vistos de quem pergunta num ano, no fuso de quem usa (como
-- no filtro "Concluídos em"). O total de um ano nunca fica abaixo de zero: voltar mais do que
-- se avançou no ano deixa o ano em 0 (decidido em 07/12/2026).
create function public.progresso_do_ano(ano integer, fuso text)
returns table (paginas bigint, episodios bigint)
language sql stable set search_path = '' as $$
  select
    greatest(0, coalesce(sum(quantidade) filter (where unidade = 'pagina'), 0))::bigint,
    greatest(0, coalesce(sum(quantidade) filter (where unidade = 'episodio'), 0))::bigint
  from public.eventos_de_progresso
  where usuario_id = (select auth.uid())
    and criado_em >= make_timestamptz(ano, 1, 1, 0, 0, 0, fuso)
    and criado_em < make_timestamptz(ano + 1, 1, 1, 0, 0, 0, fuso)
$$;

-- As funções não ficam abertas a quem não entrou, e as do gatilho são só do banco.
revoke all on function public.progresso_do_item(text, smallint, smallint, smallint, smallint[]) from public, anon, authenticated;
revoke all on function public.antes_de_mudar_o_progresso() from public, anon, authenticated;
revoke all on function public.gravar_progresso_da_mudanca() from public, anon, authenticated;
revoke all on function public.progresso_do_ano(integer, text) from public, anon;
grant execute on function public.progresso_do_ano(integer, text) to authenticated;

-- Pelo app, o progresso também muda, além do status, da nota e do favorito. Ao adicionar, não:
-- o item começa em "Quero", e o progresso só se registra em andamento.
grant update (pagina, total_de_paginas, temporada, episodio, episodios_por_temporada)
  on public.itens_do_backlog to authenticated;
