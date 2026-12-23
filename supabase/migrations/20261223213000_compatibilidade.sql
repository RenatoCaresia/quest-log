create function social.mostra_as_notas(alvo uuid) returns boolean
language sql stable set search_path='' as $$ select true $$;
create function social.comparar(pessoa uuid) returns jsonb
language sql stable security definer set search_path='' as $$ select '{"situacao":"nenhuma"}'::jsonb $$;
create function public.comparar_notas(chave uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select '{"situacao":"nenhuma"}'::jsonb $$;
