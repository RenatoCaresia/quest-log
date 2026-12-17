import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarBacklog } from "@/lib/backlog/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EsqueletoDoPrimeiroAcesso } from "../../(app)/esqueletos";
import { pularPrimeiroAcesso } from "./acoes";
import { PrimeiroAcesso } from "./PrimeiroAcesso";

export const metadata: Metadata = { title: "Primeiro acesso · Quest Log" };

export default function PaginaPrimeiroAcesso() {
  return (
    <Suspense fallback={<EsqueletoDoPrimeiroAcesso />}>
      <PrimeiroAcessoDeQuemEntrou />
    </Suspense>
  );
}

/** Quem volta no meio (saiu com 1 ou 2 itens) encontra as vagas já ocupadas. */
async function PrimeiroAcessoDeQuemEntrou() {
  await connection();
  const itens = await listarBacklog(await criarClienteDoServidor());
  if (itens === null) {
    // Sem saber o que já está no backlog, o contador mentiria: melhor pedir para recarregar.
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir o primeiro acesso agora. Recarregue a página.
      </p>
    );
  }
  // A lista vem do mais novo para o mais antigo; as vagas se ocupam na ordem em que entraram.
  const iniciais = [...itens].reverse().map(({ id, titulo, midia }) => ({ id, titulo, midia }));
  return <PrimeiroAcesso itensIniciais={iniciais} pular={pularPrimeiroAcesso} />;
}
