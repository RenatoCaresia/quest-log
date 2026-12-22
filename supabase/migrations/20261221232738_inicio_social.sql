-- Início, 21/12/2026. A única porta da API resolve a conta pela sessão.
-- O esquema não exposto é separado do perfil. Não há carga de atividades antigas.
create schema social;
revoke all on schema social from public, anon, authenticated;
grant usage on schema social to authenticated;
alter default privileges in schema social revoke execute on functions from public;

create table social.pessoas (
  dono uuid primary key references auth.users on delete cascade,
  chave uuid not null default gen_random_uuid() unique,
  preferencias jsonb not null default '{"amigos":true,"obras":true,"notas":true,"quests":true,"conquistas":true}',
  desde timestamptz not null default clock_timestamp()
);
create table social.lacos (
  de uuid not null references social.pessoas on delete cascade,
  para uuid not null references social.pessoas on delete cascade,
  pedido timestamptz not null default clock_timestamp(),
  aceite timestamptz,
  primary key (de,para), check (de <> para)
);
create unique index um_laco on social.lacos(least(de,para), greatest(de,para));
create index pedidos_recebidos on social.lacos(para);
create table social.bloqueios (
  de uuid not null references social.pessoas on delete cascade,
  para uuid not null references social.pessoas on delete cascade,
  primary key (de,para), check (de <> para)
);
create index quem_bloqueou on social.bloqueios(para);
create table social.eventos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references social.pessoas on delete cascade,
  criado timestamptz not null default clock_timestamp(),
  grupo text not null check (grupo in ('Obras','Quests','Conquistas')),
  acao text not null,
  item uuid references public.itens_do_backlog on delete cascade,
  descoberta uuid references public.descobertas on delete cascade,
  quest uuid references public.side_quests on delete cascade,
  nivel integer,
  temporada integer
);
create index atividades_por_pessoa on social.eventos(autor, criado desc);
create index atividade_da_obra on social.eventos(item);
create index atividade_da_descoberta on social.eventos(descoberta);
create index atividade_da_quest on social.eventos(quest);
create table social.marcacoes (
  evento uuid not null references social.eventos on delete cascade,
  dono uuid not null references social.pessoas on delete cascade,
  tipo text not null check (tipo in ('curtir','ocultar','denunciar')),
  em timestamptz not null default clock_timestamp(),
  primary key (evento,dono,tipo)
);
create index marcacoes_da_pessoa on social.marcacoes(dono);
create table social.comentarios (
  id uuid primary key default gen_random_uuid(),
  evento uuid not null references social.eventos on delete cascade,
  autor uuid not null references social.pessoas on delete cascade,
  em timestamptz not null default clock_timestamp(),
  texto text not null check (length(btrim(texto)) between 1 and 500),
  spoiler boolean not null
);
create index respostas on social.comentarios(evento,em desc);
create index respostas_do_autor on social.comentarios(autor);
create table social.indicacoes (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references social.pessoas on delete cascade,
  para uuid not null references social.pessoas on delete cascade,
  em timestamptz not null default clock_timestamp(),
  obra jsonb not null,
  texto text not null check (length(texto)<=240),
  dispensada boolean not null default false,
  check (de <> para)
);
create index recebidas on social.indicacoes(para,em desc);
create unique index indicacao_unica on social.indicacoes(de,para,(obra->>'id'));

alter table social.pessoas enable row level security;
alter table social.lacos enable row level security;
alter table social.bloqueios enable row level security;
alter table social.eventos enable row level security;
alter table social.marcacoes enable row level security;
alter table social.comentarios enable row level security;
alter table social.indicacoes enable row level security;
revoke all on all tables in schema social from public, anon, authenticated;

create function social.bloqueado(a uuid,b uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from social.bloqueios where (de=a and para=b) or (de=b and para=a))
$$;

create function social.desde(a uuid,b uuid) returns timestamptz
language sql stable set search_path='' as $$
  select aceite from social.lacos where (de=a and para=b) or (de=b and para=a)
