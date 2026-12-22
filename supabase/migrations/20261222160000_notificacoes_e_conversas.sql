-- Mantém o histórico no próprio evento. Remover a obra ou a conta continua apagando-o por cascata.
alter table social.eventos add column arquivado boolean not null default false;
alter table social.comentarios add column resposta_a uuid references social.comentarios on delete set null;
create index respostas_ao_comentario on social.comentarios(resposta_a);
alter table social.pessoas add column avisos jsonb not null default '{}';
create table social.leituras (
  dono uuid references social.pessoas on delete cascade,
  chave text not null,
  ate timestamptz not null,
  primary key (dono,chave)
);
create table social.silencios (
  dono uuid references social.pessoas on delete cascade,
  evento uuid references social.eventos on delete cascade,
  primary key(dono,evento)
);
create index silencios_do_evento on social.silencios(evento);
create table social.aplausos (
  dono uuid references social.pessoas on delete cascade,
  comentario uuid references social.comentarios on delete cascade,
  em timestamptz not null default clock_timestamp(),
  primary key(dono,comentario)
);
create index curtidas_no_comentario on social.aplausos(comentario);
alter table social.leituras enable row level security;
alter table social.silencios enable row level security;
alter table social.aplausos enable row level security;
revoke all on social.leituras,social.silencios,social.aplausos from public,anon,authenticated;

create or replace function social.registrar() returns trigger language plpgsql security definer set search_path='' as $$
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
    -- Fecha a publicação no feed, mas preserva suas conversas e curtidas.
    update social.eventos set arquivado=true where item=new.id and temporada is null and not arquivado;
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


-- O feed só aceita marcos atuais. Para rever uma conversa antiga ainda é preciso
-- ter acesso à atividade original, inclusive após bloquear ou refazer uma amizade.
create function social.pode_conversar(eu uuid, evento social.eventos) returns boolean
language sql stable set search_path='' as $$
 select exists(
   select from social.pessoas p
   where p.dono=evento.autor and evento.criado>=p.desde
     and (eu=p.dono or evento.criado>=social.desde(eu,p.dono))
     and not social.bloqueado(eu,p.dono)
     and (p.preferencias->>'amigos')::boolean
     and (p.preferencias->>lower(evento.grupo))::boolean
 ) and not exists(select from social.marcacoes where dono=eu and marcacoes.evento=($2).id and tipo in ('denunciar','ocultar'))
$$;
create or replace function social.visivel(eu uuid, evento social.eventos) returns boolean
language sql stable set search_path='' as $$
 select not evento.arquivado and eu<>evento.autor and exists (
    select from social.pessoas p
    where p.dono=evento.autor and evento.criado>=p.desde
      and evento.criado>=social.desde(eu,p.dono)
      and not social.bloqueado(eu,p.dono)
      and (p.preferencias->>'amigos')::boolean
      and (p.preferencias->>lower(evento.grupo))::boolean
 )
$$;
create or replace function social.respostas(eu uuid, alvo social.eventos)
returns setof social.comentarios language sql stable set search_path='' as $$
  select c.* from social.comentarios c where c.evento=alvo.id
    and (c.autor=alvo.autor or c.em>=social.desde(c.autor,alvo.autor))
    and (c.autor=eu or c.em>=social.desde(eu,c.autor))
    and not social.bloqueado(eu,c.autor)
$$;

create function social.resumo_evento(eu uuid, e social.eventos)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',e.id,'acao',e.acao,'minha',e.autor=eu,'autor',social.cartao(eu,e.autor),
   'obra',social.obra(i,eu),
   'titulo',coalesce(i.titulo,case when e.nivel is not null then 'Nível '||e.nivel
      when e.quest is not null then 'Quest concluída'
      when exists(select from public.descobertas x where x.usuario_id=eu and x.conquista_id=d.conquista_id) then d.nome
      else 'Conquista secreta' end))
 from (values(1)) base(n)
 left join public.itens_do_backlog i on i.id=e.item and i.usuario_id=e.autor
 left join public.descobertas d on d.id=e.descoberta and d.usuario_id=e.autor
