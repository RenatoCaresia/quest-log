-- Apaga as conquistas de conquistas-de-teste.sql, com as descobertas delas e o XP que deram.
--
-- SÓ NO STAGING, pelo terminal do Renato:
--   npx supabase db query --remote=fibqzdsbnmxihfzvqhil --file supabase/exemplos/apagar-conquistas-de-teste.sql

do $teste$
begin
  delete from public.eventos_de_xp
    where motivo = 'descoberta'
      and id_na_fonte in (
        select descoberta.id::text
          from public.descobertas descoberta
          join segredos.conquistas conquista on conquista.id = descoberta.conquista_id
          where conquista.lote = 'previa'
      );
  delete from public.descobertas where conquista_id in (select id from segredos.conquistas where lote = 'previa');
  delete from segredos.conquistas where lote = 'previa';
end $teste$;
