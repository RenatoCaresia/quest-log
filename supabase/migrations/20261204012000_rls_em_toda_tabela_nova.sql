-- Toda tabela nova do schema public nasce com o RLS ligado (QL-03).
-- Sem RLS, uma tabela do public fica aberta a quem tem a chave pública do app. Este gatilho
-- de evento liga o RLS logo depois de cada CREATE TABLE, então esquecer não abre nada:
-- a tabela nasce fechada, e cada migration escreve as políticas e as permissões dela.

create function public.ligar_rls_em_tabela_nova()
returns event_trigger
language plpgsql
set search_path = ''
as $$
declare
  comando record;
begin
  for comando in
    select object_identity
    from pg_event_trigger_ddl_commands()
    where object_type in ('table', 'partitioned table')
      and schema_name = 'public'
  loop
    -- Sem "exception when others": se ligar o RLS falhar, a criação da tabela falha junto.
    execute format('alter table %s enable row level security', comando.object_identity);
  end loop;
end;
$$;

-- Ninguém chama esta função de fora: ela só roda como gatilho.
revoke all on function public.ligar_rls_em_tabela_nova() from public, anon, authenticated;

create event trigger ligar_rls_em_tabela_nova
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function public.ligar_rls_em_tabela_nova();
