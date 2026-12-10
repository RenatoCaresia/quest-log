import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { fusoDaConta } from "@/lib/conta/servidor";
import { questsDeQuemEntrou } from "@/lib/quests/servidor";
import { questsNaTela } from "@/lib/quests/tela";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ListaDeQuests } from "./ListaDeQuests";
import { NovaQuest } from "./NovaQuest";

export const metadata: Metadata = { title: "Quests · Quest Log" };

/**
 * Quests e metas (QL-07, docs/features/ql-07-quests-e-metas.feature): por enquanto, as side
 * quests, com a lista e a nova quest lado a lado no computador. As metas anuais chegam depois.
 */
export default function PaginaQuests() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-10">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Quests e metas</h1>
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <SideQuestsDeQuemEntrou />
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
  return (
    <div className="quests-lado-a-lado">
      <ListaDeQuests ativas={ativas} terminadas={terminadas} />
      <NovaQuest ativas={ativas.length} fuso={fuso} agora={agora.toISOString()} />
    </div>
  );
}
