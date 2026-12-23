-- Quem vê as fotos do cartão (docs/features/ql-13-perfil.feature, 23/12/2026). Bruno usa uma foto no avatar e
-- outra no fundo. Ana é amiga dele, Caio só mandou um pedido, e Davi é um desconhecido. Tudo aqui é inventado.
-- Roda com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('f0f0f0f0-0000-4000-8000-0000000000a1', 'teste-ql-fotos-1@example.invalid'),
  ('f0f0f0f0-0000-4000-8000-0000000000b2', 'teste-ql-fotos-2@example.invalid'),
  ('f0f0f0f0-0000-4000-8000-0000000000c3', 'teste-ql-fotos-3@example.invalid'),
  ('f0f0f0f0-0000-4000-8000-0000000000d4', 'teste-ql-fotos-4@example.invalid'),
  ('f0f0f0f0-0000-4000-8000-0000000000e5', 'teste-ql-fotos-5@example.invalid');

create function pg_temp.foto(lugar text, numero int, x numeric default 40) returns jsonb language sql as $$
  select jsonb_build_object('caminho', 'f0f0f0f0-0000-4000-8000-0000000000b2/' || lugar || '-' || lpad(numero::text, 8, '0') || '-0000-4000-8000-000000000000.jpg', 'x', x, 'y', 30, 'zoom', 1.5)
$$;

insert into public.contas (usuario_id, nome, usuario, avatar, imagem_do_avatar, fundo, imagem_do_fundo) values
  ('f0f0f0f0-0000-4000-8000-0000000000a1', 'Ana', 'ana_ql_fotos', 'claquete', null, 'telhados', null),
  ('f0f0f0f0-0000-4000-8000-0000000000b2', 'Bruno', 'bruno_ql_fotos', 'imagem', pg_temp.foto('avatar', 1), 'imagem', pg_temp.foto('fundo', 1)),
  ('f0f0f0f0-0000-4000-8000-0000000000c3', 'Caio', 'caio_ql_fotos', null, null, null, null),
  ('f0f0f0f0-0000-4000-8000-0000000000d4', 'Davi', 'davi_ql_fotos', null, null, null, null);
insert into social.pessoas (dono, chave) values
  ('f0f0f0f0-0000-4000-8000-0000000000a1', 'f0f0f0f0-0000-4000-9000-0000000000a1'),
  ('f0f0f0f0-0000-4000-8000-0000000000b2', 'f0f0f0f0-0000-4000-9000-0000000000b2'),
  ('f0f0f0f0-0000-4000-8000-0000000000c3', 'f0f0f0f0-0000-4000-9000-0000000000c3'),
  ('f0f0f0f0-0000-4000-8000-0000000000d4', 'f0f0f0f0-0000-4000-9000-0000000000d4');
insert into social.lacos (de, para, aceite) values
  ('f0f0f0f0-0000-4000-8000-0000000000a1', 'f0f0f0f0-0000-4000-8000-0000000000b2', clock_timestamp()),
  ('f0f0f0f0-0000-4000-8000-0000000000c3', 'f0f0f0f0-0000-4000-8000-0000000000b2', null);
insert into storage.objects (bucket_id, name) select 'imagens-do-perfil', pg_temp.foto(lugar, numero)->>'caminho'
  from (values ('avatar', 1), ('avatar', 2), ('fundo', 1)) arquivos(lugar, numero);

-- Entra como uma das contas ('a1' a 'd4') ou, sem nenhuma, como quem não entrou.
create function pg_temp.ser(quem text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when quem is null then '' else json_build_object('sub', 'f0f0f0f0-0000-4000-8000-0000000000' || quem, 'role', 'authenticated')::text end, true);
end;
$$;
create function pg_temp.como(quem text, pedido jsonb) returns jsonb language plpgsql as $$
begin
  perform pg_temp.ser(quem);
  return public.inicio_social(pedido);
end;
$$;
create function pg_temp.descobrir(quem text, tipo text, valor text) returns jsonb language plpgsql as $$
begin
  perform pg_temp.ser(quem);
  return public.descobrir_amigos(jsonb_build_object('tipo', tipo, 'valor', valor)) #> '{pessoas,0}';
end;
$$;
create function pg_temp.quem_ve(escolha text) returns jsonb language sql as $$
  select pg_temp.como('b2', jsonb_build_object('tipo', 'quem_ve_fotos', 'quem', escolha))
