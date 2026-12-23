import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Esqueleto } from "@/components/Esqueleto";
import { listarBacklog } from "@/lib/backlog/servidor";
import { conviteDaConta } from "@/lib/conta/convite-inicial";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { Locadora } from "./Locadora";

export const metadata: Metadata = { title: "Primeiro acesso · Quest Log" };

export default function PaginaPrimeiroAcesso() {
  return (
    <Suspense fallback={<Esqueleto className="m-auto h-52 w-64 rounded-xl bg-superficie"><span /></Esqueleto>}>
      <PrimeiroAcessoDeQuemEntrou />
    </Suspense>
  );
}

async function PrimeiroAcessoDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [itens, conta, sessao] = await Promise.all([
    listarBacklog(supabase),
    supabase.from("contas").select("usuario, avatar").maybeSingle(),
    supabase.auth.getUser(),
  ]);
  if (!itens || conta.error || !sessao.data.user) {
    return <p role="alert" className="aviso-da-busca m-auto">Não deu para abrir o primeiro acesso agora. Recarregue a página.</p>;
  }
  const iniciais = [...itens].reverse().map(({ id, titulo, midia, status }) => ({ id, titulo, midia, status }));
  return (
    <Locadora
      iniciais={iniciais}
      comConvite={!!conviteDaConta(sessao.data.user.user_metadata.convite_inicial)}
      temUsuario={!!conta.data?.usuario}
      avatar={conta.data?.avatar ?? null}
    />
  );
}
