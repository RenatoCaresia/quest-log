-- "Assisti de novo" (QL-06, docs/features/ql-06-conquistas.feature): rever registra outra sessão da
-- obra, sem dar de novo o XP dela.
-- Testes: supabase/tests/database/ver_de_novo.test.sql

-- Registra que quem entrou viu de novo uma obra concluída. null se ela não está concluída na conta.
-- Roda como o dono das tabelas (security definer), porque o app não grava sessões: quem viu vem da
-- sessão de quem entrou, e o dia, do relógio do banco.
create function public.ver_de_novo(item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  fuso_de_agora text := public.fuso_da_conta(dono);
begin
  if not exists (select 1 from public.itens_do_backlog where usuario_id = dono and id_na_fonte = item and status = 'concluido') then
    return null;
  end if;
  insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso)
    values (dono, item, true, now(), (now() at time zone fuso_de_agora)::date, fuso_de_agora);
  return '{}';
end;
$$;

revoke all on function public.ver_de_novo(text) from public, anon;
grant execute on function public.ver_de_novo(text) to authenticated;
