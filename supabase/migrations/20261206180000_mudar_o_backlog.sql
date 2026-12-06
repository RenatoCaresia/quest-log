-- Gerenciar o backlog (QL-04, docs/features/ql-04-backlog.feature): mudar o status, dar
-- nota e marcar favorito. Como na QL-03, o banco garante as regras, e não só a tela.
-- Testes: supabase/tests/database/mudar-o-backlog.test.sql

alter table public.itens_do_backlog
  -- Desde quando o item está no status atual. Para Concluído, é a data da conclusão atual,
  -- que o filtro "Concluídos em" usa (decidido com o Renato em 06/12/2026).
  add column status_desde timestamptz not null default now(),
  -- A nota guardada de 1 a 10: cada ponto é meia estrela (de meia a 5 estrelas).
  add column nota smallint constraint itens_do_backlog_nota_de_meia_a_cinco_estrelas check (nota between 1 and 10),
  add column favorito boolean not null default false,
  add constraint itens_do_backlog_nota_so_de_concluido check (nota is null or status = 'concluido');

-- Quem já estava no backlog está em "Quero" desde que entrou.
update public.itens_do_backlog set status_desde = adicionado_em;

-- A tabela de transições de docs/regras-do-jogo.md (decidida em 01/12/2026), a mesma de
-- src/domain/backlog/status.ts. Ficar no mesmo status não é uma mudança.
create function public.pode_mudar_de_status(de text, para text) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when de = para then false
    -- Sair de Concluído só desmarcando a conclusão, e o item volta para Em andamento.
    when de = 'concluido' then para = 'em_andamento'
    -- Pausado só vem de Em andamento: não dá para pausar o que não começou.
    when para = 'pausado' then de = 'em_andamento'
    else true
  end
$$;

-- Antes de gravar uma mudança: confere a transição, anota desde quando e apaga a nota ao
-- desmarcar a conclusão. Os erros usam o código de "check violation" (23514), como os das
-- outras regras da tabela.
create function public.antes_de_mudar_um_item_do_backlog() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if not public.pode_mudar_de_status(old.status, new.status) then
      raise exception 'De "%" não dá para ir para "%" (docs/regras-do-jogo.md).', old.status, new.status
        using errcode = 'check_violation';
    end if;
    new.status_desde := now();
    -- Desmarcar a conclusão apaga a nota: ao concluir de novo, a pessoa avalia de novo.
    if old.status = 'concluido' then
      new.nota := null;
    end if;
  elsif old.nota is not null and new.nota is null then
    raise exception 'Depois da primeira nota, dá para trocar, mas não tirar.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger antes_de_mudar
  before update on public.itens_do_backlog
  for each row execute function public.antes_de_mudar_um_item_do_backlog();

-- As funções não ficam abertas a quem não entrou.
revoke all on function public.pode_mudar_de_status(text, text) from public, anon;
grant execute on function public.pode_mudar_de_status(text, text) to authenticated;
revoke all on function public.antes_de_mudar_um_item_do_backlog() from public, anon, authenticated;

-- Pelo app, só o status, a nota e o favorito mudam. O título e a capa são a cópia da busca,
-- e "desde quando" é o banco que grava.
grant update (status, nota, favorito) on public.itens_do_backlog to authenticated;

create policy "cada um muda só o próprio backlog" on public.itens_do_backlog
  for update to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);
