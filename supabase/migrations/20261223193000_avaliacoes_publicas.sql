-- Só há publicações novas. Nenhuma consulta toca diário, histórico ou nota pessoal.
create schema resenhas;
revoke all on schema resenhas from public, anon, authenticated;

create table resenhas.autores (
  dono uuid primary key references auth.users on delete cascade,
  chave uuid unique not null default gen_random_uuid()
);

create table resenhas.textos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references resenhas.autores on delete cascade,
  obra text not null check (length(obra)<=160 and obra ~ '^(tmdb-(filme|serie)-[0-9]+|igdb-[0-9]+|ol-OL[0-9]+W|gb-[a-zA-Z0-9_-]+)$'),
  titulo text not null check (length(titulo) between 1 and 300),
  capa text check (length(capa)<=600 and capa ~ '^https://(image[.]tmdb[.]org/t/p/|images[.]igdb[.]com/igdb/|covers[.]openlibrary[.]org/b/|books[.]google[.]com/books/content[?])'),
  raiz uuid references resenhas.textos on delete cascade,
  texto text not null default '',
  nota smallint check (nota between 1 and 10),
  spoiler boolean not null default false,
  criado timestamptz not null default now(),
  check ((raiz is null or nota is null) and (nota is not null or texto ~ '[^[:space:]]')),
  check (length(texto) <= case when raiz is null then 2500 else 1200 end)
);
create unique index uma_por_obra on resenhas.textos (autor,obra) where raiz is null;
create index recentes_da_obra on resenhas.textos (obra,criado desc) where raiz is null;
create index conversa on resenhas.textos (raiz,criado desc);
create index do_autor on resenhas.textos (autor,criado desc);

create table resenhas.curtidas (
  alvo uuid references resenhas.textos on delete cascade,
  dono uuid references auth.users on delete cascade,
  primary key(alvo,dono)
);
create table resenhas.denuncias (
  alvo uuid references resenhas.textos on delete cascade,
  dono uuid references auth.users on delete cascade,
  motivo text not null check (motivo in ('Spoiler sem aviso','Assédio ou discurso de ódio','Spam','Outro motivo')),
  criado timestamptz not null default now(),
  primary key(alvo,dono)
);

alter table resenhas.autores enable row level security;
alter table resenhas.textos enable row level security;
alter table resenhas.curtidas enable row level security;
alter table resenhas.denuncias enable row level security;
revoke all on all tables in schema resenhas from public, anon, authenticated;

-- Todos os caminhos (inclusive o link direto) passam pela mesma verificação.
create function resenhas.visivel(eu uuid, t resenhas.textos) returns boolean
language sql stable set search_path='' as $$
 select eu is null or eu=t.autor or (
   not social.bloqueado(eu,t.autor) and not exists (
     select from resenhas.denuncias d where d.alvo=t.id and d.dono=eu
   )
 )
$$;

create function resenhas.pessoa(eu uuid, alvo uuid) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object(
   'id',a.chave,'nome',coalesce(c.nome,c.usuario,'Pessoa do Quest Log'),'usuario',c.usuario,
   'meu',eu is not distinct from alvo,'amigo',social.desde(eu,alvo) is not null,
   'avatar',case when c.avatar <> 'imagem' then c.avatar end,
   'fundo',case when c.fundo in ('fita','telhados') then c.fundo else 'fita' end,
   'moldura',coalesce(c.moldura,'simples'),'biografia',c.biografia,
   'xp',coalesce((select sum(xp) from public.eventos_de_xp where usuario_id=alvo),0)
 )
 from resenhas.autores a left join public.contas c on c.usuario_id=a.dono
 where a.dono=alvo
$$;

