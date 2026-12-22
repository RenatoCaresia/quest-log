-- O grupo usa identificadores sociais. Nenhuma tabela é exposta na API.
create table social.grupos (
  id uuid primary key default gen_random_uuid(),
  criador uuid not null references social.pessoas on delete cascade,
  nome text not null check(char_length(nome) between 1 and 60),
  midia text not null check(midia in ('filme','serie','livro','jogo','todas')),
  obra jsonb,
  meta int not null check(meta between 1 and 99),
  dias int not null check(dias between 1 and 90),
  criado timestamptz not null default clock_timestamp(),
  inicio timestamptz, prazo timestamptz, fim timestamptz, encerrado boolean not null default false
);
create index grupos_por_criador on social.grupos(criador);
create table social.equipe (
  grupo uuid references social.grupos on delete cascade,
  dono uuid references social.pessoas on delete cascade,
  aceito boolean not null default false,
  publicar boolean not null default false,
  mudo boolean not null default false,
  premio int not null default 0,
  primary key(grupo,dono)
);
create index equipe_por_pessoa on social.equipe(dono);
create table social.contribuicoes (
  grupo uuid, dono uuid, obra text, valor int not null check(valor>0),
  primary key(grupo,dono,obra),
  foreign key(grupo,dono) references social.equipe on delete cascade
);
create table social.recados (
  id uuid primary key default gen_random_uuid(), grupo uuid, dono uuid,
  texto text not null check(char_length(texto) between 1 and 500),
  spoiler boolean not null, em timestamptz not null default clock_timestamp(),
  foreign key(grupo,dono) references social.equipe on delete cascade
);
create index recados_do_grupo on social.recados(grupo,em desc);
create table social.alertas_grupo (
  grupo uuid, dono uuid, ator uuid not null references social.pessoas on delete cascade,
  assunto text not null, em timestamptz not null default clock_timestamp(),
  primary key(grupo,dono,assunto),
  foreign key(grupo,dono) references social.equipe on delete cascade
);
create index avisos_da_equipe on social.alertas_grupo(dono,em desc);
alter table social.grupos enable row level security;
alter table social.equipe enable row level security;
alter table social.contribuicoes enable row level security;
alter table social.recados enable row level security;
alter table social.alertas_grupo enable row level security;
revoke all on social.grupos,social.equipe,social.contribuicoes,social.recados,social.alertas_grupo from public,anon,authenticated;
alter table social.eventos add column grupo_id uuid references social.grupos on delete cascade;
create unique index uma_festa on social.eventos(grupo_id) where grupo_id is not null;
alter table public.eventos_de_xp drop constraint eventos_de_xp_motivo,
  add constraint eventos_de_xp_motivo check(motivo in ('conclusao','nota','conquista','quest','meta','descoberta','grupo'));

-- O catálogo continua restrito ao esquema privado. Modalidade nula aceita qualquer grupo.
alter table segredos.conquistas
  add column modalidade_grupo text check (modalidade_grupo in ('cooperativa','mesma_obra')),
  add column equipe_inteira boolean not null default false,
  drop constraint conquistas_regra,
  drop constraint conquistas_regra_completa,
  add constraint conquistas_regra check (regra in ('combinacao','data','grupo')),
  add constraint conquistas_regra_completa check (
    (regra='grupo' or (modalidade_grupo is null and not equipe_inteira)) and
    case regra
      when 'combinacao' then partes>=1 and midia is null and dia is null and mes is null
      when 'data' then dia is not null and mes is not null and make_date(2000,mes,dia) is not null
        and ((midia is null and partes=1) or (midia is not null and partes=0))
      when 'grupo' then partes=0 and midia is null and dia is null and mes is null
      else false
    end
  );

create function segredos.premiar_equipe(alvo uuid) returns void language sql set search_path='' as $$
  with novas as (
    insert into public.descobertas(usuario_id,conquista_id,nome,frase,raridade,xp,obras,descoberta_em)
    select m.dono,c.id,c.nome,c.frase,c.raridade,c.xp,'[]'::jsonb,g.fim
      from social.grupos g join social.equipe m on m.grupo=g.id
      join segredos.conquistas c on c.ativa and c.regra='grupo'
     where g.id=alvo and g.fim is not null and m.aceito and m.premio>0
       and (c.modalidade_grupo is null or c.modalidade_grupo=case when g.obra is null then 'cooperativa' else 'mesma_obra' end)
       and (not c.equipe_inteira or not exists(
         select from social.equipe outra where outra.grupo=g.id and outra.aceito and outra.premio=0
       ))
     order by m.dono,c.ordem
    on conflict(usuario_id,conquista_id) do nothing
    returning id,usuario_id,xp,conquista_id
  )
  insert into public.eventos_de_xp(usuario_id,id_na_fonte,motivo,xp)
    select d.usuario_id,d.id::text,'descoberta',d.xp from novas d
    join segredos.conquistas c on c.id=d.conquista_id
    order by d.usuario_id,d.xp desc,c.ordem
