-- O identificador social não é o id da conta. Os três usuários existem apenas nesta transação.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);
select ok(to_regprocedure('public.inicio_social(jsonb)') is not null, 'há uma entrada autenticada para o Início');

insert into auth.users (id,email) values
  ('902abb66-c076-4489-852a-4227f238a101','teste-ql-social-1@example.invalid'),
  ('902abb66-c076-4489-852a-4227f238a102','teste-ql-social-2@example.invalid'),
  ('902abb66-c076-4489-852a-4227f238a103','teste-ql-social-3@example.invalid');
insert into public.contas(usuario_id, nome, usuario) values
  ('902abb66-c076-4489-852a-4227f238a101','Ana','ana_ql_38271'),
  ('902abb66-c076-4489-852a-4227f238a102','Bruno','bruno_ql_38271'),
  ('902abb66-c076-4489-852a-4227f238a103','Caio','caio_ql_38271');

set local role authenticated;
do $teste$
declare
  ana constant text := '902abb66-c076-4489-852a-4227f238a101';
  bruno constant text := '902abb66-c076-4489-852a-4227f238a102';
  caio constant text := '902abb66-c076-4489-852a-4227f238a103';
  mural constant jsonb := '{"tipo":"feed"}';
  a text;
  b text;
  post text;
  resposta jsonb;
