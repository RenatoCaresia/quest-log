-- As temporadas nas conquistas secretas (QL-06, docs/features/ql-06-conquistas.feature): terminar
-- uma temporada conta sem a série inteira, pelo progresso que o app já guarda (QL-10).
-- Testes: supabase/tests/database/temporadas.test.sql

-- A temporada que a conquista pede de uma série. Sem ela, pede a série inteira.
alter table segredos.obras
  add column temporada smallint,
  add constraint obras_temporada check (
    temporada is null or (temporada between 1 and 200 and id_na_fonte like 'tmdb-serie-%')
  );
