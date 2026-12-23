-- Os itens do Perfil que se ganham (QL-13, docs/features/ql-13-perfil.feature, fatia 9, e docs/regras-do-jogo.md,
-- "Itens do Perfil"). O banco dá na hora em que a condição é cumprida, guarda para sempre e só deixa vestir o que é
-- da pessoa. Troca funções e regras que o app publicado usa.
-- Testes: supabase/tests/database/itens-do-perfil.test.sql

-- O que cada um já ganhou, com o dia. O item é a parte do cartão e o id: "fundo:locadora".
create table public.itens_ganhos (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  item text not null,
  ganho_em timestamptz not null default now(),
  primary key (usuario_id, item)
);
alter table public.itens_ganhos enable row level security;

-- Cada um lê só os seus. Ninguém ganha, muda nem apaga pelo app: só as funções abaixo gravam.
revoke all on public.itens_ganhos from anon, authenticated;
grant select on public.itens_ganhos to authenticated;
create policy "cada um vê só os próprios itens" on public.itens_ganhos
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

-- Os 19 itens e a condição de cada um: um nível, uma meta anual que peça pelo menos o mínimo ou um número de quests.
-- A mesma lista, com os nomes, está em src/domain/conta/itens.ts: um item novo entra nos dois lugares.
create function public.condicoes_dos_itens() returns table (item text, nivel integer, midia text, minimo integer, quests integer)
language sql immutable set search_path = '' as $$
  values
    ('avatar:fita', 3, null::text, null::integer, null::integer),
    ('moldura:carretel', 5, null, null, null),
    ('fundo:locadora', 8, null, null, null),
    ('moldura:neon', 10, null, null, null),
    ('avatar:fantasma', 12, null, null, null),
    ('fundo:farol', 15, null, null, null),
    ('fundo:fora-do-ar', 20, null, null, null),
    ('avatar:foguete', 20, null, null, null),
    ('moldura:ouro', 30, null, null, null),
    ('fundo:sala-escura', null, 'filme', 12, null),
    ('titulo:primeira-fila', null, 'filme', 12, null),
    ('fundo:barras-de-cor', null, 'serie', 4, null),
    ('titulo:so-mais-um-episodio', null, 'serie', 4, null),
    ('fundo:luz-de-leitura', null, 'livro', 4, null),
    ('titulo:rato-de-sebo', null, 'livro', 4, null),
    ('fundo:fliperama', null, 'jogo', 3, null),
    ('titulo:ultima-ficha', null, 'jogo', 3, null),
    ('moldura:pelicula', null, null, null, 1),
    ('avatar:projetor', null, null, null, 10)
$$;

-- Quantas quests uma pessoa tem completadas agora, individuais ou em conjunto. Completada é a que tem a recompensa no
-- extrato: desfazer estorna, e completar de novo devolve, então cada uma conta uma vez.
create function public.quests_completadas_de(dono uuid) returns integer
language sql stable set search_path = '' as $$
  select count(*)::integer from (
    select from public.eventos_de_xp where usuario_id = dono and motivo in ('quest', 'grupo') group by motivo, id_na_fonte having sum(xp) > 0
  ) completadas
$$;

-- As de quem pergunta, para a tela dizer quantas faltam. O RLS já filtra.
create function public.quests_completadas() returns integer
language sql stable security definer set search_path = '' as $$
  select public.quests_completadas_de((select auth.uid()))
$$;

