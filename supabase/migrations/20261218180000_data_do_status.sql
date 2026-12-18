-- A data do status é da pessoa (QL-04, docs/features/ql-04-backlog.feature).
-- Testes: supabase/tests/database/data-do-status.test.sql

-- Duas datas, de propósito. "status_desde" continua sendo o instante do registro, que só o banco
-- grava: a ordem do Início sai dela, e o XP, as quests, as metas e as conquistas contam pelos eventos
-- do mesmo instante. "data_do_status" é o dia que a pessoa diz ("terminei em 3 de março"), para a
-- ficha, o card e o filtro "Concluídos em". Sem ela, vale o dia do registro.
alter table public.itens_do_backlog
  add column data_do_status date,
  add constraint itens_do_backlog_data_do_status check (
    data_do_status is null or (data_do_status >= '1900-01-01' and status <> 'quero')
  );

grant update (data_do_status) on public.itens_do_backlog to authenticated;

-- Antes de gravar: um status novo começa sem a data do anterior, e uma data nova vai até hoje, no
-- fuso da conta. Uma data que já estava lá não é conferida de novo: quem viaja para um fuso atrás
-- continua mudando o resto do item. Roda como o dono das tabelas (security definer) só para ler o
-- fuso da conta do item, que o app não pergunta ao banco.
create function public.datar_o_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.data_do_status := null;
  elsif new.data_do_status is distinct from old.data_do_status
    and new.data_do_status > (now() at time zone public.fuso_da_conta(new.usuario_id))::date then
    raise exception 'A data do status vai até hoje (docs/features/ql-04-backlog.feature).'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger datar_o_status
  before update of status, data_do_status on public.itens_do_backlog
  for each row execute function public.datar_o_status();

revoke all on function public.datar_o_status() from public, anon, authenticated;
