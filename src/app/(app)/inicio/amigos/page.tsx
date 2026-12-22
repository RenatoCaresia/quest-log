import type { Metadata } from "next";
import { Suspense } from "react";
import { CabecalhoDoInicio, EsperaDoInicio } from "../CabecalhoDoInicio";
import { Atividades } from "./Atividades";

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
