-- As conquistas fixadas no Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 7): até três, só das que a
-- pessoa descobriu, na ordem em que ela marcou. Nada daqui dá XP nem muda uma descoberta.

-- Cada fixada aponta para uma descoberta da mesma pessoa: a chave dupla garante isso.
alter table public.descobertas add constraint descobertas_id_e_dono unique (id, usuario_id);

create table public.conquistas_fixadas (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descoberta_id uuid not null,
  lugar smallint not null constraint conquistas_fixadas_tres_lugares check (lugar between 1 and 3),
  primary key (usuario_id, lugar),
  constraint conquistas_fixadas_uma_vez unique (usuario_id, descoberta_id),
  constraint conquistas_fixadas_descoberta_da_conta foreign key (descoberta_id, usuario_id)
    references public.descobertas (id, usuario_id) on delete cascade
);

-- Pela tabela, cada pessoa só lê as suas. Gravar é só pela função, que troca a lista inteira de uma vez.
alter table public.conquistas_fixadas enable row level security;
revoke all on public.conquistas_fixadas from public, anon, authenticated;
grant select on public.conquistas_fixadas to authenticated;
create policy "cada pessoa lê as suas fixadas" on public.conquistas_fixadas
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Troca as fixadas de quem entrou pela lista dada, na ordem. A que outra pessoa descobriu e a que não existe
-- têm a mesma resposta, para ninguém saber por ela o que existe.
create function public.guardar_fixadas(descobertas uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then
    raise exception 'Entre para fixar.' using errcode = '42501';
  end if;
  descobertas := coalesce(descobertas, '{}');
  -- Duas abas ao mesmo tempo: uma espera a outra, e a lista que fica é a da última.
  perform pg_advisory_xact_lock(hashtextextended('conquistas-fixadas:' || eu::text, 0));

  if cardinality(descobertas) > 3 then
    raise exception 'São três no máximo.' using errcode = '23514';
  end if;
  if exists (
    select from unnest(descobertas) escolhida(id)
     where not exists (select from public.descobertas minha where minha.id = escolhida.id and minha.usuario_id = eu)
  ) then
    raise exception 'Só dá para fixar o que você descobriu.' using errcode = '42501';
  end if;

  delete from public.conquistas_fixadas where usuario_id = eu;
  insert into public.conquistas_fixadas (usuario_id, descoberta_id, lugar)
    select eu, escolhida.id, escolhida.lugar from unnest(descobertas) with ordinality as escolhida(id, lugar);
end;
$$;
revoke all on function public.guardar_fixadas(uuid[]) from public, anon;
grant execute on function public.guardar_fixadas(uuid[]) to authenticated;

-- A cópia dos dados leva as fixadas, na ordem. O resto da função é o de 20261222160000_notificacoes_e_conversas.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura,
                                                 'imagem_do_avatar', conta.imagem_do_avatar, 'imagem_do_fundo', conta.imagem_do_fundo)
                    || jsonb_strip_nulls(jsonb_build_object('notificacoes',social.minhas_notificacoes(eu.id)))
                 from eu left join public.contas conta on conta.usuario_id = eu.id),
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
                  join public.itens_do_backlog item on item.id = favorito.item_id),
    'conquistas_fixadas', (select coalesce(jsonb_agg(jsonb_build_object('lugar', fixada.lugar, 'nome', descoberta.nome) order by fixada.lugar), '[]')
                  from public.conquistas_fixadas fixada join eu on fixada.usuario_id = eu.id
                  join public.descobertas descoberta on descoberta.id = fixada.descoberta_id)
  )
$$;