$$;
revoke all on function segredos.premiar_equipe(uuid) from public,anon,authenticated;

create function social.vagas_usadas(pessoa uuid) returns int language sql stable set search_path='' as $$
  select count(*)::int from social.equipe m join social.grupos g on g.id=m.grupo
  where m.dono=pessoa and m.aceito and not g.encerrado and g.fim is null
    and (g.inicio is null or g.prazo>statement_timestamp())
$$;

create function social.acessa_grupo(pessoa uuid, alvo uuid) returns boolean language sql stable set search_path='' as $$
  select exists(select from social.equipe m where m.grupo=alvo and m.dono=pessoa)
    and not exists(select from social.equipe m where m.grupo=alvo and social.bloqueado(pessoa,m.dono))
$$;

create function social.notificar_grupo(alvo uuid, autor uuid, assunto_novo text) returns void
language sql set search_path='' as $$
  insert into social.alertas_grupo(grupo,dono,ator,assunto)
    select alvo,m.dono,autor,assunto_novo from social.equipe m
    where m.grupo=alvo and not m.mudo and (m.dono<>autor or assunto_novo='conclusao')
      and case when assunto_novo='convite' then not m.aceito else m.aceito end
    on conflict(grupo,dono,assunto) do update set em=clock_timestamp(),ator=excluded.ator
$$;

-- Só publica o título da quest. Nunca inclui o nome de outro participante ou o texto da conversa.
create function social.festa(alvo uuid) returns void language plpgsql set search_path='' as $$
declare g social.grupos;
begin
  select * into g from social.grupos where id=alvo;
  if g.fim is null or g.encerrado or not exists(select from social.equipe where grupo=alvo)
    or exists(select from social.equipe m join social.pessoas p on p.dono=m.dono where m.grupo=alvo and
      (not m.publicar or not (p.preferencias->>'amigos')::boolean or not (p.preferencias->>'quests')::boolean))
  then delete from social.eventos where grupo_id=alvo;
  else
    insert into social.eventos(autor,grupo,acao,grupo_id) values(g.criador,'Quests','completou uma quest em conjunto',alvo)
      on conflict do nothing;
  end if;
end;
$$;

-- Quem chama já detém o bloqueio da linha do grupo. Só a diferença do prêmio entra no extrato.
create function social.recontar(alvo uuid) returns void language plpgsql set search_path='' as $$
declare
  g social.grupos;
  total int;
  ganhou boolean;
  saldo record;
begin
  select * into g from social.grupos where id=alvo;
  if not found or g.inicio is null or g.encerrado then return; end if;
  select count(*) into total from social.equipe where grupo=alvo and aceito;
  ganhou:=total>=2 and (select count(*) from social.contribuicoes where grupo=alvo)
    >= case when g.obra is null then g.meta else total end;
  update social.grupos set fim=case when ganhou then coalesce(fim,clock_timestamp()) end,encerrado=total<2 where id=alvo;
  for saldo in select m.dono,m.premio,case when ganhou then coalesce(sum(c.valor),0)::int/2 else 0 end valor
    from social.equipe m left join social.contribuicoes c using(grupo,dono)
    where m.grupo=alvo and m.aceito group by m.dono,m.premio order by m.dono
  loop
    if saldo.valor<>saldo.premio then
      update social.equipe set premio=saldo.valor where grupo=alvo and dono=saldo.dono;
      insert into public.eventos_de_xp(usuario_id,id_na_fonte,motivo,xp)
        values(saldo.dono,alvo::text,'grupo',saldo.valor-saldo.premio);
    end if;
  end loop;
  if ganhou and g.fim is null then
    perform segredos.premiar_equipe(alvo);
    perform social.notificar_grupo(alvo,g.criador,'conclusao');
  elsif not ganhou then
    delete from social.alertas_grupo where grupo=alvo and assunto='conclusao';
  end if;
  perform social.festa(alvo);
