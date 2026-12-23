-- A pessoa escolhe quem vê as fotos do cartão: todo mundo, só os amigos ou só ela (QL-13,
-- docs/features/ql-13-perfil.feature, 23/12/2026). Até aqui, só ela via. Troca funções que o app publicado usa.
-- Os três valores também estão em src/domain/conta/fotos.ts.

-- Sem escolha (null), ninguém mais vê, e o Perfil pergunta. Começa em "Só amigos" para quem ainda não tem foto.
alter table social.pessoas add column fotos text default 'amigos'
  constraint pessoas_fotos_existe check (fotos in ('todos','amigos','eu'));

-- Quem já importou uma foto fez isso quando ninguém mais a via: escolhe antes de ela aparecer para alguém.
-- Quem nunca abriu Amigos ganha a linha aqui, porque a linha criada depois começaria em "Só amigos".
insert into social.pessoas(dono) select usuario_id from public.contas
  where imagem_do_avatar is not null or imagem_do_fundo is not null on conflict do nothing;
update social.pessoas p set fotos=null from public.contas c
  where c.usuario_id=p.dono and (c.imagem_do_avatar is not null or c.imagem_do_fundo is not null);

-- A denúncia é da foto, e não da pessoa: uma foto nova volta a aparecer para quem denunciou a antiga.
create table social.fotos_denunciadas (
  de uuid not null references social.pessoas on delete cascade,
  para uuid not null references social.pessoas on delete cascade,
  caminho text not null,
  em timestamptz not null default clock_timestamp(),
  primary key (de,caminho), check (de <> para)
);
create index denuncias_da_pessoa on social.fotos_denunciadas(para);
alter table social.fotos_denunciadas enable row level security;
revoke all on social.fotos_denunciadas from public, anon, authenticated;

create function social.quem_ve_as_fotos(alvo uuid) returns text
language sql stable set search_path='' as $$
  -- Sem a linha, a conta nunca abriu Amigos nem tinha foto: ela vai começar em "Só amigos".
  select case when exists(select from social.pessoas where dono=alvo)
    then (select fotos from social.pessoas where dono=alvo) else 'amigos' end
$$;

-- A única regra de quem vê: a foto que o cartão de "alvo" usa em "parte", se "eu" pode vê-la agora. Todo o
-- resto, da lista de amigos ao arquivo no Storage, pergunta aqui. O fundo fica no cartão, que é dos amigos.
create function social.foto_visivel(eu uuid,alvo uuid,parte text) returns jsonb
language sql stable set search_path='' as $$
  select imagem from public.contas c
  cross join lateral (select case
    when parte='avatar' and c.avatar='imagem' then c.imagem_do_avatar
    when parte='fundo' and c.fundo='imagem' then c.imagem_do_fundo end as imagem) i
  where c.usuario_id=alvo and imagem is not null and (eu=alvo or (
    case social.quem_ve_as_fotos(alvo)
      when 'todos' then parte='avatar' or social.desde(eu,alvo) is not null
      when 'amigos' then social.desde(eu,alvo) is not null
      else false end
    and not social.bloqueado(eu,alvo)
    and not exists(select from social.fotos_denunciadas d where d.de=eu and d.caminho=imagem->>'caminho')))
$$;

-- O que a tela recebe: o enquadramento e a versão, que muda com a foto. Sem o caminho, que começa pelo id da conta.
create function social.foto_na_tela(eu uuid,alvo uuid,parte text) returns jsonb
language sql stable set search_path='' as $$
  select imagem - 'caminho' || jsonb_build_object('versao',substring(imagem->>'caminho' from '([0-9a-f-]{36})\.jpg$'))
  from social.foto_visivel(eu,alvo,parte) imagem where imagem is not null
$$;

-- O caminho do arquivo, para a rota /api/fotos entregar a foto. null para quem não pode ver.
create function social.caminho_da_foto(pessoa uuid,parte text) returns text
language sql stable security definer set search_path='' as $$
  select social.foto_visivel(auth.uid(),p.dono,parte)->>'caminho' from social.pessoas p
  where p.chave=pessoa and auth.uid() is not null
