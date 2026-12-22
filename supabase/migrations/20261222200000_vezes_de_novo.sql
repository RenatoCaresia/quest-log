-- O "Assisti de novo" no histórico do Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 8).
-- Testes: supabase/tests/database/vezes-de-novo.test.sql
-- Só acrescenta uma função de leitura: o app publicado continua igual com ela.

-- As vezes em que quem entrou viu, leu ou jogou de novo, com o dia que o banco anotou no fuso da pessoa. A tabela
-- das sessões não é exposta, por isso a função roda como a dona dela. Como na ficha, só contam as da inclusão atual
-- da obra; e só as de uma obra concluída agora, porque o que foi desfeito sai do histórico.
create function public.vezes_de_novo() returns table (id_na_fonte text, dia date, em timestamptz)
language sql stable security definer set search_path = '' as $$
  select sessao.id_na_fonte, sessao.dia, sessao.em
    from public.sessoes sessao
    join public.itens_do_backlog item using (usuario_id, id_na_fonte)
   where sessao.usuario_id = (select auth.uid())
     and sessao.de_novo
     and sessao.em >= item.adicionado_em
     and item.status = 'concluido'
   order by sessao.em desc, sessao.id desc
$$;

revoke all on function public.vezes_de_novo() from public, anon;
grant execute on function public.vezes_de_novo() to authenticated;
