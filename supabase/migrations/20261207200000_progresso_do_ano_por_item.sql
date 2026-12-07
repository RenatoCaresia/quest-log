-- O zero do ano vale para cada item (QL-10, decidido em 07/12/2026, no PR #103): voltar ou
-- tirar um item desconta só o que ele mesmo avançou no ano, e nunca as páginas ou os episódios
-- de outro. Antes, o zero valia para o total do ano, e tirar em 2027 um livro lido em 2026
-- apagava as páginas que outro livro teve em 2027.
-- Testes: supabase/tests/database/progresso.test.sql

-- As páginas lidas e os episódios vistos de quem pergunta num ano, no fuso de quem usa: a soma,
-- item por item, do que cada um avançou no ano, sem deixar nenhum abaixo de zero. Um item que
-- saiu e voltou ao backlog é o mesmo item, então adicionar e tirar várias vezes não soma nada.
-- O "create or replace" mantém as permissões da função: só quem entrou pergunta.
create or replace function public.progresso_do_ano(ano integer, fuso text)
returns table (paginas bigint, episodios bigint)
language sql stable set search_path = '' as $$
  select
    coalesce(sum(por_item.avanco) filter (where por_item.unidade = 'pagina'), 0)::bigint,
    coalesce(sum(por_item.avanco) filter (where por_item.unidade = 'episodio'), 0)::bigint
  from (
    select evento.unidade, greatest(0, sum(evento.quantidade)) as avanco
      from public.eventos_de_progresso evento
     where evento.usuario_id = (select auth.uid())
       and evento.criado_em >= make_timestamptz(ano, 1, 1, 0, 0, 0, fuso)
       and evento.criado_em < make_timestamptz(ano + 1, 1, 1, 0, 0, 0, fuso)
     group by evento.id_na_fonte, evento.unidade
  ) as por_item
$$;
