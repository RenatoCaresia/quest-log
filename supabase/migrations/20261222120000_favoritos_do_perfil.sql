-- Os seis favoritos do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 2). Os seis e o coração são
-- escolhas separadas: o coração continua sem limite, e nada daqui muda o coração, o status ou o XP.

-- Cada favorito aponta para uma obra do backlog da mesma pessoa: a chave dupla garante isso, e a obra que
-- sai do backlog leva o lugar dela junto.
alter table public.itens_do_backlog add constraint itens_do_backlog_id_e_dono unique (id, usuario_id);

create table public.favoritos_do_perfil (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null,
  lugar smallint not null constraint favoritos_do_perfil_seis_lugares check (lugar between 1 and 6),
  primary key (usuario_id, lugar),
  constraint favoritos_do_perfil_uma_vez unique (usuario_id, item_id),
  constraint favoritos_do_perfil_obra_da_conta foreign key (item_id, usuario_id)
    references public.itens_do_backlog (id, usuario_id) on delete cascade
);

-- Pela tabela, cada pessoa só lê os seus. Gravar é só pela função, que troca a lista inteira de uma vez.
alter table public.favoritos_do_perfil enable row level security;
revoke all on public.favoritos_do_perfil from public, anon, authenticated;
grant select on public.favoritos_do_perfil to authenticated;
create policy "cada pessoa lê os seus favoritos" on public.favoritos_do_perfil
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Troca os favoritos de quem entrou pela lista dada, na ordem. Recusa mais de seis, a mesma obra duas
-- vezes, uma obra que não é do backlog dela e uma obra nova que não está concluída nem tem o coração.
-- A que já estava entre os seis continua podendo ficar, mesmo sem o coração ou a conclusão.
create function public.guardar_favoritos(obras uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then
    raise exception 'Entre para guardar os favoritos.' using errcode = '42501';
  end if;
  obras := coalesce(obras, '{}');
  -- Duas abas ao mesmo tempo: uma espera a outra, e a lista que fica é a da última.
  perform pg_advisory_xact_lock(hashtextextended('favoritos-do-perfil:' || eu::text, 0));

  if cardinality(obras) > 6 then
    raise exception 'São seis favoritos no máximo.' using errcode = '23514';
  end if;
  if exists (
    select from unnest(obras) obra(id)
     where not exists (select from public.itens_do_backlog item where item.id = obra.id and item.usuario_id = eu)
  ) then
    raise exception 'Os favoritos saem do seu backlog.' using errcode = '42501';
  end if;
  if exists (
    select from unnest(obras) obra(id)
      join public.itens_do_backlog item on item.id = obra.id
     where not item.favorito and item.status <> 'concluido'
       and not exists (select from public.favoritos_do_perfil ja where ja.usuario_id = eu and ja.item_id = obra.id)
  ) then
    raise exception 'Um favorito novo precisa estar concluído ou ter o coração.' using errcode = '23514';
  end if;

  delete from public.favoritos_do_perfil where usuario_id = eu;
  insert into public.favoritos_do_perfil (usuario_id, item_id, lugar)
    select eu, obra.id, obra.lugar from unnest(obras) with ordinality as obra(id, lugar);
end;
$$;
revoke all on function public.guardar_favoritos(uuid[]) from public, anon;
grant execute on function public.guardar_favoritos(uuid[]) to authenticated;

-- A cópia dos dados leva os favoritos, na ordem. O resto da função é o de 20261221230000_cartao_do_perfil.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura) from eu left join public.contas conta on conta.usuario_id = eu.id),
    'titulos', (select coalesce(jsonb_agg(to_jsonb(item) - 'usuario_id' - 'id' order by item.adicionado_em, item.titulo), '[]')
                  from public.itens_do_backlog item join eu on item.usuario_id = eu.id),
    'sessoes', (select coalesce(jsonb_agg(to_jsonb(sessao) - 'usuario_id' - 'id' order by sessao.em, sessao.id), '[]')
                  from public.sessoes sessao join eu on sessao.usuario_id = eu.id),
    'temporadas_terminadas', (select coalesce(jsonb_agg(to_jsonb(vista) - 'usuario_id' order by vista.em, vista.temporada), '[]')
                  from public.temporadas_terminadas vista join eu on vista.usuario_id = eu.id),
    'progresso', (select coalesce(jsonb_agg(to_jsonb(evento) - 'usuario_id' - 'id' order by evento.criado_em, evento.id), '[]')
                  from public.eventos_de_progresso evento join eu on evento.usuario_id = eu.id),
    'xp', (select coalesce(jsonb_agg(to_jsonb(evento) - 'usuario_id' - 'id' - 'transacao' order by evento.criado_em, evento.id), '[]')
                  from public.eventos_de_xp evento join eu on evento.usuario_id = eu.id),
    'side_quests', (select coalesce(jsonb_agg(to_jsonb(quest) - 'usuario_id' order by quest.criada_em), '[]')
                  from public.side_quests quest join eu on quest.usuario_id = eu.id),
    'metas_anuais', (select coalesce(jsonb_agg(to_jsonb(meta) - 'usuario_id' order by meta.criada_em), '[]')
                  from public.metas_anuais meta join eu on meta.usuario_id = eu.id),
    'conquistas', (select coalesce(jsonb_agg(to_jsonb(descoberta) - 'usuario_id' - 'conquista_id' order by descoberta.descoberta_em), '[]')
                  from public.descobertas descoberta join eu on descoberta.usuario_id = eu.id),
    'conquistas_antigas', (select coalesce(jsonb_agg(to_jsonb(antiga) - 'usuario_id' order by antiga.desbloqueada_em), '[]')
                  from public.conquistas antiga join eu on antiga.usuario_id = eu.id),
    'favoritos', (select coalesce(jsonb_agg(jsonb_build_object('lugar', favorito.lugar, 'titulo', item.titulo, 'midia', item.midia, 'id_na_fonte', item.id_na_fonte) order by favorito.lugar), '[]')
                  from public.favoritos_do_perfil favorito join eu on favorito.usuario_id = eu.id
                  join public.itens_do_backlog item on item.id = favorito.item_id)
  )
$$;
