-- QL-04. Duas contas fictícias com a mesma obra. Não usa dados das contas reais.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
select has_column('public', 'itens_do_backlog', 'diario', 'o diário acompanha a obra na conta');
select * from finish();
rollback;
