begin;
create extension if not exists pgtap with schema extensions;
select plan(5);
select ok(to_regprocedure('public.quests_em_conjunto(jsonb)') is not null,'existe uma entrada autenticada para quests em conjunto');

insert into auth.users(id,email)
select ('91aceb90-8502-410c-8536-84237072300'||n)::uuid,'grupo'||n||'@example.invalid' from generate_series(1,3) n;
insert into public.contas(usuario_id,nome,usuario)
select id,'Teste '||right(id::text,1),'ql_grupo_'||right(id::text,1) from auth.users where id::text like '91aceb90-8502-410c-8536-84237072300%';
insert into social.pessoas(dono,chave)
select usuario_id,('91aceb90-8502-410c-8536-84237072301'||right(usuario_id::text,1))::uuid from public.contas where usuario like 'ql_grupo_%';
insert into social.lacos(de,para,aceite) values ('91aceb90-8502-410c-8536-842370723001','91aceb90-8502-410c-8536-842370723002',now());

-- Uma regra fictícia para qualquer modalidade e uma recompensa de teste.
-- Antes da integração com o catálogo, o gancho não concedia nada.
do $exemplo$
begin
  if exists(select from information_schema.columns where table_schema='segredos' and table_name='conquistas' and column_name='modalidade_grupo') then
    insert into segredos.conquistas(codigo,ordem,lote,nome,frase,raridade,xp,regra,partes,ativa,modalidade_grupo,equipe_inteira)
    values ('teste-ponte',31021,'teste-equipe','Ponte de papel','Uma frase inventada.','rara',1500,'grupo',0,true,null,false),
           ('teste-pedra',31022,'teste-equipe','Pedra de papel','Uma frase inventada.','epica',2500,'grupo',0,false,null,false);
  end if;
end;
$exemplo$;

set local role authenticated;
do $t$
declare
  a text:='91aceb90-8502-410c-8536-842370723001';
  b text:='91aceb90-8502-410c-8536-842370723002';
  c text:='91aceb90-8502-410c-8536-842370723003';
  nova jsonb:='{"acao":"criar","nome":"Cinema","midia":"filme","meta":2,"dias":12,"amigos":["91aceb90-8502-410c-8536-842370723012"]}';
  chave text;
  q jsonb;
  r jsonb;
  i integer;