$$;
-- O cartão de Bruno, como Ana o vê, e a busca de Davi.
create function pg_temp.cartao() returns jsonb language sql as $$ select pg_temp.como('a1', '{"tipo":"feed"}') #> '{amigos,0}' $$;
create function pg_temp.na_busca(quem text) returns jsonb language sql as $$ select pg_temp.descobrir(quem, 'busca', '@bruno_ql_fotos') $$;
-- As partes que a conta consegue abrir: pelo pedido do app e direto no Storage, com a operação de baixar.
create function pg_temp.abre(quem text, operacao text default 'storage.object.get_authenticated') returns text language plpgsql as $$
declare pelo_app text; no_storage text;
begin
  perform pg_temp.ser(quem);
  perform set_config('storage.operation', operacao, true);
  select string_agg(parte, ' e ' order by parte) into pelo_app from unnest(array['avatar', 'fundo']) parte
    where public.foto_do_perfil('f0f0f0f0-0000-4000-9000-0000000000b2', parte) is not null;
  select string_agg(substring(name from '/([a-z]+-0*[0-9])'), ' e ' order by name) into no_storage from storage.objects
    where bucket_id = 'imagens-do-perfil' and name like 'f0f0f0f0-0000-4000-8000-0000000000b2/%';
  return coalesce(pelo_app, 'nada') || ' | ' || coalesce(no_storage, 'nada');
end;
$$;

set local role authenticated;

-- ---------- A escolha ----------

select is(pg_temp.como('b2', '{"tipo":"quem_ve_fotos"}'), '"amigos"', 'a escolha começa em "Só amigos"');
select is(pg_temp.como('b2', '{"tipo":"feed"}') ->> 'fotos', 'amigos', 'e a Privacidade a recebe com o resto');
select is(pg_temp.quem_ve('internet'), 'false', 'uma opção que não existe é recusada');
select is(pg_temp.como('b2', '{"tipo":"quem_ve_fotos","quem":null}'), 'false', 'e uma escolha vazia também');
select is(pg_temp.como('b2', '{"tipo":"quem_ve_fotos"}'), '"amigos"', 'sem mudar a de antes');
select is(pg_temp.como('e5', '{"tipo":"quem_ve_fotos"}'), '"amigos"', 'quem nunca abriu Amigos também começa em "Só amigos"');

-- ---------- Só amigos ----------

