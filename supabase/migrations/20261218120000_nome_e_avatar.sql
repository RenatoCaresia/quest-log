-- O nome e o avatar da conta (QL-12, docs/features/ql-12-minha-conta.feature, segunda fatia).
-- Testes: supabase/tests/database/nome-e-avatar.test.sql

-- Os dois são opcionais: sem nome, o app usa a inicial do e-mail; sem avatar, a inicial.
-- O avatar é um desenho do app, e não uma foto: um desenho novo entra aqui e em src/domain/conta/avatar.ts.
alter table public.contas
  add column nome text constraint contas_nome_cabe check (char_length(nome) between 1 and 40 and nome = btrim(nome)),
  add column avatar text constraint contas_avatar_existe check (avatar in ('claquete', 'televisao', 'controle', 'livro', 'coracao', 'estrela')),
  -- Quem põe o nome antes de o app gravar o fuso fica com o mesmo que fuso_da_conta já supõe.
  alter column fuso set default 'America/Sao_Paulo';

-- As regras de cada um só ver e mudar a própria conta já valem para a linha inteira.
grant insert (nome, avatar), update (nome, avatar) on public.contas to authenticated;

-- A cópia dos dados leva os dois. O resto da função é o de 20261217180000_minha_conta.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso) from eu left join public.contas conta on conta.usuario_id = eu.id),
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
