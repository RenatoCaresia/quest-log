-- O aviso das retroativas (QL-06, docs/features/ql-06-conquistas.feature): o Início mostra, uma
-- vez só, "Você já tinha N conquistas", com as que o acerto deu a quem já cumpria as regras. O
-- aviso conta como visto quando aparece (decidido em 10/12/2026).

-- Cada conquista guarda se o aviso das retroativas já apareceu. Só vale para as retroativas: as
-- de uma ação aparecem no aviso de XP, na hora.
alter table public.conquistas add column retroativa_vista boolean not null default false;

-- Marca como vistas as retroativas de quem entrou: o app chama quando o aviso aparece. A tabela
-- continua fechada para escrita (só o banco desbloqueia); esta função muda só a marca, e só a da
-- própria pessoa.
create function public.ver_as_retroativas() returns void
language sql security definer set search_path = '' as $$
  update public.conquistas set retroativa_vista = true
   where usuario_id = (select auth.uid()) and retroativa and not retroativa_vista;
$$;

revoke all on function public.ver_as_retroativas() from public, anon;
grant execute on function public.ver_as_retroativas() to authenticated;