$$;

-- Os avisos são derivados dos vínculos e interações vigentes. Não se duplicam textos nem spoilers.
create function social.central(eu uuid) returns jsonb language sql stable set search_path='' as $$
 with meus as materialized (
   select e.* from social.eventos e where (e.autor=eu or e.id in (
    select c.evento from social.comentarios c where c.autor=eu))
    and social.pode_conversar(eu,e)
 ), falas as materialized (
   select c.*,e.autor as autor_obra from meus e cross join lateral social.respostas(eu,e) c
 ), fontes(tipo,ator,evento,indicacao,em) as (
   select 'pedidos',l.de,null::uuid,null::uuid,l.pedido from social.lacos l where l.para=eu and l.aceite is null
   union all select 'aceite',l.para,null,null,l.aceite from social.lacos l where l.de=eu and l.aceite is not null
   union all select 'indicacoes',r.de,null,r.id,r.em from social.indicacoes r where r.para=eu and not r.dispensada and r.em>=social.desde(eu,r.de)
   union all select case when pai.autor=eu then 'respostas' else 'comentarios' end,c.autor,c.evento,null,c.em
     from falas c left join falas pai on pai.id=c.resposta_a
     where c.autor<>eu and (c.autor_obra=eu or pai.autor=eu)
   union all select 'curtidas',m.dono,m.evento,null,m.em from social.marcacoes m join meus e on e.id=m.evento
     where e.autor=eu and m.tipo='curtir' and m.em>=social.desde(eu,m.dono)
   union all select 'curtidas',a.dono,c.evento,null,a.em from social.aplausos a join falas c on a.comentario=c.id
     where c.autor=eu and a.em>=social.desde(eu,a.dono) and (a.dono=c.autor_obra or a.em>=social.desde(a.dono,c.autor_obra))
 ), por_pessoa as (
   select f.tipo,f.evento,f.indicacao,f.ator,max(f.em) as em,
     f.tipo||'/'||coalesce(f.evento,f.indicacao,p.chave)::text as chave
   from fontes f join social.pessoas p on p.dono=f.ator
   where not social.bloqueado(eu,f.ator)
   group by f.tipo,f.evento,f.indicacao,f.ator,p.chave
 ), grupos as (
   select p.chave,p.tipo,p.evento,p.indicacao,max(p.em) as em,
     jsonb_agg(social.cartao(eu,p.ator) order by p.em desc) as quem
   from por_pessoa p where not exists(select from social.silencios s where s.dono=eu and s.evento=p.evento)
   group by p.chave,p.tipo,p.evento,p.indicacao
 ), recentes as (
   select distinct on (c.evento) c.* from falas c
   where c.autor_obra=eu or c.evento in (select minha.evento from falas minha where minha.autor=eu)
   order by c.evento,c.em desc,c.id desc
 )
 select jsonb_build_object(
   'config',p.avisos,'agora',statement_timestamp(),'fuso',coalesce(ct.fuso,'America/Sao_Paulo'),
   'avisos',coalesce((select jsonb_agg(jsonb_build_object(
     'id',g.chave,'tipo',g.tipo,'quando',g.em,'quem',g.quem,
     'lida',coalesce(l.ate>=g.em,false),
     'evento',case when e.id is not null then social.resumo_evento(eu,e) end,
     'indicacao',case when r.id is not null then social.indicacao(eu,r) end) order by g.em desc)
    from grupos g left join meus e on e.id=g.evento left join social.indicacoes r on r.id=g.indicacao
    left join social.leituras l on l.dono=eu and l.chave=g.chave
    where coalesce((p.avisos->>g.tipo)::boolean,true)),'[]'),
   'conversas',coalesce((select jsonb_agg(jsonb_build_object('evento',social.resumo_evento(eu,e),
      'autor',social.cartao(eu,c.autor),'meu',c.autor=eu,'quando',c.em,
      'texto',case when c.spoiler then 'Comentário com spoiler' else left(c.texto,120) end) order by c.em desc)
     from recentes c join meus e on e.id=c.evento),'[]'),
   'silencios',coalesce((select jsonb_agg(social.resumo_evento(eu,e)) from social.silencios s
     join social.eventos e on e.id=s.evento where s.dono=eu and social.pode_conversar(eu,e)),'[]')
 ) from social.pessoas p left join public.contas ct on ct.usuario_id=eu where p.dono=eu
