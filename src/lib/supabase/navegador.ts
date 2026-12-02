import { createBrowserClient } from "@supabase/ssr";
import { configDoSupabase } from "./config";

/** Cliente do Supabase para componentes que rodam no navegador ("use client"). */
export function criarClienteDoNavegador() {
  const { url, chavePublicavel } = configDoSupabase();
  return createBrowserClient(url, chavePublicavel);
}
