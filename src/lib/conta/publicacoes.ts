// O que quem entrou publicou nas avaliações (QL-12, 26/12/2026), para achar e apagar. Só roda no servidor, com a
// sessão dos cookies: o banco só devolve o que é da própria conta.
import { dataNoFuso, type Relogio } from "@/domain/datas";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;
type Linha = { id: string; obra: string; titulo: string; raiz: string | null; texto: string; criado: string };
export type Publicacao = { id: string; titulo: string; tipo: "Avaliação" | "Comentário"; texto: string; dia: string; endereco: string };

/** Da mais nova para a mais antiga. null se o banco não respondeu. */
export async function publicacoesDeQuemEntrou(supabase: Cliente, relogio: Relogio): Promise<Publicacao[] | null> {
  const { data, error } = await supabase.rpc("avaliacoes_ler", { pedido: { exportar: true } });
  if (error) {
    console.error("[Conta] não deu para ler o que a pessoa publicou", { codigo: error.code });
    return null;
  }
  const linhas = ((data as { publicações?: Linha[] | null } | null)?.publicações ?? []).slice();
  return linhas
    .sort((a, b) => b.criado.localeCompare(a.criado))
    .map(({ id, obra, titulo, raiz, texto, criado }) => ({
      id,
      titulo,
      tipo: raiz ? "Comentário" : "Avaliação",
      texto,
      dia: dataNoFuso(new Date(criado), relogio),
      // Um comentário abre a conversa dele, onde estão o Editar e o Excluir.
      endereco: `/obra/${encodeURIComponent(obra)}?avaliacao=${raiz ?? id}`,
    }));
}
