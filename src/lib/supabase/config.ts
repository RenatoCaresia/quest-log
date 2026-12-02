// As duas variáveis são públicas (prefixo NEXT_PUBLIC_): vão para o navegador, e tudo bem.
// A chave publicável não dá acesso a nada sozinha; quem protege os dados é o RLS no banco.
// Elas precisam ser lidas pelo nome completo, senão o Next não as inclui no código do navegador.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chavePublicavel = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function configDoSupabase() {
  if (!url || !chavePublicavel) {
    throw new Error(
      "Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Veja o .env.example.",
    );
  }
  return { url, chavePublicavel };
}
