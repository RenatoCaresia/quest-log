import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fusoDaConta } from "@/lib/conta/servidor";
import { descobertasDeQuemEntrou } from "@/lib/conquistas/servidor";
import { colecaoNaTela } from "@/lib/conquistas/tela";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { Colecao } from "./Colecao";

// O título da aba é o do Perfil: quem ainda não descobriu nada e abre este endereço não ganha uma pista.
export const metadata: Metadata = { title: "Perfil · Quest Log" };

/** A coleção das conquistas descobertas (QL-06, docs/features/ql-06-conquistas.feature). */
export default function PaginaDaColecao() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <Link href="/perfil" className="voltar-ao-backlog">
        <span aria-hidden="true">←</span> Perfil
      </Link>
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <ColecaoDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/** Sem nenhuma descoberta, a coleção não existe: quem abre o endereço vai para o Perfil. */
async function ColecaoDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [descobertas, fuso] = await Promise.all([descobertasDeQuemEntrou(supabase), fusoDaConta(supabase)]);
  if (descobertas === null) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir esta página agora. Recarregue a página.
      </p>
    );
  }
  if (descobertas.length === 0) redirect("/perfil");
  return (
    <>
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Conquistas</h1>
      <Colecao conquistas={colecaoNaTela(descobertas, { agora: new Date(), fuso })} />
    </>
  );
}
