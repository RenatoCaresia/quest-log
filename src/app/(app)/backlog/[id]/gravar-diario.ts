"use server";

import { revalidatePath } from "next/cache";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { aplicar, inicial, type DiarioDaConta, type Mudanca } from "./diario-da-conta";

type Alvo = { conta: string; id: string; adicionadoEm: string; versao: number };
type Resposta = { salvo: DiarioDaConta } | { erro: string; conflito?: boolean };
const FALHA = { erro: "Não deu para guardar agora. Tente de novo." };
const CONFLITO = { erro: "Esta ficha mudou em outro lugar. Guarde o que escreveu e recarregue a ficha antes de tentar de novo.", conflito: true };

/** Só aceita alterações na mesma conta e inclusão. O RLS valida a sessão e o gatilho
 * de versão fecha a corrida entre a consulta e a gravação. Nunca registrar texto no log. */
export async function gravarDiario(alvo: Alvo, mudanca: Mudanca): Promise<Resposta> {
  const banco = await criarClienteDoServidor();
  const { data: identidade } = await banco.auth.getClaims();
  if (!identidade?.claims.sub || identidade.claims.sub !== alvo.conta) return FALHA;
  const filtro = { usuario_id: alvo.conta, id_na_fonte: alvo.id, adicionado_em: alvo.adicionadoEm };
  const origem = await banco.from("itens_do_backlog").select("diario").match(filtro).maybeSingle();
  if (origem.error || !origem.data) return FALHA;
  const atual: DiarioDaConta = origem.data.diario ?? inicial;
  if (atual.versao !== alvo.versao) {
    // Se somente a resposta se perdeu, uma nova tentativa confirma a gravação anterior.
    if (mudanca.acao === "guardar") {
      const r = mudanca.registro;
      const anterior = atual.registros.find((a) => a.id === r.id);
      if (anterior && anterior.tipo === r.tipo && anterior.dia === r.dia &&
          anterior.texto === r.texto && anterior.onde === r.onde) return { salvo: atual };
    }
    if (mudanca.acao === "excluir" && !atual.registros.some((r) => r.id === mudanca.id)) return { salvo: atual };
    if (mudanca.acao === "escolher" && mudanca.escolha === atual.escolha) return { salvo: atual };
    return CONFLITO;
  }

  let diario: DiarioDaConta;
  try {
    diario = aplicar(atual, mudanca);
  } catch {
    return { erro: "Não foi possível combinar os registros. Os dados foram preservados." };
  }

  const { data, error } = await banco.from("itens_do_backlog").update({ diario }).match(filtro).select("diario").maybeSingle();
  if (error?.message === "diario-desatualizado") return CONFLITO;
  if (error || !data) return FALHA;
  revalidatePath("/backlog/" + encodeURIComponent(alvo.id));
  return { salvo: data.diario };
}
