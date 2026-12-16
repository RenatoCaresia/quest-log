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

-- ---------- O resultado da ação ----------

-- O XP de antes, o de depois e só o que a gravação de agora deu a quem entrou. Saiu de mudar_item,
-- que continua igual para o app, porque agora rever também devolve o resultado. Chamada sozinha, por
-- fora, não mostra nada além do saldo de quem chamou: nenhum evento é da transação dela.
create function public.resultado_da_acao(ultimo_de_antes bigint) returns jsonb
language sql stable set search_path = '' as $$
  with desta_acao as (
    select id, motivo, xp, id_na_fonte
      from public.eventos_de_xp
     where usuario_id = (select auth.uid()) and id > ultimo_de_antes and transacao = pg_current_xact_id()
  ),
  saldo as (
    select public.xp_total() as depois, coalesce((select sum(xp) from desta_acao), 0) as ganho
  )
  select jsonb_build_object(
           'antes', saldo.depois - saldo.ganho,
           'depois', saldo.depois,
           'eventos', coalesce(
             (select jsonb_agg(jsonb_build_object('motivo', motivo, 'xp', xp, 'origem', id_na_fonte) order by id) from desta_acao), '[]'),
           'descobertas', coalesce(
             (select jsonb_agg(
                       jsonb_build_object('id', descoberta.id, 'nome', descoberta.nome, 'frase', descoberta.frase,
                                          'raridade', descoberta.raridade, 'xp', descoberta.xp, 'obras', descoberta.obras)
                       order by evento.id)
                from desta_acao evento
                join public.descobertas descoberta on descoberta.id::text = evento.id_na_fonte
               where evento.motivo = 'descoberta'), '[]'))
    from saldo
$$;

revoke all on function public.resultado_da_acao(bigint) from public, anon;
grant execute on function public.resultado_da_acao(bigint) to authenticated;

create or replace function public.mudar_item(item text, mudancas jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  campos text;
  mudados integer;
  ultimo_de_antes bigint;
begin
  select string_agg(format('%1$I = mudanca.%1$I', campo), ', ') into campos from jsonb_object_keys(mudancas) as campo;
  if campos is null then
    raise exception 'sem-mudanca' using errcode = '22023';
  end if;

  select coalesce(max(id), 0) into ultimo_de_antes from public.eventos_de_xp where usuario_id = dono;

  execute format(
    'update public.itens_do_backlog alvo set %s from jsonb_populate_record(null::public.itens_do_backlog, $1) as mudanca
      where alvo.usuario_id = $2 and alvo.id_na_fonte = $3', campos)
    using mudancas, dono, item;
  get diagnostics mudados = row_count;
  if mudados = 0 then
    return null;
  end if;

  return public.resultado_da_acao(ultimo_de_antes);
end;
$$;

-- ---------- O que o app chama ----------

-- Rever. Roda como o dono das tabelas (security definer), porque o app não grava sessões: a conta é
-- a de quem entrou, e o dia, o do relógio do banco. Devolve o resultado da ação, com "nova" (false se
-- a sessão de hoje já estava registrada) e o dia dela, ou null, se a obra não está concluída.
create function public.ver_de_novo(item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  ultimo_de_antes bigint;
  nova boolean;
begin
  select coalesce(max(id), 0) into ultimo_de_antes from public.eventos_de_xp where usuario_id = dono;
  nova := segredos.registrar_de_novo(dono, item, now());
  if nova is null then
    return null;
  end if;
  return public.resultado_da_acao(ultimo_de_antes)
    || jsonb_build_object('nova', nova, 'dia', (now() at time zone public.fuso_da_conta(dono))::date);
end;
$$;

-- O "Desfazer": tira a sessão daquele dia. A primeira, a da conclusão, só sai com a conta, e uma
-- descoberta que a sessão deu continua com a pessoa (docs/regras-do-jogo.md). Devolve se tirou.
create function public.desfazer_ver_de_novo(item text, dia_da_sessao date) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.sessoes
   where usuario_id = (select auth.uid()) and id_na_fonte = item and dia = dia_da_sessao and de_novo;
  return found;
end;
$$;

revoke all on function public.ver_de_novo(text), public.desfazer_ver_de_novo(text, date) from public, anon;
grant execute on function public.ver_de_novo(text), public.desfazer_ver_de_novo(text, date) to authenticated;
