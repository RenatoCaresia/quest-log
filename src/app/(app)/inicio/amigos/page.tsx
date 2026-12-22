import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CabecalhoDoInicio, EsperaDoInicio } from "../CabecalhoDoInicio";
import { Social } from "./Social";
import { lerCentral, lerComunidade } from "./acoes";

export const metadata: Metadata = { title: "Amigos · Quest Log" };

export default function PaginaAmigos() {
  return (
    <div className="pagina-do-inicio relative mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <CabecalhoDoInicio amigos />
      <Suspense fallback={<EsperaDoInicio amigos />}>
        <Atividades />
      </Suspense>
    </div>
  );
}

async function Atividades() {
  await connection();
  const [dados, avisos] = await Promise.all([
    lerComunidade({ filtro: "Todas", limite: 12, comentarios: 12 }),
    lerCentral(),
  ]);
  return <Social inicial={dados} avisos={avisos} />;
}
