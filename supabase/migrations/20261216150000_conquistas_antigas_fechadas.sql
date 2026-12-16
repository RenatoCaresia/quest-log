-- O registro das dez conquistas antigas fecha (QL-06, a etapa 4 da Sprint 7). Ele continua guardado,
-- com o XP no extrato, mas a tela que o lia saiu na etapa anterior: agora só o banco o vê.
-- Na produção, só depois de publicado o app da troca no Perfil: o de antes ainda lê esta tabela.
-- Testes: supabase/tests/database/troca_das_conquistas.test.sql

drop policy "cada um vê só as próprias conquistas" on public.conquistas;
revoke all on public.conquistas from anon, authenticated;
