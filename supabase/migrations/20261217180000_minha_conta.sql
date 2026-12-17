-- A conta da pessoa (QL-12, docs/features/ql-12-minha-conta.feature): baixar tudo o que o app guarda
-- dela e excluir tudo de uma vez.
-- Testes: supabase/tests/database/minha-conta.test.sql

-- Exclui a conta de quem chama, e com ela tudo o que é dela: toda tabela com usuario_id segue
-- auth.users (on delete cascade), e o teste confere uma a uma.
-- A senha precisa ter sido digitada nos últimos 5 minutos. Quem garante isso é o Auth, que assina no
-- token de que jeito e quando a pessoa entrou (amr): renovar a sessão não muda essa hora. Assim, um
-- aparelho destravado não basta, nem chamando o banco direto, e a senha nunca passa por aqui.
create function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := (select auth.uid());
  senha_digitada_em timestamptz := (
    select to_timestamp(max((prova ->> 'timestamp')::bigint))
      from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) prova
     where prova ->> 'method' = 'password'
  );
begin
  if dono is null or senha_digitada_em is null or senha_digitada_em < date_trunc('second', now()) - interval '5 minutes' then
    raise exception 'Confirme a sua senha para excluir a conta.' using errcode = '28000';
  end if;
  delete from auth.users where id = dono;
  if not found then
    raise exception 'Essa conta não existe mais.' using errcode = '28000';
  end if;
end;
$$;

revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- Tudo o que o app guarda de quem chama, numa leitura só: uma parte por tabela, sem o id interno da
-- conta. É security definer porque o app não lê as sessões nem as temporadas terminadas; por isso,
-- cada parte filtra pela própria conta. Nunca lê o schema segredos: das conquistas, só as que a
-- pessoa já descobriu.
create function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('fuso', conta.fuso) from eu left join public.contas conta on conta.usuario_id = eu.id),
    'titulos', (select coalesce(jsonb_agg(to_jsonb(item) - 'usuario_id' - 'id' order by item.adicionado_em, item.titulo), '[]')
                  from public.itens_do_backlog item join eu on item.usuario_id = eu.id),
    'sessoes', (select coalesce(jsonb_agg(to_jsonb(sessao) - 'usuario_id' - 'id' order by sessao.em, sessao.id), '[]')
                  from public.sessoes sessao join eu on sessao.usuario_id = eu.id),
    'temporadas_terminadas', (select coalesce(jsonb_agg(to_jsonb(vista) - 'usuario_id' order by vista.em, vista.temporada), '[]')
                  from public.temporadas_terminadas vista join eu on vista.usuario_id = eu.id),
    'progresso', (select coalesce(jsonb_agg(to_jsonb(evento) - 'usuario_id' - 'id' order by evento.criado_em, evento.id), '[]')
                  from public.eventos_de_progresso evento join eu on evento.usuario_id = eu.id),
    'xp', (select coalesce(jsonb_agg(to_jsonb(evento) - 'usuario_id' - 'id' - 'transacao' order by evento.criado_em, evento.id), '[]')
                  from public.eventos_de_xp evento join eu on evento.usuario_id = eu.id),
    'side_quests', (select coalesce(jsonb_agg(to_jsonb(quest) - 'usuario_id' order by quest.criada_em), '[]')
                  from public.side_quests quest join eu on quest.usuario_id = eu.id),
    'metas_anuais', (select coalesce(jsonb_agg(to_jsonb(meta) - 'usuario_id' order by meta.criada_em), '[]')
                  from public.metas_anuais meta join eu on meta.usuario_id = eu.id),
    'conquistas', (select coalesce(jsonb_agg(to_jsonb(descoberta) - 'usuario_id' - 'conquista_id' order by descoberta.descoberta_em), '[]')
                  from public.descobertas descoberta join eu on descoberta.usuario_id = eu.id),
    'conquistas_antigas', (select coalesce(jsonb_agg(to_jsonb(antiga) - 'usuario_id' order by antiga.desbloqueada_em), '[]')
                  from public.conquistas antiga join eu on antiga.usuario_id = eu.id)
  )
$$;

revoke all on function public.meus_dados() from public, anon;
grant execute on function public.meus_dados() to authenticated;