$$;

-- A permissão é conferida novamente a cada consulta e a cada interação.
create function social.visivel(eu uuid, evento social.eventos) returns boolean
language sql stable set search_path='' as $$
  select exists (
    select from social.pessoas p
    where p.dono=evento.autor and evento.criado>=p.desde
      and evento.criado>=social.desde(eu,p.dono)
      and not social.bloqueado(eu,p.dono)
      and (p.preferencias->>'amigos')::boolean
      and (p.preferencias->>lower(evento.grupo))::boolean
  )
$$;

-- Não copie a linha do backlog. Mesmo o status aqui é o de quem está lendo.
create function social.obra(i public.itens_do_backlog,eu uuid) returns jsonb
language sql stable set search_path='' as $$
  select case when i.id is not null then jsonb_build_object(
    'id',i.id_na_fonte,'titulo',i.titulo,'tituloOriginal',i.titulo_original,
    'ano',i.ano,'midia',i.midia,'autoria',i.autoria,'capa',i.capa,'nota',null,
    'volumeGoogle',case when i.id_na_fonte like 'gb-%' then substr(i.id_na_fonte,4) end,
    'status',(select status from public.itens_do_backlog where usuario_id=eu and id_na_fonte=i.id_na_fonte))
  end
$$;

-- A busca exata e os pedidos mostram só um identificador social e o avatar.
create function social.cartao(eu uuid,alvo uuid,detalhe boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'chave',p.chave,'usuario',c.usuario,'avatar',c.avatar,'fundo',coalesce(c.fundo,'fita'),
    'moldura',coalesce(c.moldura,'simples'),'nome',case when amigos then c.nome end,
    'biografia',case when amigos and detalhe then c.biografia end,
    'xp',case when amigos and detalhe then coalesce((select sum(xp) from public.eventos_de_xp where usuario_id=alvo),0) end,
    'favoritos',case when amigos and detalhe then (
      select jsonb_agg(obra) from (
        select social.obra(i,eu) as obra from public.itens_do_backlog i
        where i.usuario_id=alvo and i.favorito
          and exists(select from social.eventos e where e.item=i.id and social.visivel(eu,e))
        order by i.status_desde desc limit 3
      ) f
    ) end)
  from social.pessoas p join public.contas c on c.usuario_id=p.dono
  cross join lateral (select eu=alvo or social.desde(eu,alvo) is not null as amigos) v
  where p.dono=alvo
$$;

-- Os gatilhos acrescentam somente os marcos compartilháveis. Sem amizade ativa
-- não há registro. Nenhum deles consulta o diário ou altera uma linha da obra.
create function social.registrar() returns trigger language plpgsql security definer set search_path='' as $$
declare
  u uuid := new.usuario_id;
  pref jsonb;
  total bigint;
  novo_nivel integer;
  id_obra uuid;
  acao_obra text;
