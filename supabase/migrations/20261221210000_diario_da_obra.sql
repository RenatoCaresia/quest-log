-- QL-04. Segue o RLS e a exclusão do item. meus_dados já exporta os campos do título.
-- Apenas a ficha consulta estes dados. As listas, o perfil e os Stories não os recebem.
alter table public.itens_do_backlog add column diario jsonb;
