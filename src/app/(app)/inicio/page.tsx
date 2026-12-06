import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { precisaDoPrimeiroAcesso } from "@/domain/conta/primeiro-acesso";
import { contarBacklog } from "@/lib/backlog/servidor";
import { pulouOPrimeiroAcesso } from "@/lib/conta/primeiro-acesso";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Início · Quest Log" };

export default function PaginaInicio() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <InicioDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/**
 * Antes do Início, o primeiro acesso (S2-01): quem tem menos de 3 itens e não pulou vai
 * para lá. Só este caminho desvia; o Backlog e a Busca abrem direto.
 */
async function InicioDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  // getUser, e não getClaims: o "Agora não" muda os dados do usuário, e o token só traz os
  // dados novos quando é renovado. Ler do Supabase evita mandar a pessoa de volta.
  const [{ data }, itens] = await Promise.all([supabase.auth.getUser(), contarBacklog(supabase)]);
  const pulou = pulouOPrimeiroAcesso(data.user?.user_metadata);

  // Se o banco não respondeu, o Início abre: melhor do que prender a pessoa num desvio.
  if (itens !== null && precisaDoPrimeiroAcesso({ itens, pulou })) redirect("/primeiro-acesso");

  if (itens === 0) {
    return (
      <>
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Início</h1>
        <ConviteParaBuscar />
      </>
    );
  }
  return (
    <EmConstrucao titulo="Início">
      O que você está vendo, lendo e jogando agora, as quests ativas e a meta do ano.
    </EmConstrucao>
  );
}

/** Quem pulou o primeiro acesso e ainda não tem nada no backlog. */
function ConviteParaBuscar() {
  return (
    <section aria-labelledby="convite-para-buscar" className="flex max-w-[560px] flex-col items-start gap-4 rounded-2xl bg-superficie p-6 md:p-8">
      <h2 id="convite-para-buscar" className="m-0 text-subtitulo font-bold">
        Seu backlog está vazio
      </h2>
      <p className="m-0 text-corpo leading-[1.6] text-texto-2">
        Busque um filme, uma série, um jogo ou um livro que você quer conhecer e comece a juntar XP.
      </p>
      <Link href="/busca" className="botao botao-principal no-underline">
        Buscar o primeiro título
      </Link>
    </section>
  );
}