$$;

create function social.conversa(eu uuid, alvo social.eventos) returns jsonb
language sql stable set search_path='' as $$
 with falas as materialized (select * from social.respostas(eu,alvo))
 select social.resumo_evento(eu,alvo)||jsonb_build_object(
   'respostas',coalesce((select jsonb_agg(jsonb_build_object(
       'id',c.id,'autor',social.cartao(eu,c.autor),'meu',c.autor=eu,'quando',c.em,'texto',c.texto,
       'spoiler',c.spoiler,'para',p.id,
       'gostei',exists(select from social.aplausos a where a.dono=eu and a.comentario=c.id))
       order by c.em,c.id)
     from falas c left join falas p on p.id=c.resposta_a),'[]'),
   'curtiram',coalesce((select jsonb_agg(social.cartao(eu,u.dono) order by u.ultima desc)
     from (select a.dono,max(a.em) ultima from (
        select m.dono,m.em from social.marcacoes m where m.evento=alvo.id and m.tipo='curtir' and alvo.autor=eu
        union all select l.dono,l.em from social.aplausos l join falas f on f.id=l.comentario where f.autor=eu
     ) a where a.em>=social.desde(eu,a.dono) and (a.dono=alvo.autor or a.em>=social.desde(a.dono,alvo.autor))
         and not social.bloqueado(eu,a.dono) group by a.dono) u),'[]'))
$$;

