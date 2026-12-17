import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { fusoDaConta } from "@/lib/conta/servidor";
import { questsDeQuemEntrou } from "@/lib/quests/servidor";
import { metasDeQuemEntrou, paginasLidasNosAnos } from "@/lib/quests/servidor-das-metas";
import { questsNaTela } from "@/lib/quests/tela";
import { metasNaTela } from "@/lib/quests/tela-das-metas";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EsqueletoDasQuests } from "../esqueletos";
import { ListaDeQuests } from "./ListaDeQuests";
import { MetasAnuais } from "./MetasAnuais";

export const metadata: Metadata = { title: "Quests · Quest Log" };

/**
 * Quests e metas (QL-07, docs/features/ql-07-quests-e-metas.feature): as side quests ativas, com o
 * histórico recolhido, e logo embaixo as metas anuais, ano por ano. Criar abre uma janela.
 */
export default function PaginaQuests() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-8">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Quests e metas</h1>
      <Suspense fallback={<EsqueletoDasQuests />}>
        {/* As quests e as metas chegam juntas: separadas, as metas apareciam do nada e pulavam de
            lugar quando as quests chegavam (documento de ajustes de UX, 17/12/2026). */}
        <div className="chegou flex flex-col gap-8">
          <SideQuestsDeQuemEntrou />
          <MetasDeQuemEntrou />
        </div>
      </Suspense>
    </div>
  );
}

/** As side quests de quem entrou, com as datas no fuso da conta, e a nova quest. */
async function SideQuestsDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const agora = new Date();
  const [quests, fuso] = await Promise.all([questsDeQuemEntrou(supabase, agora), fusoDaConta(supabase)]);
  if (quests === null) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir as suas quests agora. Recarregue a página.
      </p>
    );
  }
  const { ativas, terminadas } = questsNaTela(quests, { agora, fuso });
  return <ListaDeQuests ativas={ativas} terminadas={terminadas} fuso={fuso} agora={agora.toISOString()} />;
}

/** As metas anuais de quem entrou, com as datas e as páginas lidas no fuso da conta. */
async function MetasDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const agora = new Date();
  const [lido, fuso] = await Promise.all([metasDeQuemEntrou(supabase, agora), fusoDaConta(supabase)]);
  if (lido === null) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir as suas metas agora. Recarregue a página.
      </p>
    );
  }
  // As páginas lidas só aparecem na meta de livros: só os anos que têm uma.
  const anosDeLivros = lido.metas.filter((meta) => meta.midia === "livro").map((meta) => meta.ano);
  const paginas = await paginasLidasNosAnos(supabase, anosDeLivros, fuso);
  const anos = metasNaTela(lido.metas, lido.itens, paginas, { agora, fuso });
  return <MetasAnuais anos={anos} fuso={fuso} agora={agora.toISOString()} />;
}
