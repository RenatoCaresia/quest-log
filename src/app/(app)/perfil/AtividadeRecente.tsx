import Link from "next/link";
import { Icone } from "@/components/Icone";
import { LINHAS_NO_PERFIL, recortar } from "@/domain/perfil/historico";
import type { DiaDoHistorico } from "@/lib/perfil/historico";
import { DiasDoHistorico } from "./DiasDoHistorico";
import estilos from "./Perfil.module.css";

/**
 * A "Atividade recente" do Perfil (QL-13): as sete últimas linhas do histórico. O caminho para o histórico completo só
 * aparece quando há mais. Critérios em docs/features/ql-13-perfil.feature, fatia 8.
 */
export function AtividadeRecente({ historico }: { /** null quando o banco não respondeu. */ historico: readonly DiaDoHistorico[] | null }) {
  const { dias, resto } = recortar(historico ?? [], "tudo", LINHAS_NO_PERFIL);
  return (
    <section aria-labelledby="atividade-recente" className="flex min-w-0 flex-col gap-4">
      <div className={estilos.cabecalho}>
        <h2 id="atividade-recente" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Atividade recente
        </h2>
        {resto > 0 && (
          <Link href="/perfil/historico" className={estilos.caminho}>
            Histórico completo
            <Icone nome="avancar" tamanho={14} />
          </Link>
        )}
      </div>
      {historico === null ? (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir a sua atividade agora. Recarregue a página.
        </p>
      ) : (
        <DiasDoHistorico dias={dias} titulo="h3" fichaDe={(id) => `/backlog/${encodeURIComponent(id)}?de=perfil`} />
      )}
    </section>
  );
}
