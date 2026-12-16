-- "Assisti de novo" (QL-06, docs/features/ql-06-conquistas.feature): rever registra outra sessão da
-- obra, no máximo uma por dia, sem dar de novo o XP dela. No dia certo, descobre a conquista.
-- Testes: supabase/tests/database/ver_de_novo.test.sql

-- Uma sessão por dia de cada obra, contando o dia da conclusão: um toque duplo, duas abas ou tocar
-- várias vezes não juntam sessões.
create unique index sessoes_uma_por_dia on public.sessoes (usuario_id, id_na_fonte, dia);

-- Confere só as conquistas que esta obra pode completar e grava as novas. O dia é o de uma sessão
-- que acabou de entrar; sem ele, as de data ficam de fora. Saiu de registrar_conclusao, porque agora
-- rever também confere.
create function segredos.conferir_a_obra(dono uuid, item text, midia_do_item text, dia_da_sessao date, agora timestamptz) returns void
language plpgsql set search_path = '' as $$
declare
  possiveis uuid[];
begin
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

  -- Duas ações da mesma pessoa ao mesmo tempo, em duas abas, esperam uma pela outra: sem isso, cada
  -- uma veria só a metade dela, e a combinação nunca se completaria.
  perform pg_advisory_xact_lock(hashtextextended('descobertas:' || dono::text, 0));
  perform segredos.descobrir(dono, possiveis, agora);
end;
$$;

-- Uma obra acabou de ser concluída: registra a sessão, se é a primeira vez, e confere. Concluir de
-- novo o que já tinha sido visto não é outra sessão, e por isso não vale por uma data.
create or replace function segredos.registrar_conclusao(dono uuid, item text, midia_do_item text, agora timestamptz) returns void
language plpgsql set search_path = '' as $$
declare
  fuso_de_agora text := public.fuso_da_conta(dono);
  dia_da_sessao date;
begin
  insert into public.sessoes (usuario_id, id_na_fonte, em, dia, fuso)
    values (dono, item, agora, (agora at time zone fuso_de_agora)::date, fuso_de_agora)
    on conflict (usuario_id, id_na_fonte) where not de_novo do nothing
    returning dia into dia_da_sessao;
  perform segredos.conferir_a_obra(dono, item, midia_do_item, dia_da_sessao, agora);
end;
$$;

-- Registra que a pessoa viu de novo uma obra concluída, no dia do fuso dela, e confere, como numa
-- conclusão. Devolve se a sessão é nova: false se o dia já tinha uma, e null se a obra não está
-- concluída na conta. O item fica preso até o fim: quem desmarcar a conclusão em outra aba espera.
create function segredos.registrar_de_novo(dono uuid, item text, agora timestamptz) returns boolean
language plpgsql set search_path = '' as $$
declare
  fuso_de_agora text := public.fuso_da_conta(dono);
  midia_do_item text;
  dia_da_sessao date;
begin
  select midia into midia_do_item from public.itens_do_backlog
   where usuario_id = dono and id_na_fonte = item and status = 'concluido'
     for update;
  if midia_do_item is null then
    return null;
  end if;
  insert into public.sessoes (usuario_id, id_na_fonte, de_novo, em, dia, fuso)
    values (dono, item, true, agora, (agora at time zone fuso_de_agora)::date, fuso_de_agora)
    on conflict (usuario_id, id_na_fonte, dia) do nothing
    returning dia into dia_da_sessao;
  if dia_da_sessao is null then
    return false;
  end if;
  perform segredos.conferir_a_obra(dono, item, midia_do_item, dia_da_sessao, agora);
  return true;
end;
$$;

revoke all on all functions in schema segredos from public, anon, authenticated;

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
