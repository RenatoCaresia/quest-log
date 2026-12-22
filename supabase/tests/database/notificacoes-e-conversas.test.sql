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
  comentario text;
  central constant jsonb := '{"tipo":"central"}';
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
  if public.inicio_social(central)#>>'{avisos,0,tipo}' is distinct from 'pedidos' then raise exception 'faltou o pedido no sino'; end if;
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
  comentario := public.inicio_social(mural)#>>'{atividades,0,respostas,0,id}';
  if public.inicio_social(central)#>>'{avisos,0,tipo}' is distinct from 'indicacoes' then raise exception 'indicação'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',ana,'role','authenticated')::text,true);
  resposta := public.inicio_social(central);
  if jsonb_array_length(resposta->'avisos') <> 3 or resposta::text like '%Segredo%' or resposta::text like '%902abb66%' then raise exception 'comentário, curtida e aceite sem vazar texto'; end if;
  if public.inicio_social('{"tipo":"ler_avisos"}') is distinct from 'true' or public.inicio_social(central)#>>'{avisos,0,lida}' is distinct from 'true' then raise exception 'leitura'; end if;
  perform public.mudar_item('tmdb-filme-875430099','{"status":"pausado"}');
  if public.inicio_social(jsonb_build_object('tipo','conversa','alvo',post))#>>'{respostas,0,texto}' is distinct from 'Segredo' then raise exception 'conversa após mudança'; end if;
  if public.inicio_social(jsonb_build_object('tipo','gostar','alvo',post,'comentario',comentario)) is distinct from 'true' then raise exception 'curtir comentário'; end if;
  if public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'para',comentario,'texto','Também achei!')) is distinct from 'true' then raise exception 'resposta do autor'; end if;
  resposta := public.meus_dados()#>'{conta,notificacoes}';
  if resposta#>>'{comentarios,0,texto}' is distinct from 'Também achei!' or resposta::text like '%Segredo%'
     or resposta::text like '%902abb66%' or jsonb_array_length(resposta->'curtidas')<>1
     or jsonb_array_length(resposta->'leituras')<>3 then raise exception 'cópia pessoal'; end if;
  if public.inicio_social(jsonb_build_object('tipo','excluir','alvo',comentario)) is distinct from 'false' then raise exception 'exclusão de terceiro'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',bruno,'role','authenticated')::text,true);
  if public.inicio_social(mural)->'atividades' <> '[]' then raise exception 'feed não arquivou'; end if;
  if public.inicio_social(central)#>>'{avisos,0,tipo}' is distinct from 'respostas' then raise exception 'resposta no sino'; end if;
  -- Um toque antigo não pode ler uma resposta que só chegou depois.
  perform public.inicio_social('{"tipo":"ler_avisos","ate":"2000-01-01T00:00:00Z"}');
  if public.inicio_social(central)#>>'{avisos,0,lida}' is distinct from 'false' then raise exception 'leitura concorrente'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','silenciar','alvo',post));
  if jsonb_array_length(public.meus_dados()#>'{conta,notificacoes,silenciadas}') is distinct from 1 then raise exception 'cópia dos silêncios'; end if;
  if public.inicio_social(central)#>>'{avisos,0,tipo}' is distinct from 'indicacoes' then raise exception 'silenciar'; end if;
  perform public.inicio_social('{"tipo":"preferencia_aviso","chave":"indicacoes","ativa":false}');
  if public.inicio_social(central)->'avisos' is distinct from '[]' or jsonb_array_length(public.inicio_social(central)->'conversas')<>1 then raise exception 'preferências'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','reativar','alvo',post));
  if public.inicio_social(central)#>>'{avisos,0,tipo}' is distinct from 'respostas' then raise exception 'reativar'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',caio,'role','authenticated')::text,true);
  if public.inicio_social(jsonb_build_object('tipo','conversa','alvo',post)) is distinct from 'false' or
    public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'texto','teste')) is distinct from 'false' then raise exception 'acesso indevido'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',ana,'role','authenticated')::text,true);
  if public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'texto',' ')) is distinct from 'false'
    or public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'texto',repeat('a',501))) is distinct from 'false'
    or public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'texto',repeat('a',500))) is distinct from 'true'
    or public.inicio_social(jsonb_build_object('tipo','responder','alvo',post,'texto',repeat('a',499))) is distinct from 'true'
    then raise exception 'limites do comentário'; end if;
  perform public.inicio_social('{"tipo":"privacidade","preferencias":{"amigos":false}}');
  perform set_config('request.jwt.claims',json_build_object('sub',bruno,'role','authenticated')::text,true);
  if public.inicio_social(central)->'conversas' <> '[]' then raise exception 'só eu'; end if;
  perform public.inicio_social(jsonb_build_object('tipo','bloquear','alvo',a));
  if public.inicio_social(central)->'avisos' <> '[]' or public.inicio_social(jsonb_build_object('tipo','conversa','alvo',post)) is distinct from 'false' then raise exception 'bloqueio'; end if;
end;
$teste$;
reset role;
select pass('A conversa sobrevive ao status, respeita privacidade, leitura e preferências');
select * from finish();
rollback;
