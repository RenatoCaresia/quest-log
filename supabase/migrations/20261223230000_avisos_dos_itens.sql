-- Os avisos dos itens do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 10). A ação passa a dizer os itens
-- que deu, para a comemoração, e cada item guarda se já foi avisado, para o Início, e se já foi visto em "Editar
-- perfil", para o "Novo". Troca duas funções que o app publicado usa, sem tirar nada do que elas devolvem.
-- Testes: supabase/tests/database/avisos-dos-itens.test.sql

alter table public.itens_ganhos
  -- O ganho de XP que trouxe o item. Os de antes dos avisos não têm: o Início fala deles de outro jeito.
  add column pelo_evento bigint,
  add column avisado_em timestamptz,
  add column visto_em timestamptz;

-- As condições são as de 20261223150000_itens_do_perfil.sql. Agora o item guarda o evento.
drop function public.dar_os_itens(uuid);
create function public.dar_os_itens(dono uuid, evento bigint default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.itens_ganhos (usuario_id, item, pelo_evento)
  select dono, condicao.item, evento
    from public.condicoes_dos_itens() condicao
   where not exists (select from public.itens_ganhos ganho where ganho.usuario_id = dono and ganho.item = condicao.item)
     and case
       when condicao.nivel is not null then
         (select sum(extrato.xp) from public.eventos_de_xp extrato where extrato.usuario_id = dono) >= 500 * condicao.nivel * (condicao.nivel - 1)
       when condicao.midia is not null then exists (
         select from public.metas_anuais meta
          where meta.usuario_id = dono and meta.midia = condicao.midia and meta.quantidade >= condicao.minimo
            and (select sum(extrato.xp) from public.eventos_de_xp extrato
                  where extrato.usuario_id = dono and extrato.motivo = 'meta' and extrato.id_na_fonte = meta.id::text) > 0)
       else public.quests_completadas_de(dono) >= condicao.quests
     end
  on conflict do nothing
$$;

create or replace function public.dar_os_itens_do_xp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.dar_os_itens(new.usuario_id, new.id);
  return null;
end;
$$;

-- O resultado da ação, de 20261216160000_ver_de_novo.sql, com os itens que ela deu.
create or replace function public.resultado_da_acao(ultimo_de_antes bigint) returns jsonb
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
               where evento.motivo = 'descoberta'), '[]'),
           'itens', coalesce(
             (select jsonb_agg(ganho.item order by ganho.item)
                from public.itens_ganhos ganho
               where ganho.usuario_id = (select auth.uid()) and ganho.pelo_evento in (select id from desta_acao)), '[]'))
    from saldo
$$;

-- Marca os itens de quem entrou como avisados, quando o aviso aparece, ou também como vistos, quando a parte deles
-- aparece em "Editar perfil". O primeiro dia fica. Um item que não é da pessoa não muda nada.
create function public.marcar_itens(itens text[], vistos boolean) returns void
language sql security definer set search_path = '' as $$
  update public.itens_ganhos
     set avisado_em = coalesce(avisado_em, now()),
         visto_em = case when vistos then coalesce(visto_em, now()) else visto_em end
   where usuario_id = (select auth.uid()) and item = any (itens)
$$;

revoke all on function public.dar_os_itens(uuid, bigint) from public, anon, authenticated;
revoke all on function public.marcar_itens(text[], boolean) from public, anon;
grant execute on function public.marcar_itens(text[], boolean) to authenticated;