begin
  select preferencias into pref from social.pessoas where dono=u;
  if pref is null then return new; end if;
  if tg_table_name='itens_do_backlog' and tg_op='UPDATE' then
    if old.status is not distinct from new.status then return new; end if;
    -- Uma correção retira o evento anterior da lista e encerra suas interações.
    delete from social.eventos where item=new.id and temporada is null;
  end if;
  if not (pref->>'amigos')::boolean or not exists (
    select from social.lacos where (de=u or para=u) and aceite is not null
  ) then return new; end if;

  if tg_table_name='itens_do_backlog' then
    if new.status not in ('em_andamento','concluido') or not (pref->>'obras')::boolean then return new; end if;
    acao_obra := case when new.status='em_andamento' then
      case new.midia when 'livro' then 'começou um livro' when 'jogo' then 'começou um jogo' when 'filme' then 'começou um filme' else 'começou uma série' end
    else
      case new.midia when 'livro' then 'terminou um livro' when 'jogo' then 'zerou um jogo' when 'filme' then 'assistiu a um filme' else 'concluiu uma série' end
    end;
    insert into social.eventos(autor,grupo,acao,item) values (u,'Obras',acao_obra,new.id);
  elsif tg_table_name='temporadas_terminadas' then
    if (pref->>'obras')::boolean then
      select id into id_obra from public.itens_do_backlog where usuario_id=u and id_na_fonte=new.id_na_fonte;
      if id_obra is not null then
        insert into social.eventos(autor,grupo,acao,item,temporada) values (u,'Obras','terminou uma temporada',id_obra,new.temporada);
      end if;
    end if;
  elsif tg_table_name='descobertas' then
    if (pref->>'conquistas')::boolean then
      insert into social.eventos(autor,grupo,acao,descoberta) values (u,'Conquistas','desbloqueou uma conquista',new.id);
    end if;
  elsif tg_table_name='eventos_de_xp' then
    if new.motivo='quest' and (pref->>'quests')::boolean then
      delete from social.eventos where autor=u and quest::text=new.id_na_fonte;
      if new.xp>0 then
        insert into social.eventos(autor,grupo,acao,quest)
        select u,'Quests','completou uma quest',q.id from public.side_quests q
        where q.usuario_id=u and q.id::text=new.id_na_fonte;
      end if;
    end if;
    if (pref->>'conquistas')::boolean then
      select coalesce(sum(xp),0) into total from public.eventos_de_xp where usuario_id=u;
      novo_nivel := floor((1+sqrt(1+greatest(total,0)/125.0))/2);
      if new.xp<0 then delete from social.eventos where autor=u and eventos.nivel>novo_nivel;
      elsif novo_nivel>1 and (total-new.xp)<500::bigint*novo_nivel*(novo_nivel-1)
          and not exists(select from social.eventos e where e.autor=u and e.nivel=novo_nivel) then
        insert into social.eventos(autor,grupo,acao,nivel) values (u,'Conquistas','subiu de nível',novo_nivel);
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger social_obra after insert or update of status on public.itens_do_backlog
  for each row execute function social.registrar();
create trigger social_temporada after insert on public.temporadas_terminadas
  for each row execute function social.registrar();
create trigger social_descoberta after insert on public.descobertas
  for each row execute function social.registrar();
create trigger social_xp after insert on public.eventos_de_xp
  for each row execute function social.registrar();

-- As respostas só aparecem para o próprio autor ou enquanto as duas amizades continuarem ativas.
create function social.respostas(eu uuid, alvo social.eventos)
returns setof social.comentarios language sql stable set search_path='' as $$
  select c.* from social.comentarios c where c.evento=alvo.id
    and c.em>=social.desde(c.autor,alvo.autor)
    and (c.autor=eu or c.em>=social.desde(eu,c.autor))
    and not social.bloqueado(eu,c.autor)
$$;