end;
$$;

-- Uma primeira conclusão privada não se torna pública ao desmarcar e marcar de novo.
create table social.primeiras_publicas (
  dono uuid references social.pessoas on delete cascade, obra text, em timestamptz not null, primary key(dono,obra)
);
alter table social.primeiras_publicas enable row level security;
revoke all on social.primeiras_publicas from public,anon,authenticated;
create function social.contar_em_grupo() returns trigger language plpgsql security definer set search_path='' as $$
declare
  u uuid:=new.usuario_id;
  item text:=new.id_na_fonte;
  categoria text;
  primeira timestamptz;
  g social.grupos;
begin
  -- Sem uma quest elegível não guardamos nenhuma referência adicional à obra.
  if not exists(select from social.equipe m join social.grupos s on s.id=m.grupo
      where m.dono=u and m.aceito and s.inicio is not null and not s.encerrado
        and (new.xp<0 or (s.fim is null and s.prazo>statement_timestamp()))) then return new; end if;
  if new.xp>0 then
    if not exists(select from social.pessoas p where p.dono=u and (p.preferencias->>'amigos')::boolean
      and (p.preferencias->>'obras')::boolean) then return new; end if;
    select midia into categoria from public.itens_do_backlog where usuario_id=u and id_na_fonte=item;
    if categoria is null or not exists(
      select from social.equipe m join social.grupos s on s.id=m.grupo
      where m.dono=u and m.aceito and s.inicio is not null and not s.encerrado and s.fim is null
        and s.prazo>statement_timestamp() and (s.midia='todas' or s.midia=categoria)
        and (s.obra is null or s.obra->>'id'=item)
    ) then return new; end if;
    if not exists(select from public.eventos_de_xp e where e.usuario_id=u and e.id_na_fonte=item
       and e.motivo='conclusao' and e.xp>0 and e.id<>new.id) then
      insert into social.primeiras_publicas values(u,item,clock_timestamp()) on conflict do nothing;
    end if;
    select em into primeira from social.primeiras_publicas where dono=u and obra=item;
    if primeira is null then return new; end if;
  end if;
  for g in select s.* from social.grupos s join social.equipe m on m.grupo=s.id
      where m.dono=u and m.aceito and s.inicio is not null and not s.encerrado
        and (new.xp<0 or (s.fim is null and s.inicio<=primeira and primeira<s.prazo and statement_timestamp()<s.prazo
          and (s.midia='todas' or s.midia=categoria) and (s.obra is null or s.obra->>'id'=item)))
      order by s.id for update of s
  loop
    if new.xp<0 then
      delete from social.contribuicoes where grupo=g.id and dono=u and obra=item;
    else
      insert into social.contribuicoes values(g.id,u,item,new.xp) on conflict do nothing;
    end if;
    if found then perform social.recontar(g.id); end if;
  end loop;
  return new;
end;
$$;
create trigger contribuir after insert on public.eventos_de_xp for each row
  when (new.motivo='conclusao') execute function social.contar_em_grupo();

