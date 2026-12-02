type ErroDoSupabase = { code?: string; status?: number; name?: string; message?: string } | null;

/**
 * Registra no log do servidor (na Vercel: o projeto › Logs) um erro que a tela só
 * mostra como genérico. Assim dá para descobrir a causa sem revelar nada a quem usa o app.
 * Nunca registra e-mail nem senha: só o que o Supabase disse sobre o erro.
 */
export function registrarErroDoSupabase(onde: string, erro: ErroDoSupabase) {
  if (!erro) return;
  console.error(`[Supabase Auth] ${onde}`, {
    codigo: erro.code,
    status: erro.status,
    nome: erro.name,
    mensagem: erro.message,
  });
}
