-- Apenas contas descartáveis. A própria sessão determina quem pode consultar.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);
select ok(to_regprocedure('public.descobrir_amigos(jsonb)') is not null, 'há uma consulta autenticada de descoberta');

insert into auth.users (id,email)
select ('840b7650-fe09-4cf8-b98b-9f500000000' || n)::uuid, 'rede'||n||'@example.invalid'
from generate_series(1,5) n;
insert into public.contas(usuario_id,nome,usuario) values
  ('840b7650-fe09-4cf8-b98b-9f5000000001','Alice','alice_ql_38271'),
  ('840b7650-fe09-4cf8-b98b-9f5000000002','Bia','bia_ql_38271'),
  ('840b7650-fe09-4cf8-b98b-9f5000000003','Cícero','cico_ql_38271'),
  ('840b7650-fe09-4cf8-b98b-9f5000000004','Cícero Sem Arroba',null),
  ('840b7650-fe09-4cf8-b98b-9f5000000005','Daniel','daniel_ql_38271');
insert into social.pessoas(dono)
select usuario_id from public.contas where usuario like '%ql_38271' and usuario <> 'daniel_ql_38271'
on conflict do nothing;
insert into social.lacos(de,para,aceite) values
  ('840b7650-fe09-4cf8-b98b-9f5000000001','840b7650-fe09-4cf8-b98b-9f5000000002',now()),
  ('840b7650-fe09-4cf8-b98b-9f5000000003','840b7650-fe09-4cf8-b98b-9f5000000002',now());

set local role authenticated;
do $teste$
declare
  alice constant text := '840b7650-fe09-4cf8-b98b-9f5000000001';
  cico constant text := '840b7650-fe09-4cf8-b98b-9f5000000003';
  busca constant jsonb := '{"tipo":"busca","valor":"CICERO"}';
  sugestoes constant jsonb := '{"tipo":"sugestoes"}';
  rede jsonb;
  autor text;
  alvo text;
  convite jsonb;
begin
  if has_function_privilege('anon','public.descobrir_amigos(jsonb)','execute')
    or has_function_privilege('authenticated','social.resumo_publico(uuid)','execute')
    or has_table_privilege('authenticated','social.lacos','select') then raise exception 'permissão excessiva'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub','840b7650-fe09-4cf8-b98b-9f5000000004','role','authenticated')::text,true);
  if public.descobrir_amigos(busca) is not null then raise exception 'conta sem @'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',alice,'role','authenticated')::text,true);
  rede := public.descobrir_amigos(busca);
  autor := rede #>> '{eu,chave}';
  alvo := rede #>> '{pessoas,0,chave}';
  if alvo is null or autor is null or jsonb_array_length(rede->'pessoas') <> 1
    or rede #>> '{pessoas,0,nome}' is distinct from 'Cícero'
    or rede::text ~ '840b7650|example.invalid|favoritos|conquistas|"imagem"|caminho|biografia|diario|xp|preferencias'
    then raise exception 'busca sem acentos e campos mínimos'; end if;
  if public.descobrir_amigos('{"tipo":"busca","valor":"@CICO_QL"}') #>> '{pessoas,0,chave}' is distinct from alvo
    or public.descobrir_amigos('{"tipo":"busca","valor":"alice_ql_38271"}')->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos('{"tipo":"busca","valor":"@cicero"}')->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos('{"tipo":"busca","valor":"%"}')->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos('{"tipo":"busca","valor":"daniel_ql_38271"}') #>> '{pessoas,0,chave}' is null
    then raise exception 'busca por @ e conta nova'; end if;
  rede := public.descobrir_amigos(sugestoes);
  if jsonb_array_length(rede->'pessoas') <> 1 or rede #>> '{pessoas,0,chave}' is distinct from alvo
    or rede #>> '{pessoas,0,emComum}' is distinct from '1' then raise exception 'amigo em comum'; end if;
  if public.descobrir_amigos(jsonb_build_object('tipo','detalhe','valor',alvo)) #>> '{comuns,0,usuario}'
    is distinct from 'bia_ql_38271' then raise exception 'detalhe'; end if;
  convite := jsonb_build_object('tipo','convite','valor',alvo);
  if public.descobrir_amigos(convite) #>> '{pessoas,0,chave}' is distinct from alvo
    or public.inicio_social('{"tipo":"feed"}')->'solicitados' <> '[]'::jsonb then raise exception 'convite passivo'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','pedir','alvo',alvo));
  if public.descobrir_amigos(sugestoes)->'pessoas' is distinct from '[]'::jsonb then raise exception 'pedido enviado'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',cico,'role','authenticated')::text,true);
  if public.descobrir_amigos(sugestoes)->'pessoas' is distinct from '[]'::jsonb then raise exception 'pedido recebido'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','bloquear','alvo',autor));
  if public.descobrir_amigos('{"tipo":"busca","valor":"alice"}')->'pessoas' is distinct from '[]'::jsonb
    then raise exception 'bloqueio direto'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',alice,'role','authenticated')::text,true);
  if public.descobrir_amigos(busca)->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos(sugestoes)->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos(convite)->'pessoas' is distinct from '[]'::jsonb
    or public.descobrir_amigos(jsonb_build_object('tipo','detalhe','valor',alvo))->'comuns' is distinct from '[]'::jsonb
    then raise exception 'bloqueio inverso'; end if;
end;
$teste$;
reset role;
select pass('busca, sugestão, vínculo, convite e bloqueios');
select * from finish();
rollback;
