-- Adicionar já com um status (QL-03, docs/features/ql-03-adicionar.feature).
-- Testes: supabase/tests/database/adicionar-com-status.test.sql

-- O título entra como "Quero", como sempre, e muda de status na mesma gravação. Assim valem, sem
-- repetir nada, as regras e os gatilhos de mudar pela ficha: as transições (Pausado não vem de
-- Quero), a data, o XP, as quests, as metas e as conquistas. Se a mudança for recusada, o título
-- também não entra. Devolve o resultado da ação, como mudar_item.
-- Roda com as permissões de quem chama: as colunas que o app não pode gravar continuam recusadas.
create function public.adicionar_item(dados jsonb, mudancas jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  campos text;
begin
  select string_agg(format('%I', campo), ', ') into campos from jsonb_object_keys(dados) as campo;
  execute format(
    'insert into public.itens_do_backlog (%1$s) select %1$s from jsonb_populate_record(null::public.itens_do_backlog, $1)', campos)
    using dados;
  return public.mudar_item(dados ->> 'id_na_fonte', mudancas);
end;
$$;

revoke all on function public.adicionar_item(jsonb, jsonb) from public, anon;
grant execute on function public.adicionar_item(jsonb, jsonb) to authenticated;
