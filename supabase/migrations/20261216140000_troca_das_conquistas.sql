-- A troca das conquistas (QL-06, docs/features/ql-06-conquistas.feature, "As dez conquistas antigas
-- saem, e o XP delas fica"): as dez saem de todos os caminhos, e só o motor das secretas continua.
-- Nenhum evento de XP é criado, mudado nem apagado aqui: o saldo de cada conta fica igual.
-- O registro das antigas (public.conquistas) e o XP delas, com o motivo 'conquista', ficam como
-- histórico. O app que está no ar ainda lê o registro até este PR ser juntado, então a leitura só se
-- fecha numa migration seguinte.
-- Testes: supabase/tests/database/troca_das_conquistas.test.sql

-- Os três caminhos que desbloqueavam: mudar um item, guardar o fuso e completar uma side quest.
drop trigger desbloquear_conquistas on public.itens_do_backlog;
drop trigger desbloquear_conquistas on public.contas;

-- A mesma função da migration das side quests, sem a Missão Cumprida. Precisa do XP da conclusão já
-- gravado: os gatilhos do mesmo momento rodam em ordem alfabética, e "side_quests" vem depois de
-- "gravar_xp".
create or replace function public.acertar_as_side_quests_da_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := case when tg_op = 'DELETE' then old.usuario_id else new.usuario_id end;
begin
  -- A conta está sendo apagada e leva as quests e os eventos junto: não há o que acertar.
  if not exists (select 1 from auth.users where id = dono) then
    return null;
  end if;
  perform public.acertar_as_side_quests(dono);
  return null;
end;
$$;

-- As regras das dez, o acerto das retroativas e a marca do aviso antigo no Início.
drop function public.desbloquear_conquistas_da_mudanca();
drop function public.acertar_as_conquistas();
drop function public.desbloquear_conquistas(uuid, boolean);
drop function public.conquistas_cumpridas(uuid, text);
drop function public.ver_as_retroativas();