select is(pg_temp.cartao() -> 'imagemDoAvatar', '{"versao":"00000001-0000-4000-8000-000000000000","x":40,"y":30,"zoom":1.5}', 'a amiga recebe a foto do avatar, com o enquadramento');
select is(pg_temp.cartao() -> 'imagemDoFundo', '{"versao":"00000001-0000-4000-8000-000000000000","x":40,"y":30,"zoom":1.5}', 'e a do fundo');
select is((pg_temp.cartao() ->> 'avatar') || ' ' || (pg_temp.cartao() ->> 'fundo'), 'imagem imagem', 'e o cartão diz que as usa');
select is(pg_temp.cartao()::text ~ 'f0f0f0f0-0000-4000-8000', false, 'sem o identificador da conta em lugar nenhum');
select is(pg_temp.na_busca('a1') #>> '{imagemDoAvatar,versao}', '00000001-0000-4000-8000-000000000000', 'na busca, a amiga também vê a foto');
select is(pg_temp.na_busca('d4') -> 'imagemDoAvatar', 'null', 'um desconhecido não');
select is(pg_temp.na_busca('d4') -> 'avatar', 'null', 'e nada diz que existe uma foto');
select is(pg_temp.como('c3', '{"tipo":"feed"}') #> '{solicitados,0}' ->> 'avatar', null, 'quem só mandou um pedido também não');
select is(pg_temp.como('c3', '{"tipo":"feed"}') #> '{solicitados,0}' ->> 'fundo', 'fita', 'nem sabe que o fundo é uma foto');
select is(pg_temp.abre('a1'), 'avatar e fundo | avatar-00000001 e fundo-00000001', 'a amiga abre as duas em uso, e não a que ficou guardada');
select is(pg_temp.abre('c3'), 'nada | nada', 'o pedido pendente não abre nenhuma');
select is(pg_temp.abre('d4'), 'nada | nada', 'nem o desconhecido');
select is(pg_temp.abre('b2'), 'avatar e fundo | avatar-00000001 e avatar-00000002 e fundo-00000001', 'Bruno abre todas as dele');
select is(pg_temp.abre('a1', 'storage.object.list'), 'avatar e fundo | nada', 'a amiga não lista a pasta dele');
select is(pg_temp.abre('a1', 'storage.object.sign'), 'avatar e fundo | nada', 'nem cria um endereço que continuaria abrindo depois');
select is(pg_temp.abre('a1', ''), 'avatar e fundo | nada', 'nem lê os arquivos por outro caminho');

-- ---------- Todo mundo ----------

select is(pg_temp.quem_ve('todos'), 'true', 'Bruno mostra para todo mundo');
select is(pg_temp.como('b2', '{"tipo":"quem_ve_fotos"}'), '"todos"', 'e a escolha fica');
select is(pg_temp.na_busca('d4') #>> '{imagemDoAvatar,versao}', '00000001-0000-4000-8000-000000000000', 'o desconhecido vê a foto na busca');
select is(pg_temp.descobrir('d4', 'convite', 'f0f0f0f0-0000-4000-9000-0000000000b2') #>> '{avatar}', 'imagem', 'e no convite');
select is(pg_temp.como('c3', '{"tipo":"feed"}') #>> '{solicitados,0,imagemDoAvatar,zoom}', '1.5', 'e no pedido');
select is(pg_temp.como('c3', '{"tipo":"feed"}') #> '{solicitados,0,imagemDoFundo}', 'null', 'o fundo continua só dos amigos');
select is(pg_temp.abre('d4'), 'avatar | avatar-00000001', 'o desconhecido abre só a do avatar');
select is(pg_temp.abre('a1'), 'avatar e fundo | avatar-00000001 e fundo-00000001', 'e a amiga, as duas');

-- ---------- Só eu ----------

select is(pg_temp.quem_ve('eu'), 'true', 'Bruno esconde as fotos');
select is(pg_temp.cartao() -> 'imagemDoAvatar', 'null', 'a amiga deixa de receber');
select is((pg_temp.cartao() ->> 'avatar') is null and pg_temp.cartao() ->> 'fundo' = 'fita', true, 'e vê a inicial e a fita virgem');
select is(pg_temp.cartao() ->> 'nome', 'Bruno', 'com o resto do cartão');
select is(pg_temp.abre('a1'), 'nada | nada', 'o endereço que ela já tinha não abre mais');
select is(pg_temp.abre('b2'), 'avatar e fundo | avatar-00000001 e avatar-00000002 e fundo-00000001', 'Bruno continua abrindo');

-- Separado da atividade.
select is(pg_temp.quem_ve('amigos') || pg_temp.como('b2', '{"tipo":"privacidade","preferencias":{"amigos":false}}'), '[true, true]', 'com "Só eu" só na atividade');
select is(pg_temp.abre('a1'), 'avatar e fundo | avatar-00000001 e fundo-00000001', 'a amiga continua vendo as fotos');

-- ---------- Quem já tinha uma foto escolhe antes ----------

reset role;
update social.pessoas set fotos = null where dono = 'f0f0f0f0-0000-4000-8000-0000000000b2';
set local role authenticated;
select is(pg_temp.como('b2', '{"tipo":"quem_ve_fotos"}'), 'null', 'sem a escolha, o app sabe que precisa perguntar');
select is(pg_temp.abre('a1') || ', ' || pg_temp.abre('d4'), 'nada | nada, nada | nada', 'e até lá ninguém vê');
select is(pg_temp.quem_ve('amigos'), 'true', 'Bruno escolhe "Só amigos"');

-- ---------- Trocar de foto e de avatar ----------

reset role;
update public.contas set imagem_do_avatar = pg_temp.foto('avatar', 2) where usuario = 'bruno_ql_fotos';
set local role authenticated;
select is(pg_temp.abre('a1'), 'avatar e fundo | avatar-00000002 e fundo-00000001', 'trocada a foto, a antiga não abre mais');
reset role;
update public.contas set avatar = 'claquete' where usuario = 'bruno_ql_fotos';
set local role authenticated;
select is(pg_temp.cartao() ->> 'avatar', 'claquete', 'com um desenho, a amiga vê o desenho');
select is(pg_temp.cartao() -> 'imagemDoAvatar', 'null', 'e nada diz que existe uma foto guardada');
select is(pg_temp.abre('a1'), 'fundo | fundo-00000001', 'nem a abre');
select is(jsonb_array_length(pg_temp.como('a1', '{"tipo":"feed"}') -> 'atividades'), 0, 'trocar de foto não vira atividade');

-- ---------- Denunciar ----------

reset role;
update public.contas set avatar = 'imagem' where usuario = 'bruno_ql_fotos';
set local role authenticated;
select is(pg_temp.como('d4', '{"tipo":"denunciar_foto","alvo":"f0f0f0f0-0000-4000-9000-0000000000b2"}'), 'false', 'quem não vê nenhuma foto não tem o que denunciar');
select is(pg_temp.como('b2', '{"tipo":"denunciar_foto","alvo":"f0f0f0f0-0000-4000-9000-0000000000b2"}'), 'false', 'nem a própria pessoa');
select is(pg_temp.como('a1', '{"tipo":"denunciar_foto","alvo":"f0f0f0f0-0000-4000-9000-0000000000ff"}'), 'false', 'nem alguém que não existe');
select is(pg_temp.como('a1', '{"tipo":"denunciar_foto","alvo":"bruno"}'), 'false', 'nem um alvo que não é uma chave');
select is(pg_temp.como('a1', '{"tipo":"denunciar_foto","alvo":"f0f0f0f0-0000-4000-9000-0000000000b2"}'), 'true', 'a amiga denuncia');
select is(pg_temp.abre('a1'), 'nada | nada', 'e as duas fotos somem para ela');
select is(pg_temp.cartao() ->> 'fundo', 'fita', 'com a fita virgem no lugar');
select is(pg_temp.quem_ve('todos') || to_jsonb(pg_temp.abre('d4')), '[true, "avatar | avatar-00000002"]', 'os outros continuam vendo');
select is(jsonb_array_length(pg_temp.como('b2', '{"tipo":"central"}') -> 'avisos'), 1, 'Bruno não recebe nenhum aviso além do pedido de Caio');
select is(jsonb_array_length(pg_temp.como('a1', '{"tipo":"feed"}') -> 'amigos'), 1, 'e a amizade continua');
select throws_ok('select * from social.fotos_denunciadas', '42501', null, 'ninguém lê as denúncias pelo app');
reset role;
select is((select count(*) from social.fotos_denunciadas where de = 'f0f0f0f0-0000-4000-8000-0000000000a1'), 2::bigint, 'a denúncia guarda as duas fotos que ela via');
update public.contas set imagem_do_avatar = pg_temp.foto('avatar', 1) where usuario = 'bruno_ql_fotos';
set local role authenticated;
select is(pg_temp.abre('a1'), 'avatar | avatar-00000001', 'uma foto nova volta a aparecer');

-- ---------- Bloquear, desfazer e sair ----------

select is(pg_temp.como('b2', '{"tipo":"bloquear","alvo":"f0f0f0f0-0000-4000-9000-0000000000d4"}') || to_jsonb(pg_temp.abre('d4')), '[true, "nada | nada"]', 'mesmo com "Todo mundo", quem Bruno bloqueou não vê');
select is(pg_temp.como('c3', '{"tipo":"bloquear","alvo":"f0f0f0f0-0000-4000-9000-0000000000b2"}') || to_jsonb(pg_temp.abre('c3')), '[true, "nada | nada"]', 'nem quem bloqueou Bruno');
select is(pg_temp.como('c3', '{"tipo":"feed"}') #> '{bloqueados,0,imagemDoAvatar}', 'null', 'nem na lista de bloqueados');
select is(pg_temp.quem_ve('amigos') || pg_temp.como('a1', '{"tipo":"remover","alvo":"f0f0f0f0-0000-4000-9000-0000000000b2"}') || to_jsonb(pg_temp.abre('a1')), '[true, true, "nada | nada"]', 'desfeita a amizade, a foto deixa de abrir');

set local role anon;
select throws_ok($$select public.foto_do_perfil('f0f0f0f0-0000-4000-9000-0000000000b2', 'avatar')$$, '42501', null, 'quem não entrou não pede a foto');
select pg_temp.ser(null);
select set_config('storage.operation', 'storage.object.get_authenticated', true);
select is((select count(*) from storage.objects where bucket_id = 'imagens-do-perfil'), 0::bigint, 'nem a abre no Storage');

-- ---------- Os meus dados e a exclusão ----------

set local role authenticated;
select pg_temp.ser('b2');
select is(public.meus_dados() -> 'conta' ->> 'fotos', 'amigos', 'os meus dados dizem quem vê as fotos');
reset role;
delete from auth.users where id = 'f0f0f0f0-0000-4000-8000-0000000000a1';
select is((select count(*) from social.fotos_denunciadas where de = 'f0f0f0f0-0000-4000-8000-0000000000a1'), 0::bigint, 'as denúncias saem com a conta de quem as fez');

select * from finish();
rollback;
