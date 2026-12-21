-- QL-04. Segue o RLS e a exclusão do item. meus_dados já exporta os campos do título.
-- Apenas a ficha consulta estes dados. As listas, o perfil e os Stories não os recebem.
alter table public.itens_do_backlog add column diario jsonb;

alter table public.itens_do_backlog add column atividade_da_ficha jsonb;
grant update (diario) on public.itens_do_backlog to authenticated;

-- Mantém os auxiliares fora da API e separados do catálogo de conquistas.
create schema diario_privado;
revoke all on schema diario_privado from public, anon, authenticated;

-- A versão é conferida já com a linha bloqueada, inclusive em gravações pela API.
create function diario_privado.validar_diario() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  d jsonb := new.diario;
  r jsonb;
  hoje date;
begin
  if (d->'versao') is distinct from to_jsonb(coalesce((old.diario->>'versao')::bigint, 0) + 1) then
    raise exception 'diario-desatualizado';
  end if;
  if not coalesce(
       jsonb_typeof(d) = 'object' and d - array['versao','registros','eventos','escolha','importados'] = '{}'
       and jsonb_typeof(d->'registros')='array' and jsonb_typeof(d->'eventos')='array'
       and jsonb_typeof(d->'importados')='array'
       and (d->>'escolha' = '' or (new.midia='livro' and d->>'escolha' in ('Físico','Digital','Audiolivro'))
         or (new.midia='filme' and d->>'escolha' in ('Cinema','Streaming','Em casa','Sessão ao ar livre','Outro'))),false)
    or (d->>'versao') !~ '^[1-9][0-9]*$' then
    raise exception 'diario-invalido' using errcode='22023';
  end if;
  hoje := (now() at time zone coalesce((select fuso from public.contas where usuario_id=new.usuario_id),'America/Sao_Paulo'))::date;
  for r in select value from jsonb_array_elements(d->'registros') loop
    if not coalesce(jsonb_typeof(r)='object' and r - array['id','dia','tipo','texto','onde']='{}'
      and (r->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (r->>'tipo') in ('Memória','Citação','Anotação')
      and jsonb_typeof(r->'texto')='string' and (r->>'texto') ~ '[^[:space:]]' and length(r->>'texto')<=1800
      and jsonb_typeof(r->'onde')='string' and length(r->>'onde')<=80
      and (r->>'dia') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and (r->>'dia')::date >= date '1900-01-01'
      and ((r->>'dia')::date <= hoje or (old.diario->'registros') @> jsonb_build_array(r)),false) then
      raise exception 'diario-invalido' using errcode='22023';
    end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(d->'registros') group by value->>'id' having count(*)>1)
    or exists(select 1 from jsonb_array_elements(d->'importados') where jsonb_typeof(value)<>'string' or length(value#>>'{}')>80) then
    raise exception 'diario-invalido' using errcode='22023';
  end if;
  for r in select value from jsonb_array_elements(d->'eventos') loop
    if not coalesce(jsonb_typeof(r)='object' and r - array['chave','dia','texto']='{}'
      and jsonb_typeof(r->'texto')='string' and length(r->>'texto') between 1 and 160
      and jsonb_typeof(r->'chave')='string' and length(r->>'chave') between 1 and 80
      and (r->>'dia') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and (r->>'dia')::date >= date '1900-01-01',false) then
      raise exception 'diario-invalido' using errcode='22023';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function diario_privado.validar_diario() from public, anon, authenticated;
create trigger conferir_diario before update of diario on public.itens_do_backlog
  for each row execute function diario_privado.validar_diario();

-- O mesmo commit que grava o progresso guarda a atividade, mesmo se a aba fechar.
-- O status atual continua vindo do item para refletir a correção da data.
create function diario_privado.historico_da_ficha() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  zona text := coalesce((select fuso from public.contas where usuario_id=new.usuario_id),'America/Sao_Paulo');
  hoje date := (now() at time zone zona)::date;
  novos jsonb := '[]';
begin
  if old.status <> new.status and old.status <> 'quero' then
    novos := jsonb_build_array(jsonb_build_object('status',old.status,'dia',coalesce(old.data_do_status,(old.status_desde at time zone zona)::date)));
  end if;
  if new.pagina is not null and new.pagina is distinct from old.pagina then
    novos := jsonb_build_object('pagina',new.pagina,'total',new.total_de_paginas,'dia',hoje) || novos;
  elsif new.episodio is not null and (new.temporada,new.episodio) is distinct from (old.temporada,old.episodio) then
    novos := jsonb_build_object('temporada',new.temporada,'episodio',new.episodio,'dia',hoje) || novos;
  end if;
  if new.nota is not null and new.nota is distinct from old.nota then
    novos := jsonb_build_object('nota',new.nota,'dia',hoje) || novos;
  end if;
  if novos <> '[]' then
    new.atividade_da_ficha := novos || coalesce(old.atividade_da_ficha,'[]'::jsonb);
  end if;
  return new;
end;
$$;
revoke all on function diario_privado.historico_da_ficha() from public, anon, authenticated;
create trigger historico_da_ficha before update of status,pagina,temporada,episodio,nota on public.itens_do_backlog
  for each row execute function diario_privado.historico_da_ficha();

-- A tabela de sessões não é exposta. Só devolve dias de repetição da inclusão atual
-- da obra e da sessão autenticada. A ligação SQL é resolvida na criação da função.
create function diario_privado.repeticoes_da_ficha(obra text, inclusao timestamptz) returns date[]
language sql stable security definer set search_path = '' as $$
  select array(
    select s.dia from public.sessoes s
    join public.itens_do_backlog i using (usuario_id,id_na_fonte)
    where s.usuario_id=(select auth.uid()) and s.id_na_fonte=obra and i.adicionado_em=inclusao
      and s.de_novo and s.em>=i.adicionado_em order by s.dia desc
  )
$$;
revoke all on function diario_privado.repeticoes_da_ficha(text,timestamptz) from public, anon;
grant execute on function diario_privado.repeticoes_da_ficha(text,timestamptz) to authenticated;
create function public.repeticoes_da_ficha(obra text, inclusao timestamptz) returns date[]
language sql stable security invoker set search_path = ''
return diario_privado.repeticoes_da_ficha(obra,inclusao);
revoke all on function public.repeticoes_da_ficha(text,timestamptz) from public, anon;
grant execute on function public.repeticoes_da_ficha(text,timestamptz) to authenticated;
