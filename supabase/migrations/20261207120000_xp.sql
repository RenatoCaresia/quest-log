-- XP e níveis (QL-05, docs/features/ql-05-xp-e-niveis.feature): cada XP ganho ou estornado
-- é um evento, gravado pelo próprio banco junto com a mudança no backlog que o causou. O XP
-- total é a soma dos eventos, e o nível sai dele (src/domain/progressao/nivel.ts).
-- As regras são as de src/domain/progressao/xp.ts e são testadas com a mesma tabela.
-- Testes: supabase/tests/database/xp.test.sql

create table public.eventos_de_xp (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  -- O item que gerou o evento. Sem chave estrangeira: o estorno de um item que saiu do
  -- backlog continua aqui, junto com o XP que ele deu.
  id_na_fonte text not null,
  motivo text not null constraint eventos_de_xp_motivo check (motivo in ('conclusao', 'nota')),
  -- Positivo ao ganhar, negativo no estorno.
  xp integer not null constraint eventos_de_xp_nao_zero check (xp <> 0),
  criado_em timestamptz not null default now()
);

create index eventos_de_xp_do_usuario on public.eventos_de_xp (usuario_id, id_na_fonte);

-- O gatilho da primeira migration já ligou o RLS; fica escrito aqui também, para quem lê.
alter table public.eventos_de_xp enable row level security;

-- Permissões escritas aqui, sem depender do padrão do projeto: primeiro tira tudo (um banco
-- local criado antes de auto_expose_new_tables = false dá tudo a todos), depois dá só a leitura.
-- Ninguém grava, muda nem apaga evento pelo app: só o gatilho abaixo grava.
revoke all on public.eventos_de_xp from anon, authenticated;
grant select on public.eventos_de_xp to authenticated;

create policy "cada um vê só o próprio XP" on public.eventos_de_xp
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- O XP que um item vale agora por um motivo: o da mídia, se está concluído, e 200 pela nota,
-- se tem (docs/regras-do-jogo.md). Um item fora do backlog (status null) vale 0.
create function public.xp_do_item(midia text, status text, nota smallint, motivo text) returns integer
language sql immutable set search_path = '' as $$
  select case
    when status is distinct from 'concluido' then 0
    when motivo = 'conclusao' then
      case midia when 'filme' then 500 when 'serie' then 1500 when 'livro' then 1500 when 'jogo' then 2000 end
    when motivo = 'nota' and nota is not null then 200
    else 0
  end
$$;

-- Depois de adicionar, mudar ou tirar um item: grava a diferença entre o que ele vale agora e
-- o que valia antes, por motivo. Desmarcar e tirar geram os eventos negativos do estorno.
-- Roda como o dono da tabela (security definer), porque o app não tem permissão de gravar XP.
create function public.gravar_xp_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  item text;
  motivo text;
  antes integer;
  depois integer;
begin
  if tg_op = 'DELETE' then
    dono := old.usuario_id;
    item := old.id_na_fonte;
    -- A conta está sendo apagada e leva os eventos junto: não há o que estornar.
    if not exists (select 1 from auth.users where id = dono) then
      return null;
    end if;
  else
    dono := new.usuario_id;
    item := new.id_na_fonte;
  end if;

  foreach motivo in array array['conclusao', 'nota'] loop
    antes := case when tg_op = 'INSERT' then 0 else public.xp_do_item(old.midia, old.status, old.nota, motivo) end;
    depois := case when tg_op = 'DELETE' then 0 else public.xp_do_item(new.midia, new.status, new.nota, motivo) end;
    if depois <> antes then
      insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp)
        values (dono, item, motivo, depois - antes);
    end if;
  end loop;
  return null;
end;
$$;

create trigger gravar_xp
  after insert or update or delete on public.itens_do_backlog
  for each row execute function public.gravar_xp_da_mudanca();

-- O XP total de quem pergunta: a soma dos próprios eventos (o RLS já filtra).
create function public.xp_total() returns bigint
language sql stable set search_path = '' as $$
  select coalesce(sum(xp), 0)::bigint from public.eventos_de_xp where usuario_id = (select auth.uid())
$$;

-- O acerto do XP: grava, para cada item, a diferença entre o que ele vale e o XP que ele já
-- deu. Com o XP em dia, não grava nada, então rodar de novo não dá XP em dobro. Aqui embaixo
-- ele dá o XP retroativo do que já estava concluído e avaliado (decidido em 07/12/2026).
create function public.acertar_o_xp_dos_itens() returns void
language sql set search_path = '' as $$
  insert into public.eventos_de_xp (usuario_id, id_na_fonte, motivo, xp, criado_em)
  select item.usuario_id, item.id_na_fonte, motivos.motivo, acerto.xp, item.status_desde
    from public.itens_do_backlog item
   cross join (values ('conclusao'), ('nota')) as motivos (motivo)
   cross join lateral (
     select public.xp_do_item(item.midia, item.status, item.nota, motivos.motivo)
          - coalesce((select sum(evento.xp) from public.eventos_de_xp evento
                       where evento.usuario_id = item.usuario_id
                         and evento.id_na_fonte = item.id_na_fonte
                         and evento.motivo = motivos.motivo), 0) as xp
   ) as acerto
   where acerto.xp <> 0
$$;

-- As funções não ficam abertas a quem não entrou, e o acerto é só do banco.
revoke all on function public.xp_do_item(text, text, smallint, text) from public, anon, authenticated;
revoke all on function public.gravar_xp_da_mudanca() from public, anon, authenticated;
revoke all on function public.acertar_o_xp_dos_itens() from public, anon, authenticated;
revoke all on function public.xp_total() from public, anon;
grant execute on function public.xp_total() to authenticated;

select public.acertar_o_xp_dos_itens();