begin
  if has_function_privilege('anon', 'public.inicio_social(jsonb)', 'execute') or
     has_table_privilege('authenticated','social.eventos','select') then raise exception 'permissão excessiva'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',ana,'role','authenticated')::text, true);
  b := public.inicio_social('{"tipo":"pessoas","texto":"bruno_ql_38271"}') #>> '{0,chave}';
  if b is null or b = bruno then raise exception 'busca'; end if;
  if public.inicio_social(jsonb_build_object('tipo','pedir','alvo',b)) is distinct from 'true' then raise exception 'pedido'; end if;
  if public.inicio_social(jsonb_build_object('tipo','aceitar','alvo',b)) is distinct from 'false' then raise exception 'autoaceite'; end if;
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values ('tmdb-filme-875430098','filme','Antes');
  perform public.mudar_item('tmdb-filme-875430098','{"status":"em_andamento"}');
  perform set_config('request.jwt.claims', json_build_object('sub',bruno,'role','authenticated')::text, true);
  resposta := public.inicio_social(mural);
  a := resposta #>> '{pedidos,0,chave}';
  if a is null or resposta->'atividades' <> '[]' then raise exception 'pendente'; end if;
  if public.inicio_social(jsonb_build_object('tipo','aceitar','alvo',a)) is distinct from 'true' then raise exception 'aceite'; end if;
  if public.inicio_social(mural)->'atividades' <> '[]' then raise exception 'retroativo'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',ana,'role','authenticated')::text, true);
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values ('tmdb-filme-875430099','filme','Depois');
  perform public.mudar_item('tmdb-filme-875430099','{"status":"em_andamento"}');
  if public.inicio_social(jsonb_build_object('tipo','indicar','alvo',b,'obra','tmdb-filme-875430099','texto','Só para Bruno')) is distinct from 'true' then raise exception 'indicação'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',bruno,'role','authenticated')::text, true);
  resposta := public.inicio_social(mural);
  post := resposta #>> '{atividades,0,id}';
  if post is null or resposta #>> '{atividades,0,obra,titulo}' <> 'Depois' or resposta::text ~ '(usuario_id|diario|episodio|pagina|@example|902abb66)' then raise exception 'dados do feed'; end if;
  if public.inicio_social('{"tipo":"pessoal"}') #>> '{indicacoes,0,texto}' is distinct from 'Só para Bruno' then raise exception 'destinatário'; end if;
  if public.inicio_social(jsonb_build_object('tipo','curtir','alvo',post)) is distinct from 'true' then raise exception 'curtida'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','comentar','alvo',post,'texto','Segredo','spoiler',true));
  if public.inicio_social(mural) #>> '{atividades,0,respostas,0,spoiler}' is distinct from 'true' then raise exception 'spoiler'; end if;
  if public.inicio_social('{"tipo":"feed","filtro":"Quests"}')->'atividades' <> '[]' or
      public.inicio_social('{"tipo":"feed","filtro":"Obras"}') #>> '{atividades,0,id}' is distinct from post then raise exception 'filtros'; end if;
  if public.inicio_social(jsonb_build_object('tipo','excluir','alvo',public.inicio_social(mural) #>> '{atividades,0,respostas,0,id}')) is distinct from 'true' or
      public.inicio_social(mural) #>> '{atividades,0,total}' is distinct from '0' then raise exception 'exclusão de comentário'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','descurtir','alvo',post));
  if public.inicio_social(mural) #>> '{atividades,0,curtidas}' is distinct from '0' then raise exception 'descurtir'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','ocultar','alvo',post));
  if public.inicio_social(mural)->'atividades' <> '[]' then raise exception 'ocultar'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','mostrar','alvo',post));
  if public.inicio_social(mural) #>> '{atividades,0,id}' is distinct from post then raise exception 'mostrar'; end if;
  resposta := public.inicio_social('{"tipo":"pessoal"}');
  perform public.inicio_social(jsonb_build_object('tipo','dispensar','alvo',resposta #>> '{indicacoes,0,id}'));
  if public.inicio_social('{"tipo":"pessoal"}')->'indicacoes' <> '[]' then raise exception 'dispensar'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','restaurar','alvo',resposta #>> '{indicacoes,0,id}'));
  if public.inicio_social('{"tipo":"pessoal"}') #>> '{indicacoes,0,texto}' is distinct from 'Só para Bruno' then raise exception 'restaurar'; end if;
  insert into public.itens_do_backlog(id_na_fonte,midia,titulo) values ('tmdb-filme-875430099','filme','Depois');
  perform public.mudar_item('tmdb-filme-875430099','{"status":"em_andamento"}');
  resposta := public.inicio_social('{"tipo":"pessoal"}');
  if resposta->'indicacoes' <> '[]' or resposta #>> '{companhia,tmdb-filme-875430099,0,chave}' is distinct from a then raise exception 'companhia'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',caio,'role','authenticated')::text, true);
  if public.inicio_social(mural)->'atividades' <> '[]' or public.inicio_social('{"tipo":"pessoal"}')->'indicacoes' <> '[]' or
    public.inicio_social(jsonb_build_object('tipo','curtir','alvo',post)) is distinct from 'false' then raise exception 'terceiro'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',ana,'role','authenticated')::text, true);
  perform public.inicio_social('{"tipo":"privacidade","preferencias":{"amigos":false}}');
  perform set_config('request.jwt.claims', json_build_object('sub',bruno,'role','authenticated')::text, true);
  if public.inicio_social(mural)->'atividades' <> '[]' then raise exception 'só eu'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',ana,'role','authenticated')::text, true);
  perform public.inicio_social('{"tipo":"privacidade","preferencias":{"amigos":true}}');
  perform set_config('request.jwt.claims', json_build_object('sub',bruno,'role','authenticated')::text, true);
  if public.inicio_social(mural)->'atividades' <> '[]' then raise exception 'reabertura'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','bloquear','alvo',a));
  if public.inicio_social(mural)->'amigos' <> '[]' or public.inicio_social('{"tipo":"pessoas","texto":"ana_ql_38271"}') <> '[]' then raise exception 'bloqueio'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',ana,'role','authenticated')::text, true);
  if public.inicio_social(jsonb_build_object('tipo','pedir','alvo',b)) is distinct from 'false' then raise exception 'pedido bloqueado'; end if;
end;
$teste$;
reset role;
select pass('aceite, privacidade, bloqueios, indicações e comentários entre três contas');
select * from finish();
rollback;