create function social.publicacao(eu uuid, e social.eventos, limite int)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id', e.id,'autor',social.cartao(eu,e.autor),'acao',e.acao,
    'quando',case when now()-e.criado < interval '1 minute' then 'agora'
      when now()-e.criado < interval '1 hour' then 'há ' || floor(extract(epoch from now()-e.criado)/60) || ' min'
      when now()-e.criado < interval '1 day' then 'há ' || floor(extract(epoch from now()-e.criado)/3600) || ' h'
      else to_char(e.criado at time zone coalesce((select fuso from public.contas where usuario_id=eu),'America/Sao_Paulo'),'DD/MM/YYYY') end,
    'obra',social.obra(i,eu),
    'nota',case when e.temporada is null and (p.preferencias->>'notas')::boolean then i.nota end,
    'temporada',e.temporada,'nivel',e.nivel,
    'raridade',d.raridade,
    'titulo',case when d.id is not null and exists(select from public.descobertas x where x.usuario_id=eu and x.conquista_id=d.conquista_id)
                    then d.nome
                  when q.id is not null then 'Concluir ' || q.quantidade || ' ' ||
                    case q.midia when 'serie' then 'série' when 'livro' then 'livro' when 'filme' then 'filme' when 'jogo' then 'jogo' else 'obra' end ||
                    case when q.quantidade=1 then '' else 's' end || ' em ' || q.dias || ' dias'
              end,
    'curti',exists(select from social.marcacoes m where m.evento=e.id and m.dono=eu and m.tipo='curtir'),
    'curtidas',(select count(*) from social.marcacoes m where m.evento=e.id and m.tipo='curtir' and m.em>=social.desde(e.autor,m.dono) and not social.bloqueado(eu,m.dono)),
    'total',(select count(*) from social.respostas(eu,e)),
    'respostas',coalesce((select jsonb_agg(jsonb_build_object(
       'id',c.id,'autor',social.cartao(eu,c.autor),'texto',c.texto,'spoiler',c.spoiler,'meu',c.autor=eu) order by c.em)
       from (select * from social.respostas(eu,e) order by em desc limit limite) c),'[]')
  )
  from social.pessoas p
  left join public.itens_do_backlog i on i.id=e.item and i.usuario_id=e.autor
  left join public.descobertas d on d.id=e.descoberta and d.usuario_id=e.autor
  left join public.side_quests q on q.id=e.quest and q.usuario_id=e.autor
  where p.dono=e.autor
$$;

create function social.indicacao(eu uuid, r social.indicacoes) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('id',r.id,'pessoa',social.cartao(eu,case when eu=r.de then r.para else r.de end),
    'obra',r.obra || jsonb_build_object('status',(select status from public.itens_do_backlog where usuario_id=eu and id_na_fonte=r.obra->>'id')),
    'texto',r.texto)
$$;

create function social.pessoal(eu uuid) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'companhia',coalesce((
      select jsonb_object_agg(meu.id_na_fonte,colegas.lista)
      from public.itens_do_backlog meu
      cross join lateral (
        select jsonb_agg(social.cartao(eu,autores.autor)) lista from (
          select e.autor from social.eventos e join public.itens_do_backlog i on e.item=i.id
          where i.id_na_fonte=meu.id_na_fonte and i.status='em_andamento' and e.temporada is null
            and social.visivel(eu,e)
          order by e.criado desc limit 2
        ) autores
      ) colegas
      where meu.usuario_id=eu and meu.status='em_andamento' and colegas.lista is not null
    ),'{}'),
    'indicacoes',coalesce((
      select jsonb_agg(social.indicacao(eu,r) order by r.em desc) from social.indicacoes r
      where r.para=eu and not r.dispensada and r.em>=social.desde(eu,r.de)
        and not exists(select from public.itens_do_backlog where usuario_id=eu and id_na_fonte=r.obra->>'id')
    ),'[]')
  )
$$;

create function social.feed(eu uuid,filtro text,limite int,respostas int) returns jsonb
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

-- A chave externa de uma pessoa nunca é o UUID de autenticação. Descoberta só por
-- @usuário exato. Nem nome civil, nem e-mail ou dados da conta na pesquisa.
create function social.executar(pedido jsonb) returns jsonb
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
      select from jsonb_each(opcoes) where key not in ('amigos','obras','notas','quests','conquistas') or jsonb_typeof(value)<>'boolean'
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
      -- Só um título do próprio backlog ou de uma atividade que o remetente pode ver.
      select social.obra(i,eu)-'status' into titulo from public.itens_do_backlog i
      where i.id_na_fonte=pedido->>'obra' and (i.usuario_id=eu or
        exists(select from social.eventos e where e.item=i.id and social.visivel(eu,e)))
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

revoke execute on all functions in schema social from public, anon, authenticated;
grant execute on function social.executar(jsonb) to authenticated;
create function public.inicio_social(pedido jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select social.executar(pedido)
$$;
revoke all on function public.inicio_social(jsonb) from public, anon;
grant execute on function public.inicio_social(jsonb) to authenticated;
