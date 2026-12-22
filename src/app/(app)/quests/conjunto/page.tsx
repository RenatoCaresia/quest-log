import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { EsqueletoDasQuests } from "../../esqueletos";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { buscarObras } from "../../inicio/amigos/acoes";
import { Cabecalho } from "./Cabecalho";
import { Conjunto } from "./Conjunto";
import { executarGrupo } from "./acoes";

export const metadata: Metadata = { title: "Em conjunto · Quest Log" };
type Props = Pick<PageProps<"/quests/conjunto">, "searchParams">;

export default function Pagina({ searchParams }: Props) {
  return <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-8">
    <Cabecalho conjunto />
    <Suspense fallback={<EsqueletoDasQuests />}><Conteudo searchParams={searchParams} /></Suspense>
  </div>;
}

async function Conteudo({ searchParams }: Props) {
  await connection();
  const [dados, { grupo, obra }] = await Promise.all([executarGrupo(), searchParams]);
  if (!dados) return <p className="nenhuma-quest" role="status">Quests em conjunto indisponíveis neste ambiente.</p>;
  const selecionada = typeof obra === "string" && obra.length < 128
    ? (await (await criarClienteDoServidor()).from("itens_do_backlog").select("id:id_na_fonte,titulo,midia,capa").eq("id_na_fonte", obra).maybeSingle()).data
    : undefined;
  return <Conjunto inicial={dados} grupo={typeof grupo === "string" ? grupo : undefined} obra={selecionada ?? undefined}
    executar={executarGrupo} buscar={buscarObras} />;
}
