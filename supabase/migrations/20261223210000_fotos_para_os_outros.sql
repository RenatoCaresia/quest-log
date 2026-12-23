-- Só a estrutura, para o teste falhar pelas regras.
alter table social.pessoas add column fotos text;
create table social.fotos_denunciadas (de uuid, para uuid, caminho text);
alter table social.fotos_denunciadas enable row level security;
revoke all on social.fotos_denunciadas from public, anon, authenticated;
create function public.foto_do_perfil(chave uuid, parte text) returns text language sql stable set search_path = '' as $$ select null::text $$;
revoke all on function public.foto_do_perfil(uuid, text) from public, anon;
grant execute on function public.foto_do_perfil(uuid, text) to authenticated;