$$;

-- A mesma regra no Storage, e só para baixar um arquivo de cada vez. Listar mostraria as pastas das contas, e
-- um endereço assinado continuaria abrindo depois de a pessoa mudar de ideia.
create function social.pode_baixar_a_foto(nome text) returns boolean
language sql stable security definer set search_path='' as $$
  select case when coalesce(storage.operation(),'') in ('storage.object.get_authenticated','object.get_authenticated')
    and nome ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/(avatar|fundo)-[0-9a-f-]{36}\.jpg$'
    then coalesce(social.foto_visivel(auth.uid(),split_part(nome,'/',1)::uuid,substring(nome from '/(avatar|fundo)-'))->>'caminho'=nome,false)
    else false end
$$;
create policy "imagens do perfil: quem pode ver baixa" on storage.objects for select to authenticated
  using (bucket_id='imagens-do-perfil' and social.pode_baixar_a_foto(name));

-- A escolha e a denúncia. A conta vem da sessão, como nos outros pedidos do Início.
create function social.gerir_fotos(pedido jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  eu uuid := auth.uid();
  alvo uuid;
begin
  if eu is null or not exists(select from auth.users where id=eu) then
    raise exception 'Sessão necessária' using errcode='42501';
  end if;
  if pedido->>'tipo'='quem_ve_fotos' then
    if not pedido ? 'quem' then return coalesce(to_jsonb(social.quem_ve_as_fotos(eu)),'null'); end if;
    if coalesce(pedido->>'quem','') not in ('todos','amigos','eu') then return 'false'; end if;
    insert into social.pessoas(dono,fotos) values(eu,pedido->>'quem') on conflict (dono) do update set fotos=excluded.fotos;
    return 'true';
  end if;
  select dono into alvo from social.pessoas where chave=(pedido->>'alvo')::uuid and dono<>eu;
  if alvo is null then return 'false'; end if;
  insert into social.pessoas(dono) values(eu) on conflict do nothing;
  insert into social.fotos_denunciadas(de,para,caminho)
    select eu,alvo,foto->>'caminho' from unnest(array['avatar','fundo']) parte
    cross join lateral social.foto_visivel(eu,alvo,parte) foto where foto is not null
    on conflict do nothing;
  return to_jsonb(found);
exception when invalid_text_representation then
  return 'false';
end;
$$;

revoke all on function social.quem_ve_as_fotos(uuid), social.foto_visivel(uuid,uuid,text), social.foto_na_tela(uuid,uuid,text),
  social.caminho_da_foto(uuid,text), social.pode_baixar_a_foto(text), social.gerir_fotos(jsonb) from public, anon, authenticated;
grant execute on function social.caminho_da_foto(uuid,text), social.pode_baixar_a_foto(text), social.gerir_fotos(jsonb) to authenticated;

create function public.foto_do_perfil(chave uuid,parte text) returns text
language sql stable security invoker set search_path='' as $$ select social.caminho_da_foto(chave,parte) $$;
revoke all on function public.foto_do_perfil(uuid,text) from public, anon;
grant execute on function public.foto_do_perfil(uuid,text) to authenticated;

create or replace function public.inicio_social(pedido jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select case when pedido->>'tipo' in ('central','ler_avisos','preferencia_aviso','conversa','silenciar','reativar','responder','gostar','desgostar')
   then social.gerir_avisos(pedido)
   when pedido->>'tipo' in ('quem_ve_fotos','denunciar_foto') then social.gerir_fotos(pedido)
   else social.executar(pedido) end
$$;

-- Na busca, nas sugestões, nos convites e nas quests em conjunto. Todas perguntam pela conta da sessão.
create or replace function social.resumo_publico(alvo uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave, 'usuario',c.usuario, 'nome',c.nome,
    'avatar',case when c.avatar <> 'imagem' or foto is not null then c.avatar end, 'imagemDoAvatar',foto
  )
  from social.pessoas p join public.contas c on c.usuario_id=p.dono
  cross join lateral (select social.foto_na_tela(auth.uid(),alvo,'avatar') as foto) f
  where p.dono=alvo and c.usuario is not null
$$;

-- Nas atividades, nos comentários, nos avisos e nas indicações; o fundo, só no cartão de um amigo. Uma foto que
-- a pessoa não pode ver chega como a inicial e a fita virgem. O resto da função é o de 20261223150000_itens_do_perfil.sql.
create or replace function social.cartao(eu uuid,alvo uuid,detalhe boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave,'usuario',c.usuario,'avatar',case when c.avatar<>'imagem' or foto is not null then c.avatar end,'imagemDoAvatar',foto,
    'fundo',case when c.fundo='imagem' and cena is null then 'fita' else coalesce(c.fundo,'fita') end,'imagemDoFundo',cena,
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
  cross join lateral (select social.foto_na_tela(eu,alvo,'avatar') as foto,
    case when amigos and detalhe then social.foto_na_tela(eu,alvo,'fundo') end as cena) f
  where p.dono=alvo
$$;

-- O feed leva a escolha das fotos, para a janela Privacidade. O resto da função é o de 20261221232738_inicio_social.sql.
create or replace function social.feed(eu uuid,filtro text,limite int,respostas int) returns jsonb
language sql stable set search_path='' as $$
  with pagina as materialized (
    select e.* from social.eventos e where e.autor in (
      select case when l.de=eu then l.para else l.de end from social.lacos l
      where (l.de=eu or l.para=eu) and l.aceite is not null
    ) and (filtro='Todas' or e.grupo=filtro) and social.visivel(eu,e)
      and not exists(select from social.marcacoes m where m.dono=eu and m.evento=e.id and m.tipo in ('ocultar','denunciar'))
    order by e.criado desc,e.id desc limit limite+1
  )
  select jsonb_build_object(
    'meuUsuario',(select usuario from public.contas where usuario_id=eu),
    'preferencias',(select preferencias from social.pessoas where dono=eu),
    'fotos',(select fotos from social.pessoas where dono=eu),
    'amigos',coalesce((select jsonb_agg(social.cartao(eu,case when l.de=eu then l.para else l.de end,true) order by l.aceite desc)
          from social.lacos l where (l.de=eu or l.para=eu) and l.aceite is not null),'[]'),
    'pedidos',coalesce((select jsonb_agg(social.cartao(eu,de) order by pedido desc) from social.lacos where para=eu and aceite is null),'[]'),
    'solicitados',coalesce((select jsonb_agg(social.cartao(eu,para) order by pedido desc) from social.lacos where de=eu and aceite is null),'[]'),
    'bloqueados',coalesce((select jsonb_agg(social.cartao(eu,para)) from social.bloqueios where de=eu),'[]'),
    'enviadas',coalesce((select jsonb_agg(social.indicacao(eu,r) order by r.em desc) from social.indicacoes r where r.de=eu and r.em>=social.desde(eu,r.para)),'[]'),
    'ocultas',(select count(*) from social.marcacoes where dono=eu and tipo='ocultar'),
    'mais',(select count(*)>limite from pagina),
    'atividades',coalesce((select jsonb_agg(social.publicacao(eu,e,respostas) order by e.criado desc,e.id desc)
      from social.eventos e where e.id in (select id from pagina order by criado desc,id desc limit limite)),'[]')
  )
$$;

-- A cópia dos dados diz quem vê as fotos. O resto da função é o de 20261223150000_itens_do_perfil.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura, 'titulo', conta.titulo,
                                                 'imagem_do_avatar', conta.imagem_do_avatar, 'imagem_do_fundo', conta.imagem_do_fundo,
                                                 'fotos', social.quem_ve_as_fotos(eu.id))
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