create function social.painel_grupos(eu uuid) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'eu',p.chave,'usuario',c.usuario,'agora',statement_timestamp(),'fuso',coalesce(c.fuso,'America/Sao_Paulo'),
    'privado',not ((p.preferencias->>'amigos')::boolean and (p.preferencias->>'obras')::boolean),
    'amigos',coalesce((select jsonb_agg(social.resumo_publico(amigo)) from social.amigos_com_usuario(eu)),'[]'),
    'quests',coalesce((select jsonb_agg(jsonb_build_object(
      'id',g.id,'nome',g.nome,'criador',g.criador=eu,'convite',not meu.aceito,'midia',g.midia,
      'obra',g.obra,'dias',g.dias,'inicio',g.inicio,'prazo',g.prazo,'fim',g.fim,
      'estado',case when g.encerrado then 'encerrada' when g.fim is not null then 'concluida'
        when g.inicio is null then 'espera' when g.prazo<=statement_timestamp() then 'vencida' else 'ativa' end,
      'meta',case when g.obra is null then g.meta else (select count(*) from social.equipe where grupo=g.id and aceito) end,
      'feitos',(select count(*) from social.contribuicoes where grupo=g.id),
      'xp',meu.premio,'mudo',meu.mudo,'publicar',meu.publicar,
      'publicada',exists(select from social.eventos where grupo_id=g.id),
      'equipe',(select jsonb_agg(social.resumo_publico(m.dono)||jsonb_build_object(
        'criador',m.dono=g.criador,'aceito',m.aceito,
        'feitos',(select count(*) from social.contribuicoes x where x.grupo=g.id and x.dono=m.dono),
        'andamento',g.inicio is not null and g.obra is not null and exists(
          select from public.itens_do_backlog i join social.pessoas a on a.dono=i.usuario_id
          where i.usuario_id=m.dono and i.id_na_fonte=g.obra->>'id' and i.status='em_andamento'
            and (a.preferencias->>'amigos')::boolean and (a.preferencias->>'obras')::boolean))
        order by (m.dono=g.criador) desc,m.dono)
        from social.equipe m where m.grupo=g.id and (meu.aceito or m.dono in (g.criador,eu))),
      'mensagens',case when meu.aceito then coalesce((select jsonb_agg(jsonb_build_object(
        'id',r.id,'autor',a.chave,'texto',r.texto,'spoiler',r.spoiler,'em',r.em) order by r.em)
        from (select * from social.recados where grupo=g.id order by em desc limit 100) r
        join social.pessoas a on a.dono=r.dono),'[]') else '[]'::jsonb end
    ) order by g.criado desc) from social.grupos g join social.equipe meu on meu.grupo=g.id
      where meu.dono=eu and social.acessa_grupo(eu,g.id)),'[]')
  ) from social.pessoas p left join public.contas c on c.usuario_id=p.dono where p.dono=eu
$$;

