-- Conquistas inventadas para testar a descoberta na prévia (QL-06). O catálogo verdadeiro é privado
-- e não entra neste repositório.
--
-- SÓ NO STAGING, pelo terminal do Renato, com o endereço do projeto escrito no comando:
--   npx supabase db query --remote=fibqzdsbnmxihfzvqhil --file supabase/exemplos/conquistas-de-teste.sql
--
-- Duas pedem uma temporada de "Duna: A Profecia" e valem em qualquer dia:
--   o último episódio da temporada 1: A Noite do Vidro (Rara, 1.500 XP)
--   o último episódio da temporada 2: Noite de Série (Incomum, 1.000 XP)
--
-- As outras valem no dia em que o arquivo roda, no horário de São Paulo; noutro dia, rode de novo. O
-- primeiro item de cada mídia concluído ou visto de novo nesse dia descobre:
--   um filme: Dois Faróis (Incomum, 1.000 XP)
--   um jogo:  Três Portas (Rara, 1.500 XP) e Luz Acesa (Incomum, 500 XP), duas de uma vez
--   uma série: Maré Cheia (Épica, 2.500 XP)
--   um livro: O Último Farol (Lendária, 5.000 XP)
--
-- Para testar outra vez na mesma conta, rode antes apagar-conquistas-de-teste.sql e conclua um item
-- que ainda não tinha sido concluído: desmarcar e concluir de novo não conta como outra vez. Ou toque
-- em "Assisti de novo" num item concluído noutro dia: cada obra tem uma sessão por dia.

do $teste$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes, midia, dia, mes, ativa)
  select 'previa' || ordem, ordem, 'previa', nome, frase, raridade, xp, 'data', 0, midia, extract(day from hoje), extract(month from hoje), true
    from (values
      (-101, 'Dois Faróis', 'Um pisca. O outro responde.', 'incomum', 1000, 'filme'),
      (-102, 'Três Portas', 'Todas davam para o mesmo lugar.', 'rara', 1500, 'jogo'),
      (-103, 'Luz Acesa', 'Alguém deixou uma luz acesa.', 'incomum', 500, 'jogo'),
      (-104, 'Maré Cheia', 'A água sobe sem fazer barulho.', 'epica', 2500, 'serie'),
      (-105, 'O Último Farol', 'Depois dele, só o mar.', 'lendaria', 5000, 'livro')
    ) as inventadas (ordem, nome, frase, raridade, xp, midia)
  on conflict (codigo) do update set dia = excluded.dia, mes = excluded.mes, ativa = true;

  insert into segredos.conquistas (codigo, ordem, lote, nome, frase, raridade, xp, regra, partes)
  values
    ('previa-106', -106, 'previa', 'A Noite do Vidro', 'Ninguém dormiu naquela noite.', 'rara', 1500, 'combinacao', 1),
    ('previa-107', -107, 'previa', 'Noite de Série', 'Só mais um episódio.', 'incomum', 1000, 'combinacao', 1)
  on conflict (codigo) do nothing;
  insert into segredos.obras (conquista_id, parte, id_na_fonte, temporada)
  select id, 1, 'tmdb-serie-90228', case codigo when 'previa-106' then 1 else 2 end
    from segredos.conquistas where codigo in ('previa-106', 'previa-107')
  on conflict do nothing;
  update segredos.conquistas set ativa = true where codigo in ('previa-106', 'previa-107') and not ativa;
end $teste$;