-- Uma ação nunca aceita o dono pelo cliente. Revalida a conversa, o comentário
-- e o relacionamento tanto na leitura quanto na gravação.
create function social.gerir_avisos(pedido jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  eu uuid := auth.uid();
  op text := pedido->>'tipo';
  chave_opcao text := pedido->>'chave';
  alvo uuid;
  comentario_id uuid;
  mensagem text := btrim(coalesce(pedido->>'texto',''));
  e social.eventos;
begin
  if eu is null or not exists(select from auth.users where id=eu) then
    raise exception 'Sessão necessária' using errcode='42501';
  end if;
  if jsonb_typeof(pedido) is distinct from 'object' or octet_length(pedido::text)>8192 then return 'false'; end if;
  insert into social.pessoas(dono) values(eu) on conflict do nothing;
  if op='central' then return social.central(eu);
  elsif op='ler_avisos' then
    -- O limite é o instante da leitura anterior. Uma resposta nova durante o
    -- toque de marcar todas continua pendente.
    insert into social.leituras(dono,chave,ate)
    select eu,a->>'id',(a->>'quando')::timestamptz from jsonb_array_elements(social.central(eu)->'avisos') a
    where (chave_opcao is null or a->>'id'=chave_opcao)
      and (pedido->>'evento' is null or a#>>'{evento,id}'=pedido->>'evento')
      and (pedido->>'ate' is null or (a->>'quando')::timestamptz<=(pedido->>'ate')::timestamptz)
    on conflict (dono,chave) do update set ate=greatest(social.leituras.ate,excluded.ate);
    return 'true';
  elsif op='preferencia_aviso' then
    if chave_opcao is null or chave_opcao not in ('comentarios','respostas','curtidas','pedidos','aceite','indicacoes')
       or jsonb_typeof(pedido->'ativa') is distinct from 'boolean' then return 'false'; end if;
    update social.pessoas set avisos=avisos||jsonb_build_object(chave_opcao,pedido->'ativa') where dono=eu;
    return 'true';
  end if;
  alvo := (pedido->>'alvo')::uuid;
  select * into e from social.eventos ev where ev.id=alvo and social.pode_conversar(eu,ev);
  if not found then return 'false'; end if;
  if op='conversa' then return social.conversa(eu,e);
  elsif op='silenciar' then
    insert into social.silencios(dono,evento) values(eu,alvo) on conflict do nothing;
  elsif op='reativar' then
    delete from social.silencios where dono=eu and evento=alvo;
  elsif op='responder' then
    comentario_id := (pedido->>'para')::uuid;
    if length(mensagem) not between 1 and 500 or (comentario_id is not null and not exists(
       select from social.respostas(eu,e) c where c.id=comentario_id)) then return 'false'; end if;
    insert into social.comentarios(evento,autor,texto,spoiler,resposta_a)
      values(alvo,eu,mensagem,coalesce((pedido->>'spoiler')::boolean,false),comentario_id);
  elsif op in ('gostar','desgostar') then
    comentario_id := (pedido->>'comentario')::uuid;
    if not exists(select from social.respostas(eu,e) c where c.id=comentario_id and c.autor<>eu) then return 'false'; end if;
    if op='gostar' then
      insert into social.aplausos(dono,comentario) values(eu,comentario_id) on conflict do nothing;
    else
      delete from social.aplausos where dono=eu and comentario=comentario_id;
    end if;
  else return 'false';
  end if;
  return 'true';
exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow then
  return 'false';
end;
$$;

revoke execute on function social.pode_conversar(uuid,social.eventos), social.resumo_evento(uuid,social.eventos),
 social.central(uuid), social.conversa(uuid,social.eventos), social.gerir_avisos(jsonb) from public,anon,authenticated;
grant execute on function social.gerir_avisos(jsonb) to authenticated;
create or replace function public.inicio_social(pedido jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select case when pedido->>'tipo' in ('central','ler_avisos','preferencia_aviso','conversa','silenciar','reativar','responder','gostar','desgostar')
   then social.gerir_avisos(pedido) else social.executar(pedido) end
$$;
revoke all on function public.inicio_social(jsonb) from public,anon;
grant execute on function public.inicio_social(jsonb) to authenticated;


-- O download reaproveita a conta da migration de imagens, sem copiar o texto
-- dos outros participantes, seus identificadores ou os títulos deles.
create function social.minhas_notificacoes(eu uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'preferencias', p.avisos,
    'leituras', coalesce((select jsonb_agg(jsonb_build_object('tipo',split_part(l.chave,'/',1),'ate',l.ate) order by l.ate)
                          from social.leituras l where l.dono=eu),'[]'),
    'silenciadas', coalesce((select jsonb_agg(jsonb_build_object('atividade_de',e.criado) order by e.criado)
                          from social.silencios s join social.eventos e on e.id=s.evento where s.dono=eu),'[]'),
    'curtidas', coalesce((select jsonb_agg(jsonb_build_object('em',a.em,'comentario_de',c.em) order by a.em)
                          from social.aplausos a join social.comentarios c on c.id=a.comentario where a.dono=eu),'[]'),
    'comentarios', coalesce((select jsonb_agg(jsonb_build_object('em',c.em,'texto',c.texto,'spoiler',c.spoiler,
                               'resposta',c.resposta_a is not null) order by c.em)
                          from social.comentarios c where c.autor=eu),'[]')
  ) from social.pessoas p where p.dono=eu
$$;
revoke execute on function social.minhas_notificacoes(uuid) from public, anon, authenticated;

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
                  join public.itens_do_backlog item on item.id = favorito.item_id)
  )
$$;
