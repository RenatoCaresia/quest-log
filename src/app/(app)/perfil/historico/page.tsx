import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { fusoDaConta } from "@/lib/conta/servidor";
import { descobertasDeQuemEntrou } from "@/lib/conquistas/servidor";
import { historicoDeQuemEntrou } from "@/lib/perfil/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EsqueletoDoHistorico } from "../../esqueletos";
import { Historico } from "./Historico";

export const metadata: Metadata = { title: "Histórico · Quest Log" };

/** O histórico completo de quem entrou (QL-13, docs/features/ql-13-perfil.feature, fatia 8). */
export default function PaginaDoHistorico() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <Link href="/perfil" className="voltar-ao-backlog">
        <span aria-hidden="true">←</span> Perfil
      </Link>
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Histórico</h1>
      <Suspense fallback={<EsqueletoDoHistorico />}>
        <HistoricoDeQuemEntrou />
      </Suspense>
    </div>
  );
}

async function HistoricoDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [descobertas, fuso] = await Promise.all([descobertasDeQuemEntrou(supabase), fusoDaConta(supabase)]);
  const dias = await historicoDeQuemEntrou(supabase, descobertas, { agora: new Date(), fuso });
  if (dias === null) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir o seu histórico agora. Recarregue a página.
      </p>
    );
  }
  return <Historico dias={dias} />;
}
