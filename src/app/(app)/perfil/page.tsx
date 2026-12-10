import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { fusoDaConta } from "@/lib/conta/servidor";
import { conquistasDesbloqueadas, historicoDeQuemEntrou } from "@/lib/conquistas/servidor";
import { conquistasNoPerfil } from "@/lib/conquistas/tela";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { sair } from "../acoes";
import { ConquistasNoPerfil } from "./ConquistasNoPerfil";

export const metadata: Metadata = { title: "Perfil · Quest Log" };

/**
 * O Perfil: por enquanto, só as conquistas (QL-06). O nível e os números chegam com a QL-08
 * (docs/features/ql-08-inicio-e-perfil.feature).
 */
export default function PaginaPerfil() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-10">
      <div className="flex flex-col gap-4">
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Seu perfil</h1>
        <p className="m-0 max-w-[560px] text-base leading-[1.6] text-texto-2">Em breve, seu nível e seus números também aparecem aqui.</p>
      </div>
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <ConquistasDeQuemEntrou />
      </Suspense>
      {/* No celular, o Sair fica aqui dentro (S2-02). No computador, ele está na barra de cima. */}
      <form action={sair} className="md:hidden">
        <Botao type="submit" variante="secundario">
          <Icone nome="sair" />
          Sair
        </Botao>
      </form>
    </div>
  );
}

/** As conquistas de quem entrou, com a data no fuso da conta e o placar de hoje. */
async function ConquistasDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [desbloqueadas, historico, fuso] = await Promise.all([
    conquistasDesbloqueadas(supabase),
    historicoDeQuemEntrou(supabase),
    fusoDaConta(supabase),
  ]);
  if (desbloqueadas === null || historico === null) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir as suas conquistas agora. Recarregue a página.
      </p>
    );
  }
  return <ConquistasNoPerfil conquistas={conquistasNoPerfil(desbloqueadas, historico, { agora: new Date(), fuso })} />;
}
