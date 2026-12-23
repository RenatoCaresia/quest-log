begin;
create extension if not exists pgtap with schema extensions;
select plan(2);
select ok(to_regprocedure('public.avaliacoes_ler(jsonb)') is not null, 'a ficha oferece leitura pública');
insert into auth.users(id,email) values
 ('fc833001-cafe-4000-8000-000000000001','a@example.invalid'),
 ('fc833001-cafe-4000-8000-000000000002','b@example.invalid'),
 ('fc833001-cafe-4000-8000-000000000003','c@example.invalid');
insert into public.contas(usuario_id,nome,usuario) values
 ('fc833001-cafe-4000-8000-000000000001','Ana','ana_ql98'),
 ('fc833001-cafe-4000-8000-000000000002','Bia','bia_ql98'),
 ('fc833001-cafe-4000-8000-000000000003','Chico','chico_ql98');
set local role authenticated;
do $teste$
declare
 a constant text := 'fc833001-cafe-4000-8000-000000000001';
 b constant text := 'fc833001-cafe-4000-8000-000000000002';
 c constant text := 'fc833001-cafe-4000-8000-000000000003';
 consulta constant jsonb := '{"obra":"tmdb-filme-1"}';
 publicar constant jsonb := '{"tipo":"publicar","obra":"tmdb-filme-1","titulo":"Filme","nota":9,"texto":"Público","spoiler":true}';
 linha jsonb;
 alvo uuid;
 resposta uuid;
begin
 if has_function_privilege('anon','public.avaliacoes_agir(jsonb)','execute') or
    has_table_privilege('authenticated','resenhas.textos','select') then raise exception 'permissão excessiva'; end if;
 perform set_config('request.jwt.claims',json_build_object('sub',a)::text,true);
 alvo := public.avaliacoes_agir(publicar);
 if alvo is null then raise exception 'não publicou'; end if;
 if public.avaliacoes_agir(publicar || '{"nota":11}') is not null or
    public.avaliacoes_agir(publicar || '{"nota":0}') is not null or
    public.avaliacoes_agir(publicar || '{"nota":null,"texto":" "}') is not null or
    public.avaliacoes_agir(publicar || jsonb_build_object('texto',repeat('a',2501))) is not null
    then raise exception 'aceitou entrada inválida'; end if;
 if public.avaliacoes_agir(publicar || jsonb_build_object('alvo',alvo,'nota',10,'texto',repeat('x',2500))) is distinct from alvo
    then raise exception 'edição'; end if;
 perform set_config('request.jwt.claims',json_build_object('sub',b)::text,true);
 if public.avaliacoes_agir(jsonb_build_object('tipo','excluir','alvo',alvo)) is not null
    or public.avaliacoes_agir(publicar || jsonb_build_object('alvo',alvo)) is not null
    then raise exception 'autoria'; end if;
 resposta := public.avaliacoes_agir(jsonb_build_object('tipo','comentar','alvo',alvo,'texto','comentário','spoiler',true));
 if resposta is null then raise exception 'sem comentário'; end if;
 perform public.avaliacoes_agir(jsonb_build_object('tipo','curtir','alvo',alvo,'valor',true));
 perform public.avaliacoes_agir(jsonb_build_object('tipo','curtir','alvo',alvo,'valor',true));
 perform set_config('request.jwt.claims','{}',true);
 linha := public.avaliacoes_ler(consulta || jsonb_build_object('conversa',alvo));
 if linha::text like '%'||a||'%' or linha::text like '%'||b||'%' or linha::text like '%@example%' or
    linha #>> '{conversa,curtidas}' is distinct from '1' or linha #>> '{itens,0,spoiler}' is distinct from 'true' or
    linha #>> '{conversa,nota}' is distinct from '10' or public.avaliacoes_ler(consulta)->>'total' is distinct from '1'
    then raise exception 'leitura pública'; end if;
 perform set_config('request.jwt.claims',json_build_object('sub',c)::text,true);
 perform public.avaliacoes_agir(jsonb_build_object('tipo','denunciar','alvo',alvo,'motivo','Spam'));
 if public.avaliacoes_ler(consulta)->>'total'<>'0' then raise exception 'denúncia'; end if;
 perform set_config('request.jwt.claims',json_build_object('sub',a)::text,true);
 if public.avaliacoes_ler('{"exportar":true}')::text like '%comentário%' then raise exception 'exportou dado de outra pessoa'; end if;
end $teste$;
reset role;
set local role anon;
select is(public.avaliacoes_ler('{"obra":"tmdb-filme-1"}')->>'total','1','leitura sem login');
select * from finish();
rollback;
