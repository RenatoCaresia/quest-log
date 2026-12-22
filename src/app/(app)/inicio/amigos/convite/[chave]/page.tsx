import type { Metadata } from "next";
import { Suspense } from "react";
import { CabecalhoDoInicio, EsperaDoInicio } from "../../../CabecalhoDoInicio";
import { Atividades } from "../../Atividades";

export const metadata: Metadata = { title: "Convite · Quest Log", robots: { index: false } };

// A barra do app precisa do endereço com a chave para acender a fita certa.
export const instant = false;

// O endereço fica sob /inicio para o login devolver a pessoa ao convite.
// Ler um link nunca envia um pedido e nunca aceita uma amizade.
export default function PaginaConvite({ params }: { params: Promise<{ chave: string }> }) {
  return (
    <div className="pagina-do-inicio relative mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <CabecalhoDoInicio amigos />
      <Suspense fallback={<EsperaDoInicio amigos />}>
        <Atividades convite={params} />
      </Suspense>
    </div>
  );
}
