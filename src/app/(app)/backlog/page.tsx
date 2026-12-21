import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarBacklog } from "@/lib/backlog/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EsqueletoDoBacklog } from "../esqueletos";
import { AvisoDaVolta } from "./AvisoDaVolta";
import { BacklogFiltrado } from "./BacklogFiltrado";
import "./lista.css";

export const metadata: Metadata = { title: "Backlog · Quest Log" };

export default function PaginaBacklog() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] md:text-titulo md:tracking-[-1px]">
        Backlog
      </h1>
      {/* "Matrix foi para Minha estante", uma vez só, na volta da ficha. */}
      <AvisoDaVolta />
      <Suspense fallback={<EsqueletoDoBacklog />}>
        <BacklogDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/** O backlog vem do banco, com a sessão de quem entrou: só na hora do pedido. */
async function BacklogDeQuemEntrou() {
  await connection();
  const itens = await listarBacklog(await criarClienteDoServidor());
  if (itens === null) {
    return <p role="alert" className="aviso-da-busca m-0">Não deu para abrir o backlog agora. Recarregue a página.</p>;
  }
  return (
    <div className="chegou">
      <BacklogFiltrado itens={itens} />
    </div>
  );
}
