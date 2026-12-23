-- O cartão que os amigos veem mostra os seis favoritos do Perfil, na ordem da pessoa (QL-13,
-- docs/features/ql-13-perfil.feature, 23/12/2026), no lugar das três obras com o coração que tinham uma
-- atividade compartilhada. Troca funções que o app publicado usa.

-- A opção "Favoritos do Perfil", já marcada, para as contas novas e para as de agora. "Só eu" continua
-- escondendo tudo: quem já tinha escolhido segue escondido.
alter table social.pessoas alter column preferencias
  set default '{"amigos":true,"obras":true,"notas":true,"quests":true,"conquistas":true,"favoritos":true}';
update social.pessoas set preferencias = '{"favoritos":true}'::jsonb || preferencias where not preferencias ? 'favoritos';

-- Se a pessoa deixa os amigos verem os favoritos. Quem chama confere a amizade.
create function social.mostra_favoritos(alvo uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from social.pessoas p where p.dono=alvo
    and (p.preferencias->>'amigos')::boolean and (p.preferencias->>'favoritos')::boolean)
$$;
revoke execute on function social.mostra_favoritos(uuid) from public, anon, authenticated;

-- A busca exata e os pedidos continuam com só um identificador social e o avatar. O resto da função é o de
-- 20261221232738_inicio_social.sql.
create or replace function social.cartao(eu uuid,alvo uuid,detalhe boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave,'usuario',c.usuario,'avatar',c.avatar,'fundo',coalesce(c.fundo,'fita'),
    'moldura',coalesce(c.moldura,'simples'),'nome',case when amigos then c.nome end,
    'biografia',case when amigos and detalhe then c.biografia end,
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

-- O pedido 'vitrine', a opção nova e a indicação de um favorito visto no cartão. O resto da função é o de
-- 20261221232738_inicio_social.sql.
create or replace function social.executar(pedido jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  eu uuid := auth.uid();
  operacao text := pedido->>'tipo';
  alvo uuid;
  outra uuid;
  mensagem text := btrim(coalesce(pedido->>'texto',''));
  opcoes jsonb;
  titulo jsonb;
  pub social.eventos;
  limite integer;
  respostas integer;
begin
  if eu is null or not exists(select from auth.users where id=eu) then
    raise exception 'Sessão necessária' using errcode='42501';
  end if;
  if jsonb_typeof(pedido) is distinct from 'object' or octet_length(pedido::text)>8192 then return 'false'; end if;
  if operacao='pessoal' then
    if not exists(select from social.lacos where (de=eu or para=eu) and aceite is not null) then
      return '{"companhia":{},"indicacoes":[]}';
    end if;
    return social.pessoal(eu);
  end if;
  -- O aviso do Perfil: há algum amigo, e ele pode ver os favoritos.
  if operacao='vitrine' then
    return to_jsonb(social.mostra_favoritos(eu) and exists(select from social.lacos where (de=eu or para=eu) and aceite is not null));
  end if;
  insert into social.pessoas(dono) values(eu) on conflict do nothing;

  if operacao='feed' then
    limite := least(500,greatest(1,coalesce((pedido->>'limite')::int,12)));
    respostas := least(500,greatest(1,coalesce((pedido->>'comentarios')::int,12)));
    return social.feed(eu,coalesce(pedido->>'filtro','Todas'),limite,respostas);
  elsif operacao='pessoas' then
    if mensagem !~ '^[a-z0-9_]{3,20}$' or not exists(select from public.contas where usuario_id=eu and usuario is not null) then return '[]'; end if;
    select usuario_id into outra from public.contas where usuario=mensagem and usuario_id<>eu;
    if outra is null or social.bloqueado(eu,outra) then return '[]'; end if;
    insert into social.pessoas(dono) values(outra) on conflict do nothing;
    return jsonb_build_array(social.cartao(eu,outra));
  elsif operacao='catalogo' then
    return coalesce((select jsonb_agg(obra) from (
      select social.obra(i,eu) obra from public.itens_do_backlog i
      where i.usuario_id=eu and position(lower(mensagem) in lower(i.titulo))>0
      order by i.titulo limit 30
    ) t),'[]');
  elsif operacao='privacidade' then
    opcoes := pedido->'preferencias';
    if jsonb_typeof(opcoes) is distinct from 'object' or exists(
      select from jsonb_each(opcoes) where key not in ('amigos','obras','notas','quests','conquistas','favoritos') or jsonb_typeof(value)<>'boolean'
    ) then return 'false'; end if;
    update social.pessoas set
      desde=case when opcoes->>'amigos'='true' and preferencias->>'amigos'='false' then clock_timestamp() else desde end,
      preferencias=preferencias||opcoes where dono=eu;
    return 'true';
  elsif operacao='reexibir' then
    delete from social.marcacoes where dono=eu and marcacoes.tipo='ocultar';
    return 'true';
  end if;

  alvo := (pedido->>'alvo')::uuid;
  if alvo is null then return 'false'; end if;
  if operacao in ('pedir','aceitar','recusar','cancelar','remover','bloquear','desbloquear','indicar') then
    select dono into outra from social.pessoas where chave=alvo;
    if outra is null or outra=eu then return 'false'; end if;
    -- Serializa aceite, bloqueio e pedido cruzado sempre na mesma ordem.
    perform 1 from social.pessoas where dono in (eu,outra) order by dono for update;
    if operacao='desbloquear' then
      delete from social.bloqueios where de=eu and para=outra;
    elsif operacao in ('bloquear','remover') then
      delete from social.lacos where ((de=eu and para=outra) or (de=outra and para=eu)) and (operacao='bloquear' or aceite is not null);
      if not found and operacao='remover' then return 'false'; end if;
      delete from social.indicacoes where (de=eu and para=outra) or (de=outra and para=eu);
      if operacao='bloquear' then insert into social.bloqueios(de,para) values(eu,outra) on conflict do nothing; end if;
      return 'true';
    elsif social.bloqueado(eu,outra) then return 'false';
    elsif operacao='pedir' then
      if (select count(*) from public.contas where usuario_id in (eu,outra) and usuario is not null) <> 2 then return 'false'; end if;
      insert into social.lacos(de,para) values(eu,outra) on conflict do nothing;
    elsif operacao='aceitar' then
      update social.lacos set aceite=clock_timestamp() where de=outra and para=eu and aceite is null;
    elsif operacao='recusar' then
      delete from social.lacos where de=outra and para=eu and aceite is null;
    elsif operacao='cancelar' then
      delete from social.lacos where de=eu and para=outra and aceite is null;
    elsif operacao='indicar' then
      if social.desde(eu,outra) is null or length(mensagem)>240 then return 'false'; end if;
      -- Só um título do próprio backlog, de uma atividade ou de um favorito que o remetente pode ver.
      select social.obra(i,eu)-'status' into titulo from public.itens_do_backlog i
      where i.id_na_fonte=pedido->>'obra' and (i.usuario_id=eu or
        exists(select from social.eventos e where e.item=i.id and social.visivel(eu,e)) or
        (social.desde(eu,i.usuario_id) is not null and social.mostra_favoritos(i.usuario_id)
          and exists(select from public.favoritos_do_perfil f where f.item_id=i.id)))
      order by (i.usuario_id=eu) desc limit 1;
      if titulo is null then return 'false'; end if;
      insert into social.indicacoes(de,para,obra,texto) values(eu,outra,titulo,mensagem) on conflict do nothing;
    end if;
    return to_jsonb(found);
  end if;

  if operacao in ('dispensar','restaurar') then
    update social.indicacoes set dispensada=(operacao='dispensar') where id=alvo and para=eu;
    return to_jsonb(found);
  elsif operacao='excluir' then
    delete from social.comentarios where id=alvo and autor=eu;
    return to_jsonb(found);
  end if;
  select * into pub from social.eventos e where e.id=alvo and social.visivel(eu,e);
  if not found then return 'false'; end if;
  if operacao='comentar' then
    if length(mensagem) not between 1 and 500 then return 'false'; end if;
    insert into social.comentarios(evento,autor,texto,spoiler) values(alvo,eu,mensagem,coalesce((pedido->>'spoiler')::boolean,false));
  elsif operacao in ('curtir','ocultar','denunciar') then
    insert into social.marcacoes(evento,dono,tipo) values(alvo,eu,operacao) on conflict do nothing;
  elsif operacao in ('descurtir','mostrar') then
    delete from social.marcacoes m where m.evento=alvo and m.dono=eu and m.tipo=case when operacao='descurtir' then 'curtir' else 'ocultar' end;
  else return 'false';
  end if;
  return 'true';
exception when invalid_text_representation or numeric_value_out_of_range then
  return 'false';
end;
$$;
