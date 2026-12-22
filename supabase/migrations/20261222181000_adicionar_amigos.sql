-- Descoberta entre contas com @. A busca não concede acesso ao cartão privado.
-- A chave pública continua válida se o autor trocar o @. Ler um convite não cria um laço.
create function social.resumo_publico(alvo uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave, 'usuario',c.usuario, 'nome',c.nome,
    'avatar',case when c.avatar <> 'imagem' then c.avatar end
  )
  from social.pessoas p join public.contas c on c.usuario_id=p.dono
  where p.dono=alvo and c.usuario is not null
$$;

create function social.termo_de_busca(termo text) returns text
language sql immutable strict set search_path='' as $$
  select translate(lower(btrim(termo)), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$$;

-- Só amizades aceitas podem ligar duas pessoas. Os dois sentidos usam os índices de laços.
create function social.amigos_com_usuario(conta uuid) returns table(amigo uuid)
language sql stable set search_path='' as $$
  select c.usuario_id from social.lacos l
  join public.contas c on c.usuario_id=case when l.de=conta then l.para else l.de end
  where (l.de=conta or l.para=conta) and l.aceite is not null
    and c.usuario is not null and not social.bloqueado(conta,c.usuario_id)
$$;

create function social.descobrir(pedido jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  eu constant uuid := auth.uid();
  tipo constant text := pedido->>'tipo';
  valor constant text := btrim(coalesce(pedido->>'valor',''));
  arroba constant boolean := left(valor,1)='@';
  termo text;
  alvo uuid;
  ids uuid[];
  lista jsonb := '[]';
  comuns jsonb := '[]';
begin
  if eu is null or not exists(select from public.contas where usuario_id=eu and usuario is not null)
    or tipo is null or tipo not in ('sugestoes','busca','detalhe','convite') or length(valor)>60
    then return null; end if;
  insert into social.pessoas(dono) values(eu) on conflict do nothing;

  if tipo='busca' then
    termo := social.termo_de_busca(case when arroba then substr(valor,2) else valor end);
    -- Posição literal, sem interpretar caracteres da busca como curingas.
    if termo <> '' then
      ids := array(
        select c.usuario_id from public.contas c
        where c.usuario is not null and c.usuario_id<>eu
          and (strpos(c.usuario,termo)>0 or
            (not arroba and strpos(social.termo_de_busca(coalesce(c.nome,'') || ' ' || c.usuario),termo)>0))
          and not social.bloqueado(eu,c.usuario_id)
        order by (c.usuario=termo) desc, social.termo_de_busca(coalesce(c.nome,c.usuario)), c.usuario
        limit 25
      );
      -- Como na busca exata, cria só a chave pública se a conta nunca abriu Amigos.
      insert into social.pessoas(dono) select unnest(ids) on conflict do nothing;
      select coalesce(jsonb_agg(social.resumo_publico(id) order by pos),'[]') into lista
        from unnest(ids) with ordinality as candidatos(id,pos);
    end if;
  elsif tipo='sugestoes' then
    select coalesce(jsonb_agg(social.resumo_publico(s.id) || jsonb_build_object('emComum',s.total)
      order by s.total desc,s.id),'[]') into lista
    from (
      select proximo.amigo as id,count(*) as total
      from social.amigos_com_usuario(eu) meu
      cross join lateral social.amigos_com_usuario(meu.amigo) proximo
      where proximo.amigo<>eu and not social.bloqueado(eu,proximo.amigo)
        and not exists(select from social.lacos l where
          (l.de=eu and l.para=proximo.amigo) or (l.para=eu and l.de=proximo.amigo))
      group by proximo.amigo order by count(*) desc,proximo.amigo limit 25
    ) s;
  else
    if valor ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select p.dono into alvo from social.pessoas p join public.contas c on c.usuario_id=p.dono
        where p.chave=valor::uuid and c.usuario is not null and not social.bloqueado(eu,p.dono);
    end if;
    if alvo is not null and (alvo<>eu or tipo='convite') then
      lista := jsonb_build_array(social.resumo_publico(alvo));
      if tipo='detalhe' then
        select coalesce(jsonb_agg(social.resumo_publico(a.amigo)),'[]') into comuns
          from social.amigos_com_usuario(eu) a join social.amigos_com_usuario(alvo) b using(amigo);
      end if;
    end if;
  end if;
  return jsonb_build_object('eu',social.resumo_publico(eu),'pessoas',lista,'comuns',comuns);
end;
$$;

revoke all on function social.resumo_publico(uuid), social.termo_de_busca(text),
  social.amigos_com_usuario(uuid), social.descobrir(jsonb) from public, anon, authenticated;
grant execute on function social.descobrir(jsonb) to authenticated;

create function public.descobrir_amigos(pedido jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select social.descobrir(pedido)
$$;
revoke all on function public.descobrir_amigos(jsonb) from public, anon;
grant execute on function public.descobrir_amigos(jsonb) to authenticated;
