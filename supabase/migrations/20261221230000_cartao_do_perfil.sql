-- O cartão de identidade do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 1).
-- Testes: supabase/tests/database/cartao-do-perfil.test.sql

-- Tudo é opcional. O nome de usuário é de uma pessoa só, e as minúsculas fazem "Ana" e "ana" serem o mesmo.
-- Os nomes do app também estão em src/domain/conta/usuario.ts, e os fundos e as molduras, em
-- src/domain/conta/vestir.ts: um item novo entra nos dois lugares.
alter table public.contas
  add column usuario text
    constraint contas_usuario_unico unique
    constraint contas_usuario_formato check (usuario ~ '^[a-z0-9_]{3,20}$')
    constraint contas_usuario_livre check (usuario not in ('astralyze', 'questlog', 'quest_log', 'admin', 'suporte', 'ajuda', 'perfil', 'conta', 'moderacao')),
  add column biografia text
    constraint contas_biografia_cabe check (char_length(biografia) between 1 and 120 and biografia = btrim(biografia) and biografia !~ '[\r\n]'),
  add column fundo text constraint contas_fundo_existe check (fundo in ('fita', 'telhados')),
  add column moldura text constraint contas_moldura_existe check (moldura in ('simples', 'quatro-cores'));

-- As regras de cada um só ver e mudar a própria conta já valem para a linha inteira.
grant insert (usuario, biografia, fundo, moldura), update (usuario, biografia, fundo, moldura) on public.contas to authenticated;

-- A cópia dos dados leva o cartão. O resto da função é o de 20261218120000_nome_e_avatar.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura) from eu left join public.contas conta on conta.usuario_id = eu.id),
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
