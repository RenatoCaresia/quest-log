-- As imagens próprias do cartão (QL-13, fatia 3): o avatar e o fundo de uma foto da pessoa. O aparelho guarda
-- uma cópia menor, em JPG e sem a localização da foto, num balde privado, com uma pasta por conta. A tela
-- recebe um endereço que expira. A conta guarda o caminho e o pedaço que aparece; a imagem continua guardada
-- quando a pessoa volta para um desenho, até ela apagar ou trocar.
-- Os nomes e os limites também estão em src/domain/conta/imagem.ts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagens-do-perfil', 'imagens-do-perfil', false, 2097152, array['image/jpeg']);

-- Cada pessoa envia, lê e apaga só na própria pasta, e só com o nome que o app dá. Não há troca: uma imagem
-- nova é um arquivo novo, e a antiga sai depois de o cartão ser salvo.
create policy "imagens do perfil: a dona lê" on storage.objects for select to authenticated
  using (bucket_id = 'imagens-do-perfil' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "imagens do perfil: a dona envia" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'imagens-do-perfil'
    and name ~ ('^' || (select auth.uid())::text || '/(avatar|fundo)-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$')
  );

create policy "imagens do perfil: a dona apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'imagens-do-perfil' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Uma imagem no cartão: só o caminho de uma imagem da própria conta, para o lugar certo, e o enquadramento,
-- com o centro de 0 a 100 e o zoom de 1 a 3.
create function public.imagem_do_perfil_valida(imagem jsonb, dono uuid, lugar text) returns boolean
language sql immutable set search_path = '' as $$
  select imagem is null or (
    jsonb_typeof(imagem) = 'object'
    and (select array_agg(chave order by chave) from jsonb_object_keys(imagem) chave) = array['caminho', 'x', 'y', 'zoom']
    and jsonb_typeof(imagem -> 'caminho') = 'string'
    and imagem ->> 'caminho' ~ ('^' || dono::text || '/' || lugar || '-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$')
    and jsonb_typeof(imagem -> 'x') = 'number' and (imagem ->> 'x')::numeric between 0 and 100
    and jsonb_typeof(imagem -> 'y') = 'number' and (imagem ->> 'y')::numeric between 0 and 100
    and jsonb_typeof(imagem -> 'zoom') = 'number' and (imagem ->> 'zoom')::numeric between 1 and 3
  )
$$;

alter table public.contas
  add column imagem_do_avatar jsonb,
  add column imagem_do_fundo jsonb,
  add constraint contas_imagem_do_avatar_valida check (public.imagem_do_perfil_valida(imagem_do_avatar, usuario_id, 'avatar')),
  add constraint contas_imagem_do_fundo_valida check (public.imagem_do_perfil_valida(imagem_do_fundo, usuario_id, 'fundo')),
  drop constraint contas_avatar_existe,
  add constraint contas_avatar_existe check (avatar in ('claquete', 'televisao', 'controle', 'livro', 'coracao', 'estrela', 'imagem')),
  add constraint contas_avatar_com_imagem check (avatar is distinct from 'imagem' or imagem_do_avatar is not null),
  drop constraint contas_fundo_existe,
  add constraint contas_fundo_existe check (fundo in ('fita', 'telhados', 'imagem')),
  add constraint contas_fundo_com_imagem check (fundo is distinct from 'imagem' or imagem_do_fundo is not null);

grant insert (imagem_do_avatar, imagem_do_fundo), update (imagem_do_avatar, imagem_do_fundo) on public.contas to authenticated;

-- A cópia dos dados leva as imagens: o caminho e o enquadramento. O arquivo baixado junta as próprias imagens.
-- O resto da função é o de 20261222120000_favoritos_do_perfil.sql.
create or replace function public.meus_dados() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (select auth.uid() as id)
  select jsonb_build_object(
    'conta', (select jsonb_build_object('nome', conta.nome, 'avatar', conta.avatar, 'fuso', conta.fuso,
                                                 'usuario', conta.usuario, 'biografia', conta.biografia, 'fundo', conta.fundo, 'moldura', conta.moldura,
                                                 'imagem_do_avatar', conta.imagem_do_avatar, 'imagem_do_fundo', conta.imagem_do_fundo) from eu left join public.contas conta on conta.usuario_id = eu.id),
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
                  from public.conquistas antiga join eu on antiga.usuario_id = eu.id),
    'favoritos', (select coalesce(jsonb_agg(jsonb_build_object('lugar', favorito.lugar, 'titulo', item.titulo, 'midia', item.midia, 'id_na_fonte', item.id_na_fonte) order by favorito.lugar), '[]')
                  from public.favoritos_do_perfil favorito join eu on favorito.usuario_id = eu.id
                  join public.itens_do_backlog item on item.id = favorito.item_id)
  )
$$;
