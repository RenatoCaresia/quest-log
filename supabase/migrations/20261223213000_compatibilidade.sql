-- A compatibilidade com um amigo (QL-14, docs/features/ql-14-compatibilidade.feature). O banco diz quem pode comparar
-- e entrega as duas notas dos títulos em comum. A porcentagem é calculada no app, em src/domain/social/compatibilidade.ts.
-- Só acrescenta: nenhuma tabela, função ou permissão que o app já usa muda.

-- Se os amigos podem ver as obras concluídas e as notas da pessoa, agora. Quem chama confere a amizade.
create function social.mostra_as_notas(alvo uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from social.pessoas p where p.dono=alvo and (p.preferencias->>'amigos')::boolean
    and (p.preferencias->>'obras')::boolean and (p.preferencias->>'notas')::boolean)
$$;

-- A conta vem da sessão. Quem não é amigo recebe null, como se a pessoa não existisse. Entre amigos, a comparação vale
-- para os dois lados: se um esconde as notas, nenhum recebe os títulos, nem quantos são. Uma nota só existe numa obra
-- concluída (itens_do_backlog_nota_so_de_concluido), e a obra vai com o título que eu guardei, e não o do amigo.
create function social.comparar(pessoa uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select case
    when not social.mostra_as_notas(eu) then '{"situacao":"eu"}'
    when not social.mostra_as_notas(amigo) then '{"situacao":"amigo"}'
    else jsonb_build_object('situacao','comparacao','titulos',coalesce((
      select jsonb_agg(social.obra(minha,eu)||jsonb_build_object('minha',minha.nota,'dele',dele.nota))
      from public.itens_do_backlog minha
      join public.itens_do_backlog dele on dele.usuario_id=amigo and dele.id_na_fonte=minha.id_na_fonte and dele.nota is not null
      where minha.usuario_id=eu and minha.nota is not null
    ),'[]')) end
  from (select auth.uid() as eu, p.dono as amigo from social.pessoas p where p.chave=pessoa) dupla
  where social.desde(eu,amigo) is not null and not social.bloqueado(eu,amigo)
$$;
revoke all on function social.mostra_as_notas(uuid), social.comparar(uuid) from public, anon, authenticated;
grant execute on function social.comparar(uuid) to authenticated;

create function public.comparar_notas(chave uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select social.comparar(chave) $$;
revoke all on function public.comparar_notas(uuid) from public, anon;
grant execute on function public.comparar_notas(uuid) to authenticated;
