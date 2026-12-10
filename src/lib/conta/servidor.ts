// A conta no banco (QL-06): por enquanto, só o fuso. Só roda no servidor, com a sessão dos
// cookies; o banco deixa cada pessoa ler e gravar só a própria conta.
import { FUSO_DO_SERVIDOR } from "@/lib/fuso";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** O fuso guardado na conta de quem entrou; sem conta ainda, ou sem resposta, o de São Paulo. */
export async function fusoDaConta(supabase: Cliente): Promise<string> {
  const { data, error } = await supabase.from("contas").select("fuso").maybeSingle();
  if (error) console.error("[Conta] não deu para ler o fuso", { codigo: error.code });
  return typeof data?.fuso === "string" ? data.fuso : FUSO_DO_SERVIDOR;
}

/**
 * Guarda o fuso na conta de quem entrou, só quando ele mudou: gravar faz o banco recontar as
 * conquistas no fuso novo (o Maratonista conta dias). false se o banco recusou.
 */
export async function gravarFusoDaConta(supabase: Cliente, fuso: string): Promise<boolean> {
  const { data, error } = await supabase.from("contas").select("fuso").maybeSingle();
  if (error) {
    console.error("[Conta] não deu para ler o fuso", { codigo: error.code });
    return false;
  }
  if (data?.fuso === fuso) return true;
  const { error: erroAoGravar } = await supabase.from("contas").upsert({ fuso }, { onConflict: "usuario_id" });
  if (erroAoGravar) {
    console.error("[Conta] não deu para gravar o fuso", { codigo: erroAoGravar.code });
    return false;
  }
  return true;
}
