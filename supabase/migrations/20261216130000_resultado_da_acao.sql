-- O resultado de uma ação (QL-06, docs/features/ql-06-conquistas.feature, "O XP é só o desta ação").
-- Até aqui, o app lia o XP antes e depois de gravar, e o que outra aba ganhasse no meio entrava na
-- comemoração desta. A função mudar_item grava e devolve, na mesma transação, só o que aquela
-- gravação deu. O app passa a usá-la com a telinha da conquista; até lá, continua como está.
-- Testes: supabase/tests/database/resultado_da_acao.test.sql

-- A transação que gravou cada evento. Os de antes ficam sem.
alter table public.eventos_de_xp add column transacao xid8;
alter table public.eventos_de_xp alter column transacao set default pg_current_xact_id();

-- Muda um item de quem entrou e devolve o resultado, ou null, se o item não é dele:
--   {"antes", "depois", "eventos": [{"motivo", "xp", "origem"}], "descobertas": [{"id", "nome", ...}]}
-- As mudanças são os campos do item que mudam, com o valor novo. Roda com as permissões de quem
-- chama: só entram os campos que o app já podia mudar, e as regras da tabela valem do mesmo jeito.
create function public.mudar_item(item text, mudancas jsonb) returns jsonb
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

  return (
    with desta_acao as (
      select id, motivo, xp, id_na_fonte
        from public.eventos_de_xp
       where usuario_id = dono and id > ultimo_de_antes and transacao = pg_current_xact_id()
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
  );
end;
$$;

revoke all on function public.mudar_item(text, jsonb) from public, anon;
grant execute on function public.mudar_item(text, jsonb) to authenticated;