begin
  if has_function_privilege('anon','public.quests_em_conjunto(jsonb)','execute')
    or has_table_privilege('authenticated','social.grupos','select') then raise exception 'permissões'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  if public.quests_em_conjunto(nova||'{"dias":0}')<>'false' or public.quests_em_conjunto(nova||'{"dias":91}')<>'false'
     or public.quests_em_conjunto(nova||'{"amigos":[]}')<>'false'
     or public.quests_em_conjunto(nova||'{"amigos":["91aceb90-8502-410c-8536-842370723013"]}')<>'false'
     then raise exception 'limites ou desconhecido'; end if;
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values('tmdb-filme-4120001','filme','Teste');
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values('tmdb-filme-4120000','filme','Antes de qualquer quest');
  perform public.mudar_item('tmdb-filme-4120000','{"status":"concluido"}');
  r:=public.quests_em_conjunto(nova);
  chave:=r->>'id';
  q:=jsonb_build_object('id',chave);
  if chave is null or public.quests_em_conjunto(q||'{"acao":"iniciar"}')<>'false' then raise exception 'início sem aceite'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',c,'role','authenticated')::text,true);
  if public.quests_em_conjunto('{}')->'quests'<>'[]' or public.quests_em_conjunto(q||'{"acao":"aceitar"}')<>'false'
    then raise exception 'intruso'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
  if public.quests_em_conjunto(q||'{"acao":"falar","texto":"oi"}')<>'false' then raise exception 'conversa sem aceite'; end if;
  if public.quests_em_conjunto(q||'{"acao":"aceitar"}')='false' or public.quests_em_conjunto(q||'{"acao":"iniciar"}')<>'false'
    then raise exception 'só o criador inicia'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  perform public.quests_em_conjunto(q||'{"acao":"iniciar"}');
  perform public.quests_em_conjunto(q||'{"acao":"falar","texto":"final secreto","spoiler":true}');
  perform public.mudar_item('tmdb-filme-4120001','{"status":"concluido"}');
  r:=public.quests_em_conjunto('{}');
  if r#>>'{quests,0,feitos}' is distinct from '1' or r#>>'{quests,0,xp}' is distinct from '0'
    or r#>>'{quests,0,mensagens,0,spoiler}' is distinct from 'true' then raise exception 'parcial e conversa'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values ('tmdb-filme-4120002','filme','Segredo'),('tmdb-filme-4120003','filme','Final');
  perform public.inicio_social('{"tipo":"privacidade","preferencias":{"amigos":false}}');
  perform public.mudar_item('tmdb-filme-4120002','{"status":"concluido"}');
  perform public.inicio_social('{"tipo":"privacidade","preferencias":{"amigos":true}}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,feitos}' is distinct from '1' then raise exception 'só eu'; end if;
  perform public.mudar_item('tmdb-filme-4120003','{"status":"concluido"}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,xp}' is distinct from '250' then raise exception 'bônus individual'; end if;
  perform public.quests_em_conjunto(q||'{"acao":"publicar","valor":true}');
  if exists(select from public.eventos_de_xp where motivo='grupo' and xp<0) then raise exception 'estorno prematuro'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  if public.quests_em_conjunto('{}')#>>'{quests,0,xp}' is distinct from '250' then raise exception 'bônus do criador'; end if;
  perform public.mudar_item('tmdb-filme-4120001','{"status":"em_andamento"}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,xp}' is distinct from '0' then raise exception 'estorno'; end if;
  -- Mesma obra: os dois precisam terminar, e o aviso não contém o texto do grupo.
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values ('tmdb-filme-4120004','filme','Próximo');
  r:=public.quests_em_conjunto(nova||'{"obra":"tmdb-filme-4120004","nome":"Dupla","dias":90}');
  q:=jsonb_build_object('id',r->>'id');
  if r->>'id' is null then raise exception 'mesma obra'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
  if not exists(select from jsonb_array_elements(public.inicio_social('{"tipo":"central"}')->'avisos') x
    where x->>'grupo'=q->>'id' and x->>'assunto'='convite') then raise exception 'convite no sino'; end if;
  perform public.quests_em_conjunto(q||'{"acao":"aceitar"}');
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  perform public.quests_em_conjunto(q||'{"acao":"iniciar"}');
  perform public.mudar_item('tmdb-filme-4120004','{"status":"concluido"}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,estado}' is distinct from 'ativa' then raise exception 'um de dois'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values('tmdb-filme-4120004','filme','Próximo');
  perform public.mudar_item('tmdb-filme-4120004','{"status":"concluido"}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,xp}' is distinct from '250' then raise exception 'mesma obra completa'; end if;
  perform public.quests_em_conjunto(q||'{"acao":"publicar","valor":true}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,publicada}' is distinct from 'false' then raise exception 'consentimento parcial'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  perform public.quests_em_conjunto(q||'{"acao":"publicar","valor":true}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,publicada}' is distinct from 'true' then raise exception 'consentimento total'; end if;
  -- O novo filme também completou a cooperativa anterior, liberando as duas vagas.
  if public.quests_em_conjunto('{}')#>>'{quests,1,estado}' is distinct from 'concluida' then raise exception 'duas quests válidas'; end if;
  perform public.quests_em_conjunto(q||'{"acao":"publicar","valor":false}');
  if public.quests_em_conjunto('{}')#>>'{quests,0,publicada}' is distinct from 'false' then raise exception 'retirada do consentimento'; end if;
  -- Quem sai leva as contribuições e perde o acesso à conversa.
  r:=public.quests_em_conjunto(nova||'{"nome":"Sessão extra","dias":1}');
  declare
    outro jsonb:=jsonb_build_object('id',r->>'id');
  begin
    perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
    perform public.quests_em_conjunto(outro||'{"acao":"aceitar"}');
    perform public.quests_em_conjunto(outro||'{"acao":"silenciar","valor":true}');
    perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
    perform public.quests_em_conjunto(outro||'{"acao":"iniciar"}');
    perform public.quests_em_conjunto(outro||'{"acao":"falar","texto":"Sessão de domingo"}');
    perform set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true);
    if exists(select from jsonb_array_elements(public.inicio_social('{"tipo":"central"}')->'avisos') x
      where x->>'grupo'=outro->>'id') then raise exception 'silêncio'; end if;
    insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values('tmdb-filme-4120005','filme','Domingo');
    perform public.mudar_item('tmdb-filme-4120005','{"status":"concluido"}');
    if public.quests_em_conjunto('{}')#>>'{quests,0,feitos}' is distinct from '1' then raise exception 'contribuição antes de sair'; end if;
    perform public.quests_em_conjunto(outro||'{"acao":"sair"}');
    if public.quests_em_conjunto(outro||'{"acao":"falar","texto":"depois"}') is distinct from 'false'::jsonb
      or public.quests_em_conjunto('{}')::text like '%Sessão de domingo%' then raise exception 'conversa depois da saída'; end if;
    perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
    if public.quests_em_conjunto('{}')#>>'{quests,0,feitos}' is distinct from '0'
      or public.quests_em_conjunto('{}')#>>'{quests,0,estado}' is distinct from 'encerrada' then raise exception 'saída com só uma pessoa restante'; end if;
  end;
  for i in 1..3 loop
    if public.quests_em_conjunto(nova)->>'id' is null then raise exception 'vaga disponível %',i; end if;
  end loop;
  if public.quests_em_conjunto(nova)<>'false' then raise exception 'quarta vaga'; end if;
  perform public.inicio_social('{"tipo":"bloquear","alvo":"91aceb90-8502-410c-8536-842370723012"}');
  if public.quests_em_conjunto(q||'{"acao":"falar","texto":"bloqueado"}')<>'false' then raise exception 'bloqueio'; end if;
end;
$t$;
reset role;
select ok(not exists(select from social.primeiras_publicas where obra in ('tmdb-filme-4120000','tmdb-filme-4120002')),
  'o grupo só guarda referências a conclusões elegíveis');
select is((select count(*) from public.descobertas d join segredos.conquistas c on c.id=d.conquista_id
  where c.lote='teste-equipe' and d.usuario_id in ('91aceb90-8502-410c-8536-842370723001','91aceb90-8502-410c-8536-842370723002')
    and d.obras='[]'::jsonb),2::bigint,'apenas a regra ativa, uma vez por integrante e sem revelar obras');
select is((select sum(x.xp) from public.eventos_de_xp x join public.descobertas d on d.id::text=x.id_na_fonte and d.usuario_id=x.usuario_id
  join segredos.conquistas c on c.id=d.conquista_id where c.lote='teste-equipe' and x.motivo='descoberta'),
  3000::bigint,'a descoberta de teste entra uma vez no extrato de cada participante');
select pass('aceite, visibilidade, primeira conclusão, bônus, estorno e limite');
select * from finish();
rollback;
