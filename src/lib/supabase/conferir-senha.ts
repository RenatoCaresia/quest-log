import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { configDoSupabase } from "./config";
import { registrarErroDoSupabase } from "./registrar-erro";

type SenhaConferida = { resultado: "confere"; cliente: SupabaseClient } | { resultado: "errada" } | { resultado: "erro" };

/**
 * Confere a senha de agora antes de uma mudança na conta (QL-12), entrando de novo com ela numa sessão
 * à parte, que nunca vai para os cookies. O cliente que volta é o dessa sessão: o banco só exclui a
 * conta de quem digitou a senha nos últimos minutos. Quem chama encerra a sessão à parte com
 * `esquecer`, quando ela não sumir junto com a mudança.
 */
export async function conferirASenha(email: string, senha: string): Promise<SenhaConferida> {
  const { url, chavePublicavel } = configDoSupabase();
  const cliente = createClient(url, chavePublicavel, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (!error) return { resultado: "confere", cliente };
  if (error.code === "invalid_credentials") return { resultado: "errada" };
  registrarErroDoSupabase("ao conferir a senha", error);
  return { resultado: "erro" };
}

/** Encerra a sessão à parte. Se falhar, ela vence sozinha. */
export async function esquecer(cliente: SupabaseClient): Promise<void> {
  await cliente.auth.signOut({ scope: "local" }).catch(() => {});
}