create function social.gerir_grupo(pedido jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  eu constant uuid:=auth.uid();
  op constant text:=pedido->>'acao';
  convidados uuid[];
  titulo text:=btrim(pedido->>'nome');
  categoria text:=pedido->>'midia';
  item jsonb;
  alvo uuid;
  g social.grupos;
  meu social.equipe;
  zona text;
  inicio_real timestamptz;
begin
  if eu is null or jsonb_typeof(pedido) is distinct from 'object' or octet_length(pedido::text)>8192 then return 'false'; end if;
  insert into social.pessoas(dono) values(eu) on conflict do nothing;
  if op is null then return social.painel_grupos(eu); end if;
  if not exists(select from public.contas where usuario_id=eu and usuario is not null) then return 'false'; end if;
  if op in ('aceitar','criar') then
    perform 1 from social.pessoas where dono=eu for update;
    if social.vagas_usadas(eu)>=3 then return 'false'; end if;
  end if;
  if op='criar' then
    if jsonb_typeof(pedido->'amigos') is distinct from 'array' or jsonb_array_length(pedido->'amigos') not between 1 and 5
       or coalesce(length(titulo),0) not between 1 and 60 or coalesce((pedido->>'dias')::int,0) not between 1 and 90
       or coalesce((pedido->>'meta')::int,0) not between 1 and 99 or coalesce(categoria,'') not in ('filme','serie','jogo','livro','todas')
       then return 'false'; end if;
    convidados:=array(select distinct p.dono from social.pessoas p join social.amigos_com_usuario(eu) a on a.amigo=p.dono
      where p.chave::text in (select jsonb_array_elements_text(pedido->'amigos')));
    if cardinality(convidados)<>jsonb_array_length(pedido->'amigos') or exists(
      select from unnest(convidados) a cross join unnest(convidados) b where social.bloqueado(a,b)) then return 'false'; end if;
    if pedido->>'obra' is not null then
      select social.obra(i,eu)-'status'-'nota' into item from public.itens_do_backlog i where usuario_id=eu
        and id_na_fonte=pedido->>'obra' and midia=categoria;
      if item is null or exists(select from public.eventos_de_xp where usuario_id=eu and id_na_fonte=item->>'id'
        and motivo='conclusao' and xp>0) then return 'false'; end if;
    end if;
    insert into social.grupos(criador,nome,midia,obra,meta,dias)
      values(eu,titulo,categoria,item,(pedido->>'meta')::int,(pedido->>'dias')::int) returning id into alvo;
    insert into social.equipe(grupo,dono,aceito) values(alvo,eu,true);
    insert into social.equipe(grupo,dono) select alvo,unnest(convidados);
    perform social.notificar_grupo(alvo,eu,'convite');
  else
    alvo:=(pedido->>'id')::uuid;
    select * into g from social.grupos where id=alvo for update;
    if not found or not social.acessa_grupo(eu,alvo) then return 'false'; end if;
    select * into meu from social.equipe where grupo=alvo and dono=eu;
    if not meu.aceito then
      if g.inicio is not null or g.encerrado then return 'false'; end if;
      if op='recusar' then
        delete from social.equipe where grupo=alvo and dono=eu;
      elsif op='aceitar' then
        if social.desde(eu,g.criador) is null or exists(select from public.eventos_de_xp where usuario_id=eu
           and id_na_fonte=g.obra->>'id' and motivo='conclusao' and xp>0) then return 'false'; end if;
        update social.equipe set aceito=true where grupo=alvo and dono=eu;
        delete from social.alertas_grupo where grupo=alvo and dono=eu;
        perform social.notificar_grupo(alvo,eu,'aceite');
      else return 'false'; end if;
    elsif op='iniciar' and g.criador=eu and g.inicio is null and not g.encerrado then
      if not exists(select from social.equipe where grupo=alvo and dono<>eu and aceito)
        or exists(select from social.equipe m where m.grupo=alvo and m.aceito and m.dono<>eu and social.desde(eu,m.dono) is null)
        or exists(select from social.equipe m join public.eventos_de_xp e on e.usuario_id=m.dono where m.grupo=alvo
          and m.aceito and e.id_na_fonte=g.obra->>'id' and e.motivo='conclusao' and e.xp>0) then return 'false'; end if;
      delete from social.equipe where grupo=alvo and not aceito;
      select coalesce(fuso,'America/Sao_Paulo') into zona from public.contas where usuario_id=eu;
      inicio_real:=clock_timestamp();
      update social.grupos set inicio=inicio_real,prazo=((inicio_real at time zone zona)::date+g.dias)::timestamp at time zone zona where id=alvo;
      perform social.notificar_grupo(alvo,eu,'inicio');
    elsif op='sair' and g.fim is null and not g.encerrado and (g.inicio is null or g.prazo>clock_timestamp()) then
      if g.criador=eu and g.inicio is null then delete from social.grupos where id=alvo;
      else
        delete from social.equipe where grupo=alvo and dono=eu;
        if eu=g.criador then
          update social.grupos set criador=(select dono from social.equipe where grupo=alvo order by dono limit 1) where id=alvo;
        end if;
        perform social.recontar(alvo);
      end if;
    elsif op='falar' and not g.encerrado and char_length(btrim(pedido->>'texto')) between 1 and 500 then
      insert into social.recados(grupo,dono,texto,spoiler) values(alvo,eu,btrim(pedido->>'texto'),coalesce((pedido->>'spoiler')::boolean,false));
      perform social.notificar_grupo(alvo,eu,'conversa');
    elsif op='silenciar' and jsonb_typeof(pedido->'valor')='boolean' then
      update social.equipe set mudo=(pedido->>'valor')::boolean where grupo=alvo and dono=eu;
    elsif op='publicar' and g.fim is not null and jsonb_typeof(pedido->'valor')='boolean' then
      update social.equipe set publicar=(pedido->>'valor')::boolean where grupo=alvo and dono=eu;
      perform social.festa(alvo);
    else return 'false'; end if;
  end if;
  return jsonb_build_object('id',alvo);
exception when invalid_text_representation or numeric_value_out_of_range or check_violation then return 'false';
end;
$$;

create function public.quests_em_conjunto(pedido jsonb) returns jsonb language sql security invoker set search_path='' as $$
  select social.gerir_grupo(pedido)
$$;
revoke all on function social.vagas_usadas(uuid),social.acessa_grupo(uuid,uuid),social.notificar_grupo(uuid,uuid,text),
  social.festa(uuid),social.recontar(uuid),social.contar_em_grupo(),social.painel_grupos(uuid),social.gerir_grupo(jsonb),
  public.quests_em_conjunto(jsonb) from public,anon,authenticated;
grant execute on function social.gerir_grupo(jsonb), public.quests_em_conjunto(jsonb) to authenticated;

-- Ignorar toda a relação bloqueada, inclusive o histórico e o texto dos avisos.
-- Se o bloqueio desfizer a participação em uma quest ativa, remover a parte de quem bloqueou.
create function social.grupo_bloqueado() returns trigger language plpgsql security definer set search_path='' as $$
declare g social.grupos; remover uuid;
begin
  for g in select s.* from social.grupos s join social.equipe a on a.grupo=s.id join social.equipe b on b.grupo=s.id
    where a.dono=new.de and b.dono=new.para order by s.id for update of s
  loop
    delete from social.eventos where grupo_id=g.id;
    update social.equipe set publicar=false where grupo=g.id;
    if g.fim is null and not g.encerrado and (g.inicio is null or g.prazo>clock_timestamp()) then
      remover:=case when g.criador=new.de then new.para else new.de end;
      delete from social.equipe where grupo=g.id and dono=remover;
      perform social.recontar(g.id);
    end if;
  end loop;
  return new;
end;
$$;
create trigger grupo_bloqueado after insert on social.bloqueios for each row execute function social.grupo_bloqueado();
revoke all on function social.grupo_bloqueado() from public,anon,authenticated;

alter function social.central(uuid) rename to central_sem_grupos;
create function social.central(eu uuid) returns jsonb language sql stable set search_path='' as $$
 with base as (select social.central_sem_grupos(eu) dados), extras as (
   select 'grupos/'||a.grupo||'/'||a.assunto chave,a.*,g.nome from social.alertas_grupo a
    join social.grupos g on g.id=a.grupo join social.equipe m on m.grupo=a.grupo and m.dono=a.dono
    join social.pessoas p on p.dono=a.dono
    where a.dono=eu and not m.mudo and coalesce((p.avisos->>'grupos')::boolean,true)
      and social.acessa_grupo(eu,a.grupo) and not social.bloqueado(eu,a.ator)
      and exists(select from social.equipe e where e.grupo=a.grupo and e.dono=a.ator)
 )
 select jsonb_set(dados,'{avisos}',coalesce((select jsonb_agg(x order by x->>'quando' desc) from (
   select value x from jsonb_array_elements(dados->'avisos')
   union all
   select jsonb_build_object('id',a.chave,'tipo','grupos','grupo',a.grupo,'assunto',a.assunto,'nome',a.nome,
     'quando',a.em,'lida',coalesce(l.ate>=a.em,false),'quem',jsonb_build_array(social.cartao(eu,a.ator)),
     'evento',null,'indicacao',null)
   from extras a left join social.leituras l on l.dono=eu and l.chave=a.chave
 ) todos),'[]')) from base
$$;
revoke all on function social.central(uuid) from public,anon,authenticated;

create or replace function social.gerir_avisos(pedido jsonb) returns jsonb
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
    if chave_opcao is null or chave_opcao not in ('comentarios','respostas','curtidas','pedidos','aceite','indicacoes','grupos')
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
create or replace function social.publicacao(eu uuid, e social.eventos, limite int)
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
    'titulo',case when e.grupo_id is not null then (select nome from social.grupos where id=e.grupo_id)
                  when d.id is not null and exists(select from public.descobertas x where x.usuario_id=eu and x.conquista_id=d.conquista_id)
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
create or replace function social.resumo_evento(eu uuid, e social.eventos)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',e.id,'acao',e.acao,'minha',e.autor=eu,'autor',social.cartao(eu,e.autor),
   'obra',social.obra(i,eu),
   'titulo',coalesce(i.titulo,case when e.nivel is not null then 'Nível '||e.nivel
      when e.grupo_id is not null then (select nome from social.grupos where id=e.grupo_id)
      when e.quest is not null then 'Quest concluída'
      when exists(select from public.descobertas x where x.usuario_id=eu and x.conquista_id=d.conquista_id) then d.nome
      else 'Conquista secreta' end))
 from (values(1)) base(n)
 left join public.itens_do_backlog i on i.id=e.item and i.usuario_id=e.autor
 left join public.descobertas d on d.id=e.descoberta and d.usuario_id=e.autor
$$;
create or replace function social.minhas_notificacoes(eu uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'preferencias', p.avisos,
    'grupos',coalesce((select jsonb_agg(jsonb_build_object('nome',g.nome,'aceito',m.aceito,'publicar',m.publicar,
      'silenciada',m.mudo,'bonus',m.premio,'mensagens',coalesce((select jsonb_agg(jsonb_build_object(
        'texto',r.texto,'em',r.em,'spoiler',r.spoiler)) from social.recados r where r.grupo=g.id and r.dono=eu),'[]')))
      from social.equipe m join social.grupos g on g.id=m.grupo where m.dono=eu),'[]'),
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
