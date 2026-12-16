-- "Assisti de novo" (QL-06, docs/features/ql-06-conquistas.feature): rever registra outra sessão da
-- obra, no máximo uma por dia, sem dar de novo o XP dela.
-- Testes: supabase/tests/database/ver_de_novo.test.sql

-- Uma sessão por dia de cada obra, contando o dia da conclusão: um toque duplo, duas abas ou tocar
-- várias vezes não juntam sessões.
create unique index sessoes_uma_por_dia on public.sessoes (usuario_id, id_na_fonte, dia);

-- Registra que a pessoa viu de novo uma obra concluída, no dia do fuso dela. Devolve se a sessão é
-- nova: false se o dia já tinha uma, e null se a obra não está concluída na conta.
create function segredos.registrar_de_novo(dono uuid, item text, agora timestamptz) returns boolean
language plpgsql set search_path = '' as $$
declare
  fuso_de_agora text := public.fuso_da_conta(dono);
begin
  if not exists (select 1 from public.itens_do_backlog where usuario_id = dono and id_na_fonte = item and status = 'concluido') then
    return null;
  end if;
  insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso)
    values (dono, item, true, agora, (agora at time zone fuso_de_agora)::date, fuso_de_agora)
    on conflict (usuario_id, id_na_fonte, dia) do nothing;
  return found;
end;
$$;

revoke all on function segredos.registrar_de_novo(uuid, text, timestamptz) from public, anon, authenticated;

-- O que o app chama. Roda como o dono das tabelas (security definer), porque o app não grava
-- sessões: a conta é a de quem entrou, e o dia, o do relógio do banco.
create function public.ver_de_novo(item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  nova boolean := segredos.registrar_de_novo((select auth.uid()), item, now());
begin
  if nova is null then
    return null;
  end if;
  return jsonb_build_object('nova', nova);
end;
$$;

revoke all on function public.ver_de_novo(text) from public, anon;
grant execute on function public.ver_de_novo(text) to authenticated;