create function resenhas.linha(eu uuid,t resenhas.textos) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('id',t.id,'autor',resenhas.pessoa(eu,t.autor),'texto',t.texto,
   'obra',t.obra,'titulo',t.titulo,'capa',t.capa,'nota',t.nota,'criado',t.criado,'spoiler',t.spoiler,
   'curtidas',(select count(*) from resenhas.curtidas where alvo=t.id),
   'curti',exists(select from resenhas.curtidas where alvo=t.id and dono=eu),
   'comentarios',(select count(*) from resenhas.textos r where r.raiz=t.id and resenhas.visivel(eu,r)))
$$;

create function resenhas.ler(pedido jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
 eu uuid:=auth.uid();
 filtro text:=coalesce(pedido->>'filtro','Todas');
 obra_id text:=pedido->>'obra';
 pagina integer:=greatest(0,(pedido->>'pagina')::integer);
 tamanho integer:=case when pedido ? 'perfil' or pedido ? 'conversa' then 20 else 4 end;
 chave uuid;
 conta uuid;
 raiz resenhas.textos;
 dados jsonb;
 lista jsonb;
begin
 if pedido->>'exportar'='true' then
   if eu is null then return null; end if;
   return jsonb_build_object(
     'publicações',(select jsonb_agg(to_jsonb(t)-'autor') from resenhas.textos t where t.autor=eu),
     'curtidas',(select jsonb_agg(alvo) from resenhas.curtidas where dono=eu),
     'denúncias',(select jsonb_agg(to_jsonb(d)-'dono') from resenhas.denuncias d where dono=eu));
 end if;
 if pedido ? 'perfil' then
   select dono into conta from resenhas.autores a where a.chave=(pedido->>'perfil')::uuid;
   if conta is null or not exists(select from resenhas.textos t
       where t.autor=conta and resenhas.visivel(eu,t) and (t.raiz is null or exists(
         select from resenhas.textos pai where pai.id=t.raiz and resenhas.visivel(eu,pai)))) then return null; end if;
   dados:=jsonb_build_object('perfil',resenhas.pessoa(eu,conta));
 elsif pedido ? 'conversa' then
   select * into raiz from resenhas.textos t where t.id=(pedido->>'conversa')::uuid
     and t.raiz is null and t.obra=obra_id and resenhas.visivel(eu,t);
   if not found then return null; end if;
   chave:=raiz.id;
   dados:=jsonb_build_object('conversa',resenhas.linha(eu,raiz));
 else
   select jsonb_build_object('total',count(*),'media',avg(t.nota)/2,
     'notas',count(t.nota),'histograma',jsonb_build_array(
       count(*) filter(where t.nota>=9),count(*) filter(where t.nota between 7 and 8),
       count(*) filter(where t.nota between 5 and 6),count(*) filter(where t.nota between 3 and 4),
       count(*) filter(where t.nota<=2)),
     'minha',(select resenhas.linha(eu,m) from resenhas.textos m where m.autor=eu and m.obra=obra_id and m.raiz is null))
   into dados from resenhas.textos t where t.obra=obra_id and t.raiz is null and resenhas.visivel(eu,t);
 end if;

 select coalesce(jsonb_agg(resenhas.linha(eu,l.t) order by l.ordem),'[]'::jsonb) into lista
 from (
   select t, row_number() over ordenacao as ordem
   from resenhas.textos t
   where (case when chave is not null then t.raiz=chave
     when conta is not null then t.autor=conta and t.raiz is null
     else t.obra=obra_id and t.raiz is null and (filtro<>'Amigos' or social.desde(eu,t.autor) is not null) end)
     and resenhas.visivel(eu,t)
   window ordenacao as (order by
     case when filtro='Todas' and chave is null and conta is null then
       case when t.autor=eu then 0 when social.desde(eu,t.autor) is not null then 1 else 2 end end,
     case when chave is null and conta is null and (filtro='Populares' or
       (filtro='Todas' and social.desde(eu,t.autor) is null)) then
       (select count(*) from resenhas.curtidas where alvo=t.id) end desc,
     t.criado desc,t.id)
   order by ordem limit tamanho+1 offset pagina::bigint*tamanho
 ) l;
 return dados || jsonb_build_object('mais',jsonb_array_length(lista)>tamanho,'itens',lista-tamanho);
end $$;

create function resenhas.agir(pedido jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 eu uuid:=auth.uid();
 tipo text:=pedido->>'tipo';
 alvo_id uuid:=(pedido->>'alvo')::uuid;
 alvo resenhas.textos;
 corpo text:=trim(coalesce(pedido->>'texto',''));
 marca boolean:=coalesce((pedido->>'spoiler')::boolean,false) and corpo<>'';
 estrelas smallint:=(pedido->>'nota')::smallint;
begin
 if eu is null or not exists(select from auth.users where id=eu) then return null; end if;
 if alvo_id is not null then
   select * into alvo from resenhas.textos where id=alvo_id for update;
   if not found then return null; end if;
 end if;
 if tipo='excluir' and alvo.autor=eu then
   delete from resenhas.textos where id=alvo_id;
   return alvo_id;
 end if;
 if alvo_id is not null and (not resenhas.visivel(eu,alvo) or (alvo.raiz is not null and not exists(
   select from resenhas.textos pai where pai.id=alvo.raiz and resenhas.visivel(eu,pai)))) then return null; end if;
 if tipo='publicar' then
   if alvo_id is null then
     insert into resenhas.autores(dono) values(eu) on conflict do nothing;
     insert into resenhas.textos(autor,obra,titulo,capa,texto,nota,spoiler)
       values(eu,pedido->>'obra',pedido->>'titulo',pedido->>'capa',corpo,estrelas,marca) returning id into alvo_id;
   elsif alvo.autor=eu and alvo.raiz is null and alvo.obra=pedido->>'obra' then
     update resenhas.textos set texto=corpo,nota=estrelas,spoiler=marca where id=alvo_id;
   else return null; end if;
 elsif alvo_id is null then return null;
 elsif tipo='comentar' and alvo.raiz is null then
   insert into resenhas.autores(dono) values(eu) on conflict do nothing;
   insert into resenhas.textos(autor,obra,titulo,raiz,texto,spoiler)
     values(eu,alvo.obra,alvo.titulo,alvo.id,corpo,marca) returning id into alvo_id;
 elsif tipo='editar' and alvo.raiz is not null and alvo.autor=eu then
   update resenhas.textos set texto=corpo,spoiler=marca where id=alvo_id;
 elsif tipo='curtir' then
   if (pedido->>'valor')::boolean then
     insert into resenhas.curtidas values(alvo_id,eu) on conflict do nothing;
   else delete from resenhas.curtidas where dono=eu and alvo=alvo_id; end if;
 elsif tipo='denunciar' and alvo.autor<>eu then
   insert into resenhas.denuncias(alvo,dono,motivo) values(alvo_id,eu,pedido->>'motivo') on conflict do nothing;
 else return null; end if;
 return alvo_id;
exception when integrity_constraint_violation or data_exception then return null;
end $$;

-- Somente as duas entradas abaixo recebem EXECUTE. Nenhuma aceita identidade do cliente.
revoke execute on all functions in schema resenhas from public,anon,authenticated;
grant usage on schema resenhas to anon,authenticated;
grant execute on function resenhas.ler(jsonb) to anon,authenticated;
grant execute on function resenhas.agir(jsonb) to authenticated;
create function public.avaliacoes_ler(pedido jsonb) returns jsonb
language sql stable security invoker set search_path='' as $$select resenhas.ler(pedido)$$;
create function public.avaliacoes_agir(pedido jsonb) returns uuid
language sql security invoker set search_path='' as $$select resenhas.agir(pedido)$$;
revoke all on function public.avaliacoes_ler(jsonb),public.avaliacoes_agir(jsonb) from public,anon,authenticated;
grant execute on function public.avaliacoes_ler(jsonb) to anon,authenticated;
grant execute on function public.avaliacoes_agir(jsonb) to authenticated;
