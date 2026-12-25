import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Adicionar } from "@/app/obra/[id]/Adicionar";
import { doCatalogo, midiaDe } from "@/app/obra/[id]/catalogo";
import { FichaDaObra } from "@/app/obra/[id]/FichaDaObra";
import { TelaDeErro } from "@/components/TelaDeErro";
import { TentarDeNovo } from "@/components/TentarDeNovo";
import { buscarItem } from "@/lib/backlog/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { VoltarABusca } from "../../backlog/[id]/VoltarAoBacklog";
import { EsqueletoDaFicha } from "../../esqueletos";
import { enderecoDaFicha } from "../enderecos";

export const metadata: Metadata = { title: "Busca · Quest Log" };

// Uma rota com parâmetro, como a da ficha (backlog/[id]/page.tsx): a barra do app lê o endereço.
export const instant = false;

/**
 * A página de um título que não está no backlog, aberta pela Busca (24/12/2026). É a mesma ficha do
 * link público (/obra), mas dentro do app: com a barra e a volta para a lista como estava.
 */
export default function PaginaDaMidia({ params }: PageProps<"/busca/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-6">
      <VoltarABusca />
      <Suspense fallback={<EsqueletoDaFicha />}>
        <ForaDoBacklog params={params} />
      </Suspense>
    </div>
  );
}

async function ForaDoBacklog({ params }: Pick<PageProps<"/busca/[id]">, "params">) {
  await connection();
  const { id } = await params;
  if (!midiaDe(id)) notFound();
  const supabase = await criarClienteDoServidor();
  const [obra, item, sessao] = await Promise.all([doCatalogo(id), buscarItem(supabase, id), supabase.auth.getClaims()]);
  // Já está no backlog: a ficha dela tem o status, a nota e o progresso.
  if (item && item !== "falhou") redirect(enderecoDaFicha(id));
  if (!obra) {
    return (
      <TelaDeErro titulo="Não deu para abrir este título" texto="A fonte dele não respondeu agora. Tente de novo daqui a pouco.">
        <TentarDeNovo />
      </TelaDeErro>
    );
  }
  return (
    <FichaDaObra obra={obra} conta={sessao.data?.claims.sub}>
      <Adicionar obra={obra} destino={enderecoDaFicha(id)} />
    </FichaDaObra>
  );
}
