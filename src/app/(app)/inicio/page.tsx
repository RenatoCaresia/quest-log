import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { precisaDoPrimeiroAcesso } from "@/domain/conta/primeiro-acesso";
import { contarBacklog, contarConcluidos, listarEmAndamento } from "@/lib/backlog/servidor";
import { pulouOPrimeiroAcesso } from "@/lib/conta/primeiro-acesso";
import { retroativasParaAvisar } from "@/lib/conquistas/servidor";
import { avisoDasRetroativas } from "@/lib/conquistas/tela";
import { EM_ANDAMENTO_NO_INICIO } from "@/lib/inicio/tela";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { AvisoDaVolta } from "../backlog/AvisoDaVolta";
import { AvisoDasRetroativas } from "./AvisoDasRetroativas";
import { ContinueDeOndeParou } from "./ContinueDeOndeParou";
import { NivelNoInicio } from "./NivelNoInicio";

export const metadata: Metadata = { title: "Início · Quest Log" };

export default function PaginaInicio() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-8">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Início</h1>
      {/* "Matrix foi para Concluídos", uma vez só, na volta da ficha: junto do "Nada em andamento",
          se era o último. */}
      <AvisoDaVolta />
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <InicioDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/**
 * Antes do Início, o primeiro acesso (S2-01): quem tem menos de 3 itens, nenhum concluído, e
 * não pulou vai para lá. Só este caminho desvia; o Backlog e a Busca abrem direto. Depois, o que está em
 * andamento e o nível (QL-08, docs/features/ql-08-inicio-e-perfil.feature).
 */
async function InicioDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  // getUser, e não getClaims: o "Agora não" muda os dados do usuário, e o token só traz os
  // dados novos quando é renovado. Ler do Supabase evita mandar a pessoa de volta.
  const [{ data }, itens, concluidos, emAndamento, xp, retroativas] = await Promise.all([
    supabase.auth.getUser(),
    contarBacklog(supabase),
    contarConcluidos(supabase),
    listarEmAndamento(supabase, EM_ANDAMENTO_NO_INICIO),
    xpTotal(supabase),
    retroativasParaAvisar(supabase),
  ]);
  const pulou = pulouOPrimeiroAcesso(data.user?.user_metadata);

  // Se o banco não respondeu, o Início abre: melhor do que prender a pessoa num desvio.
  if (itens !== null && concluidos !== null && precisaDoPrimeiroAcesso({ itens, concluidos, pulou })) redirect("/primeiro-acesso");

  // As conquistas que o acerto deu a quem já cumpria as regras, uma vez só (QL-06).
  const aviso = avisoDasRetroativas(retroativas);

  return (
    <>
      {aviso && <AvisoDasRetroativas aviso={aviso} />}
      {emAndamento === null ? (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o que está em andamento agora. Recarregue a página.
        </p>
      ) : emAndamento.length > 0 ? (
        <ContinueDeOndeParou itens={emAndamento} />
      ) : itens === 0 ? (
        <Convite
          id="estante-vazia"
          titulo="Sua estante está vazia"
          texto="Busque um filme, uma série, um jogo ou um livro que você quer conhecer e comece a juntar XP."
          href="/busca"
          botao="Buscar meu primeiro título"
        />
      ) : (
        <Convite
          id="nada-em-andamento"
          titulo="Nada em andamento"
          texto="Comece algo que você guardou para depois. O que você começar aparece aqui, para continuar de onde parou."
          href="/backlog?status=quero"
          botao="Escolher algo da minha estante"
        />
      )}
      {xp !== null && <NivelNoInicio xp={xp} />}
    </>
  );
}

/** O que fazer quando não há nada em andamento: a estante vazia, ou só com o que ainda não começou. */
function Convite({ id, titulo, texto, href, botao }: { id: string; titulo: string; texto: string; href: string; botao: string }) {
  return (
    <section aria-labelledby={id} className="flex max-w-[560px] flex-col items-start gap-4 rounded-2xl bg-superficie p-6 md:p-8">
      <h2 id={id} className="m-0 text-subtitulo font-bold">
        {titulo}
      </h2>
      <p className="m-0 text-corpo leading-[1.6] text-texto-2">{texto}</p>
      <Link href={href} className="botao botao-principal no-underline">
        {botao}
      </Link>
    </section>
  );
}
