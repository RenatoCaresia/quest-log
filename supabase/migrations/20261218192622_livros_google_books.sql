-- QL-02, #121. Os ids antigos e as origens anteriores continuam aceitos.
-- O servidor do card lê a capa. Para o Google, só entra o endereço de imagem
-- montado pelo adaptador, sem redirecionadores, termos de busca ou chaves.
alter table public.itens_do_backlog
  drop constraint itens_do_backlog_midia_da_fonte,
  drop constraint itens_do_backlog_capa_das_fontes,
  add constraint itens_do_backlog_midia_da_fonte check (
    (midia = 'filme' and id_na_fonte ~ '^tmdb-filme-[0-9]+$')
    or (midia = 'serie' and id_na_fonte ~ '^tmdb-serie-[0-9]+$')
    or (midia = 'jogo' and id_na_fonte ~ '^igdb-[0-9]+$')
    or (midia = 'livro' and id_na_fonte ~ '^(ol-OL[0-9]+W|gb-[A-Za-z0-9_-]+)$')
  ),
  add constraint itens_do_backlog_capa_das_fontes check (
    capa ~ '^https://(image\.tmdb\.org|images\.igdb\.com|covers\.openlibrary\.org)/'
    or (midia = 'livro' and capa ~ '^https://books\.google\.com/books/content\?id=[A-Za-z0-9_-]+&printsec=frontcover&img=1&zoom=1$')
  );