-- Dá a uma pessoa os itens que ela já cumpre e ainda não tem. Um item ganho nunca sai nem muda de dia. O nível n pede
-- 500 · n · (n − 1) de XP, como em src/domain/progressao/nivel.ts.
create function public.dar_os_itens(dono uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.itens_ganhos (usuario_id, item)
  select dono, condicao.item
    from public.condicoes_dos_itens() condicao
   where not exists (select from public.itens_ganhos ganho where ganho.usuario_id = dono and ganho.item = condicao.item)
     and case
       when condicao.nivel is not null then
         (select sum(evento.xp) from public.eventos_de_xp evento where evento.usuario_id = dono) >= 500 * condicao.nivel * (condicao.nivel - 1)
       when condicao.midia is not null then exists (
         select from public.metas_anuais meta
          where meta.usuario_id = dono and meta.midia = condicao.midia and meta.quantidade >= condicao.minimo
            and (select sum(evento.xp) from public.eventos_de_xp evento
                  where evento.usuario_id = dono and evento.motivo = 'meta' and evento.id_na_fonte = meta.id::text) > 0)
       else public.quests_completadas_de(dono) >= condicao.quests
     end
  on conflict do nothing
$$;

-- Tudo o que dá um item também dá XP: subir de nível, completar uma meta e completar uma quest, sozinho ou com os
-- amigos. Por isso basta olhar o extrato, e o item chega na mesma ação.
create function public.dar_os_itens_do_xp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.dar_os_itens(new.usuario_id);
  return null;
end;
$$;
create trigger dar_os_itens after insert on public.eventos_de_xp
  for each row when (new.xp > 0) execute function public.dar_os_itens_do_xp();

-- O título que a pessoa escolheu no lugar do título do nível. Sem escolha, vale o do nível.
alter table public.contas
  add column titulo text constraint contas_titulo_existe check (titulo in ('primeira-fila', 'so-mais-um-episodio', 'rato-de-sebo', 'ultima-ficha')),
  drop constraint contas_avatar_existe,
  add constraint contas_avatar_existe check (avatar in ('claquete', 'televisao', 'controle', 'livro', 'coracao', 'estrela', 'imagem', 'fita', 'fantasma', 'foguete', 'projetor')),
  drop constraint contas_fundo_existe,
  add constraint contas_fundo_existe check (fundo in ('fita', 'telhados', 'imagem', 'locadora', 'farol', 'fora-do-ar', 'sala-escura', 'barras-de-cor', 'luz-de-leitura', 'fliperama')),
  drop constraint contas_moldura_existe,
  add constraint contas_moldura_existe check (moldura in ('simples', 'quatro-cores', 'carretel', 'neon', 'ouro', 'pelicula'));
grant insert (titulo), update (titulo) on public.contas to authenticated;

-- O cartão só veste o que é livre ou o que a pessoa ganhou.
create function public.conferir_os_itens_do_cartao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select from public.condicoes_dos_itens() condicao
     where condicao.item in ('avatar:' || new.avatar, 'fundo:' || new.fundo, 'moldura:' || new.moldura, 'titulo:' || new.titulo)
       and not exists (select from public.itens_ganhos ganho where ganho.usuario_id = new.usuario_id and ganho.item = condicao.item)
  ) then
    raise exception 'item_trancado' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger conferir_os_itens before insert or update of avatar, fundo, moldura, titulo on public.contas
  for each row execute function public.conferir_os_itens_do_cartao();

-- Quem já cumpriu a condição antes de os itens existirem ganha agora (decidido em 23/12/2026).
create function public.dar_os_itens_de_antes() returns void
language sql set search_path = '' as $$
  select public.dar_os_itens(conta.usuario_id) from (select distinct usuario_id from public.eventos_de_xp) conta
$$;

revoke all on function public.condicoes_dos_itens() from public, anon, authenticated;
revoke all on function public.quests_completadas_de(uuid) from public, anon, authenticated;
revoke all on function public.dar_os_itens(uuid) from public, anon, authenticated;
revoke all on function public.dar_os_itens_do_xp() from public, anon, authenticated;
revoke all on function public.conferir_os_itens_do_cartao() from public, anon, authenticated;
revoke all on function public.dar_os_itens_de_antes() from public, anon, authenticated;
revoke all on function public.quests_completadas() from public, anon;
grant execute on function public.quests_completadas() to authenticated;

-- O amigo vê o título escolhido. O resto da função é o de 20261223120000_favoritos_no_cartao_dos_amigos.sql.
create or replace function social.cartao(eu uuid,alvo uuid,detalhe boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave,'usuario',c.usuario,'avatar',c.avatar,'fundo',coalesce(c.fundo,'fita'),
    'moldura',coalesce(c.moldura,'simples'),'nome',case when amigos then c.nome end,
    'biografia',case when amigos and detalhe then c.biografia end,'titulo',case when amigos and detalhe then c.titulo end,
    'xp',case when amigos and detalhe then coalesce((select sum(xp) from public.eventos_de_xp where usuario_id=alvo),0) end,
    -- Os escolhidos, na ordem, mesmo os de antes da amizade. Vai só o que é da obra (social.obra).
    'favoritos',case when amigos and detalhe and social.mostra_favoritos(alvo) then (
      select jsonb_agg(social.obra(i,eu) order by f.lugar)
      from public.favoritos_do_perfil f join public.itens_do_backlog i on i.id=f.item_id
      where f.usuario_id=alvo
    ) end)
  from social.pessoas p join public.contas c on c.usuario_id=p.dono
  cross join lateral (select eu=alvo or social.desde(eu,alvo) is not null as amigos) v
  where p.dono=alvo
$$;

-- A cópia dos dados leva os itens e o título. O resto da função é o de 20261222183000_conquistas_fixadas.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura, 'titulo', conta.titulo,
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
    'itens_do_perfil', (select coalesce(jsonb_agg(to_jsonb(ganho) - 'usuario_id' order by ganho.ganho_em, ganho.item), '[]')
                  from public.itens_ganhos ganho join eu on ganho.usuario_id = eu.id),
    'conquistas_fixadas', (select coalesce(jsonb_agg(jsonb_build_object('lugar', fixada.lugar, 'nome', descoberta.nome) order by fixada.lugar), '[]')
                  from public.conquistas_fixadas fixada join eu on fixada.usuario_id = eu.id
                  join public.descobertas descoberta on descoberta.id = fixada.descoberta_id)
  )
$$;

select public.dar_os_itens_de_antes();
